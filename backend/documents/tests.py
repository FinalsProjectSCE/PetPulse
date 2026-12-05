import io
import os
from datetime import date, timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from PIL import Image
from rest_framework import serializers
from rest_framework.test import APIClient

from pets.models import Pet
from pets.tests import gps_exif, image_file, make_user
from sharing.models import PetAccess
from sharing.tests import grant, make_vet

from .files import MAX_DOCUMENT_BYTES, read_document
from .models import Document

PDF_BYTES = b"%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n"


def pdf_file(name: str = "blood-test.pdf", data: bytes = PDF_BYTES) -> SimpleUploadedFile:
    return SimpleUploadedFile(name, data, content_type="application/pdf")


def noisy_png(side: int = 1600) -> SimpleUploadedFile:
    """A valid PNG of random pixels (they don't compress): 1600 px is about 7.7 MB, over the 5 MB pet photo limit."""
    img = Image.frombytes("RGB", (side, side), os.urandom(side * side * 3))
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return SimpleUploadedFile("scan.png", buf.getvalue(), content_type="image/png")


class ReadDocumentTests(TestCase):
    """PET-7 (AC2): files are recognised by content, never by name."""

    def test_pdf_is_kept_unchanged(self):
        self.assertEqual(read_document(pdf_file()), ("PDF", "application/pdf", PDF_BYTES))

    def test_photo_named_pdf_is_read_as_a_photo_and_cleaned(self):
        kind, content_type, data = read_document(image_file("scan.pdf", (3000, 2000), exif=gps_exif()))
        self.assertEqual((kind, content_type), ("IMAGE", "image/jpeg"))
        img = Image.open(io.BytesIO(data))
        self.assertEqual(img.format, "JPEG")
        self.assertEqual(img.size, (2400, 1600))
        self.assertEqual(dict(img.getexif()), {})

    def test_text_named_pdf_is_refused(self):
        with self.assertRaisesMessage(serializers.ValidationError, "Upload a PDF, or a JPEG, PNG or WebP photo."):
            read_document(SimpleUploadedFile("notes.pdf", b"just some text", content_type="application/pdf"))

    def test_file_over_10_mb_is_refused(self):
        with self.assertRaisesMessage(serializers.ValidationError, "The file must be 10 MB or smaller."):
            read_document(pdf_file(data=b"%PDF-" + b"0" * (MAX_DOCUMENT_BYTES - 4)))

    def test_something_that_is_not_a_file_is_refused(self):
        with self.assertRaisesMessage(serializers.ValidationError, "Choose a PDF or a photo of the document."):
            read_document("not a file")

    def test_photo_over_40_megapixels_says_so_not_wrong_type(self):
        buf = io.BytesIO()
        Image.new("1", (8000, 6000)).save(buf, "PNG")  # 48 MP, tiny on disk
        with self.assertRaisesMessage(serializers.ValidationError, "Photo is too large. Use one under 40 megapixels."):
            read_document(SimpleUploadedFile("lab.png", buf.getvalue(), content_type="image/png"))

    def test_photo_over_the_pet_photo_limit_is_accepted(self):
        kind, _, _ = read_document(noisy_png())
        self.assertEqual(kind, "IMAGE")


def docs_url(pet_id: int, doc_id: int | None = None) -> str:
    return f"/api/pets/{pet_id}/documents/" + (f"{doc_id}/" if doc_id else "")


def doc_payload(**overrides) -> dict:
    data = {"name": "Blood test – kidney panel", "doc_type": "LAB", "document_date": "2026-03-14", "notes": "", "file": pdf_file()}
    data.update(overrides)
    return data


class DocumentTestCase(TestCase):
    def setUp(self):
        self.owner = make_user("noa")
        self.owner.first_name, self.owner.last_name = "Noa", "Mizrahi"
        self.owner.save()
        self.pet = Pet.objects.create(owner=self.owner, name="Rex", species="DOG", birth_date=date(2022, 3, 2))
        self.vet = make_vet("cohen", "David", "Cohen", "Haifa Vet Center")
        self.client = APIClient()

    def as_user(self, user):
        self.client.force_authenticate(user)
        return self.client

    def upload(self, user, **overrides):
        return self.as_user(user).post(docs_url(self.pet.id), doc_payload(**overrides), format="multipart")

    def make_doc(self, user=None, **fields) -> Document:
        values = {"name": "X-ray", "doc_type": "IMAGING", "document_date": date(2026, 1, 5), "kind": "PDF",
                  "content_type": "application/pdf", "data": PDF_BYTES, "size": len(PDF_BYTES)}
        values.update(fields)
        return Document.objects.create(pet=self.pet, created_by=user or self.owner, **values)


class US7UploadTests(DocumentTestCase):
    def test_ac1_owner_uploads_a_pdf_with_its_details(self):
        res = self.upload(self.owner)
        self.assertEqual(res.status_code, 201, res.content)
        body = res.json()
        self.assertNotIn("data", body)
        self.assertEqual(
            {k: body[k] for k in ("name", "doc_type", "doc_type_label", "document_date", "kind", "size", "uploaded_by", "mine")},
            {"name": "Blood test – kidney panel", "doc_type": "LAB", "doc_type_label": "Lab result",
             "document_date": "2026-03-14", "kind": "PDF", "size": len(PDF_BYTES), "uploaded_by": "Noa Mizrahi (owner)", "mine": True},
        )
        self.assertIn("uploaded_at", body)
        doc = Document.objects.get()
        self.assertEqual((bytes(doc.data), doc.pet, doc.created_by), (PDF_BYTES, self.pet, self.owner))

    def test_ac2_photo_is_stored_as_jpeg(self):
        res = self.upload(self.owner, file=image_file("certificate.png"), doc_type="VACCINE_CERT")
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()["kind"], "IMAGE")
        self.assertEqual(Document.objects.get().content_type, "image/jpeg")

    def test_missing_or_bad_file_saves_nothing(self):
        cases = {
            "no file": {"file": ""},
            "text file": {"file": SimpleUploadedFile("notes.pdf", b"hello", content_type="application/pdf")},
            "blank name": {"name": "   "},
            "unknown type": {"doc_type": "SECRET"},
        }
        for label, overrides in cases.items():
            with self.subTest(label):
                res = self.upload(self.owner, **overrides)
                self.assertEqual(res.status_code, 400, res.content)
                self.assertTrue(set(res.json()) & {"file", "name", "doc_type"})
        self.assertEqual(Document.objects.count(), 0)

    def test_bad_file_message(self):
        res = self.upload(self.owner, file=SimpleUploadedFile("notes.pdf", b"hello", content_type="application/pdf"))
        self.assertEqual(res.json()["file"], ["Upload a PDF, or a JPEG, PNG or WebP photo."])

    def test_document_date_rules_on_create_and_edit(self):
        tomorrow = (timezone.localdate() + timedelta(days=1)).isoformat()
        future = "The document date can't be in the future."
        before = "The document date can't be before Rex was born."
        self.assertEqual(self.upload(self.owner, document_date=tomorrow).json()["document_date"], [future])
        self.assertEqual(self.upload(self.owner, document_date="2022-03-01").json()["document_date"], [before])

        doc = self.make_doc()
        for value, message in ((tomorrow, future), ("2022-03-01", before)):
            res = self.as_user(self.owner).patch(docs_url(self.pet.id, doc.id), {"document_date": value}, format="json")
            self.assertEqual(res.json()["document_date"], [message])

    def test_request_over_the_limit_is_refused_before_reading(self):
        res = self.as_user(self.owner).post(
            docs_url(self.pet.id), {}, format="multipart", CONTENT_LENGTH=str(12 * 1024 * 1024)
        )
        self.assertEqual(res.status_code, 413)


class US7ListAndEditTests(DocumentTestCase):
    def test_ac4_list_newest_document_date_first_and_filter_by_type(self):
        old = self.make_doc(name="Old lab", doc_type="LAB", document_date=date(2025, 6, 1))
        new = self.make_doc(name="New X-ray", doc_type="IMAGING", document_date=date(2026, 2, 1))
        client = self.as_user(self.owner)
        self.assertEqual([d["id"] for d in client.get(docs_url(self.pet.id)).json()], [new.id, old.id])
        self.assertEqual([d["id"] for d in client.get(docs_url(self.pet.id) + "?type=LAB").json()], [old.id])
        self.assertNotIn("data", client.get(docs_url(self.pet.id, old.id)).json())

    def test_edit_changes_details_only(self):
        doc = self.make_doc()
        client = self.as_user(self.owner)
        res = client.patch(
            docs_url(self.pet.id, doc.id),
            {"name": " Chest X-ray ", "doc_type": "REPORT", "document_date": "2026-01-06", "notes": " left side "},
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(
            (res.json()["name"], res.json()["doc_type"], res.json()["document_date"], res.json()["notes"]),
            ("Chest X-ray", "REPORT", "2026-01-06", "left side"),
        )
        res = client.patch(docs_url(self.pet.id, doc.id), {"file": pdf_file()}, format="multipart")
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["file"], ["To change the file, delete this document and upload it again."])

    def test_put_is_not_allowed(self):
        doc = self.make_doc()
        res = self.as_user(self.owner).put(docs_url(self.pet.id, doc.id), {"name": "x"}, format="json")
        self.assertEqual(res.status_code, 405)


class US7PermissionTests(DocumentTestCase):
    def test_ac6_edit_vet_uploads_and_changes_only_their_own(self):
        grant(self.pet, self.vet, PetAccess.Level.EDIT)
        res = self.upload(self.vet)
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()["uploaded_by"], "Dr. David Cohen · Haifa Vet Center")
        theirs = res.json()["id"]

        owners = self.make_doc()
        client = self.as_user(self.vet)
        res = client.patch(docs_url(self.pet.id, owners.id), {"name": "Mine now"}, format="json")
        self.assertEqual(res.status_code, 403)
        self.assertEqual(res.json()["detail"], "Only the pet's owner or the person who uploaded this document can change it.")
        self.assertEqual(client.delete(docs_url(self.pet.id, owners.id)).status_code, 403)
        self.assertFalse(client.get(docs_url(self.pet.id, owners.id)).json()["mine"])
        self.assertEqual(client.delete(docs_url(self.pet.id, theirs)).status_code, 204)

    def test_ac5_owner_deletes_anyones_document(self):
        grant(self.pet, self.vet, PetAccess.Level.EDIT)
        doc = self.make_doc(self.vet)
        self.assertEqual(self.as_user(self.owner).delete(docs_url(self.pet.id, doc.id)).status_code, 204)
        self.assertEqual(Document.objects.count(), 0)

    def test_ac6_view_and_record_read_but_cannot_write(self):
        doc = self.make_doc()
        for level in (PetAccess.Level.VIEW, PetAccess.Level.RECORD):
            with self.subTest(level):
                PetAccess.objects.filter(pet=self.pet).delete()
                grant(self.pet, self.vet, level)
                client = self.as_user(self.vet)
                self.assertEqual(client.get(docs_url(self.pet.id)).status_code, 200)
                self.assertEqual(client.get(docs_url(self.pet.id, doc.id)).status_code, 200)
                self.assertEqual(self.upload(self.vet).status_code, 403)
                self.assertEqual(client.patch(docs_url(self.pet.id, doc.id), {"name": "x"}, format="json").status_code, 403)
                self.assertEqual(client.delete(docs_url(self.pet.id, doc.id)).status_code, 403)
        self.assertEqual(Document.objects.count(), 1)

    def test_no_access_is_404_and_signed_out_is_401(self):
        doc = self.make_doc()
        stranger = make_user("dana")
        client = self.as_user(stranger)
        self.assertEqual(client.get(docs_url(self.pet.id)).status_code, 404)
        self.assertEqual(client.get(docs_url(self.pet.id, doc.id)).status_code, 404)
        self.assertEqual(self.upload(stranger).status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(docs_url(self.pet.id)).status_code, 401)

    def test_deleted_uploader_leaves_the_document_for_the_owner(self):
        grant(self.pet, self.vet, PetAccess.Level.EDIT)
        doc = self.make_doc(self.vet)
        self.vet.delete()
        client = self.as_user(self.owner)
        self.assertEqual(client.get(docs_url(self.pet.id, doc.id)).json()["uploaded_by"], "A deleted account")
        self.assertEqual(client.delete(docs_url(self.pet.id, doc.id)).status_code, 204)


def file_url(pet_id: int, doc_id: int) -> str:
    return f"{docs_url(pet_id, doc_id)}file/"


class US7FileTests(DocumentTestCase):
    def test_owner_views_the_file_inline(self):
        doc = self.make_doc(name="Blood test")
        res = self.as_user(self.owner).get(file_url(self.pet.id, doc.id))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.content, PDF_BYTES)
        self.assertEqual(res["Content-Type"], "application/pdf")
        self.assertEqual(res["X-Content-Type-Options"], "nosniff")
        self.assertEqual(res["Content-Disposition"], 'inline; filename="Blood test.pdf"')

    def test_download_saves_it_as_an_attachment_with_the_right_extension(self):
        doc = self.make_doc(name="Certificate", kind="IMAGE", content_type="image/jpeg")
        res = self.as_user(self.owner).get(file_url(self.pet.id, doc.id) + "?download=1")
        self.assertEqual(res["Content-Disposition"], 'attachment; filename="Certificate.jpg"')

    def test_hebrew_and_quotes_in_the_name_still_download(self):
        doc = self.make_doc(name='בדיקת דם "כליות"/2026')
        res = self.as_user(self.owner).get(file_url(self.pet.id, doc.id) + "?download=1")
        self.assertEqual(res.status_code, 200)
        self.assertIn("filename*=utf-8''", res["Content-Disposition"])
        self.assertNotIn("/", res["Content-Disposition"].split("filename*=")[1])

    def test_view_level_downloads(self):
        doc = self.make_doc()
        grant(self.pet, self.vet, PetAccess.Level.VIEW)
        self.assertEqual(self.as_user(self.vet).get(file_url(self.pet.id, doc.id)).status_code, 200)

    def test_no_access_other_pets_document_and_revoked_access_are_404(self):
        doc = self.make_doc()
        stranger = make_user("dana")
        self.assertEqual(self.as_user(stranger).get(file_url(self.pet.id, doc.id)).status_code, 404)

        other_pet = Pet.objects.create(owner=self.owner, name="Mia", species="CAT", birth_date=date(2023, 1, 1))
        client = self.as_user(self.owner)
        self.assertEqual(client.get(docs_url(other_pet.id, doc.id)).status_code, 404)
        self.assertEqual(client.get(file_url(other_pet.id, doc.id)).status_code, 404)

        grant(self.pet, self.vet, PetAccess.Level.VIEW)
        self.assertEqual(self.as_user(self.vet).get(file_url(self.pet.id, doc.id)).status_code, 200)
        PetAccess.objects.filter(user=self.vet).delete()
        self.assertEqual(self.as_user(self.vet).get(file_url(self.pet.id, doc.id)).status_code, 404)

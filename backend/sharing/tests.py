from datetime import date, timedelta
from unittest import mock

from django.core.cache import cache
from django.db import IntegrityError
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from pets.access import OWNER, accessible_pets, can_edit
from pets.models import Pet
from pets.tests import make_user

from .models import PetAccess
from .serializers import AccessSerializer

NOT_FOUND = "No PetPulse account uses this email."
OWN_ACCOUNT = "That's your own account."


def access_url(pet_id: int) -> str:
    return f"/api/pets/{pet_id}/access/"


def access_detail_url(pet_id: int, access_id: int) -> str:
    return f"/api/pets/{pet_id}/access/{access_id}/"


def lookup_url(pet_id: int, email: str) -> str:
    return f"/api/pets/{pet_id}/access/lookup/?email={email}"


def make_pet(owner: User, name: str = "Rex") -> Pet:
    return Pet.objects.create(owner=owner, name=name, species="DOG", birth_date=date(2024, 7, 2))


def make_vet(username: str, first: str = "", last: str = "", clinic: str = "") -> User:
    vet = make_user(username, role=User.Role.VETERINARIAN)
    vet.first_name, vet.last_name, vet.clinic_name = first, last, clinic
    vet.save()
    return vet


def grant(pet: Pet, user: User, level: str = PetAccess.Level.VIEW) -> PetAccess:
    return PetAccess.objects.create(pet=pet, user=user, level=level, granted_by=pet.owner)


class SharingTestCase(TestCase):
    def setUp(self):
        cache.clear()  # throttle counts live in the cache
        self.owner = make_user("noa")
        self.pet = make_pet(self.owner)
        self.vet = make_vet("dcohen", "David", "Cohen", "Haifa Vet Center")
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    def as_user(self, user: User) -> APIClient:
        client = APIClient()
        client.force_authenticate(user)
        return client


class US16AccessApiTests(SharingTestCase):
    def test_ac1_owner_finds_vet_by_email(self):
        response = self.client.get(lookup_url(self.pet.pk, " DCohen@Example.com "))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"person_name": "Dr. David Cohen", "person_email": "dcohen@example.com", "role": "VETERINARIAN",
             "clinic_name": "Haifa Vet Center"},
        )

    def test_vet_name_falls_back_to_username_with_dr(self):
        make_vet("plainvet")
        response = self.client.get(lookup_url(self.pet.pk, "plainvet@example.com"))
        self.assertEqual(response.json()["person_name"], "Dr. plainvet")

    def test_lookup_refuses_unknown_and_blank_emails(self):
        for email in ("nobody@example.com", ""):
            response = self.client.get(lookup_url(self.pet.pk, email))
            self.assertEqual(response.status_code, 400, email)
            self.assertEqual(response.json(), {"email": [NOT_FOUND]})

    def test_blank_email_never_matches_a_vet_without_one(self):
        make_vet("noemail").__class__.objects.filter(username="noemail").update(email="")
        self.assertEqual(self.client.get(lookup_url(self.pet.pk, "")).json(), {"email": [NOT_FOUND]})
        response = self.client.post(access_url(self.pet.pk), {"email": " ", "level": "VIEW"}, format="json")
        self.assertEqual(response.json(), {"email": [NOT_FOUND]})
        self.assertFalse(PetAccess.objects.exists())

    def test_ac4_symptom_files_are_not_kept_in_the_browser_cache(self):
        from symptoms.models import SymptomAttachment, SymptomLog

        log = SymptomLog.objects.create(
            pet=self.pet, description="Coughing", severity="MILD", status="ONGOING",
            occurred_at=timezone.now(), created_by=self.owner,
        )
        file = SymptomAttachment.objects.create(symptom=log, kind="PHOTO", content_type="image/jpeg", data=b"x", size=1)
        response = self.client.get(f"/api/pets/{self.pet.pk}/symptoms/{log.pk}/attachments/{file.pk}/")
        self.assertEqual(response["Cache-Control"], "private, no-cache")  # revoked access must not be served from cache

    def test_ac1_owner_grants_access_and_lists_it(self):
        response = self.client.post(
            access_url(self.pet.pk), {"email": "dcohen@example.com", "level": "VIEW"}, format="json"
        )
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(
            {k: body[k] for k in ("person_name", "person_email", "clinic_name", "level")},
            {"person_name": "Dr. David Cohen", "person_email": "dcohen@example.com",
             "clinic_name": "Haifa Vet Center", "level": "VIEW"},
        )
        self.assertIn("granted_at", body)
        row = PetAccess.objects.get()
        self.assertEqual((row.pet, row.user, row.granted_by), (self.pet, self.vet, self.owner))
        listed = self.client.get(access_url(self.pet.pk)).json()
        self.assertEqual([r["id"] for r in listed], [row.id])

    def test_several_vets_per_pet_and_no_duplicates(self):
        make_vet("mlevi", "Maya", "Levi")
        for email, level in (("dcohen@example.com", "EDIT"), ("mlevi@example.com", "VIEW")):
            self.assertEqual(
                self.client.post(access_url(self.pet.pk), {"email": email, "level": level}, format="json").status_code,
                201,
            )
        self.assertEqual(len(self.client.get(access_url(self.pet.pk)).json()), 2)
        again = self.client.post(access_url(self.pet.pk), {"email": "DCOHEN@example.com", "level": "VIEW"}, format="json")
        self.assertEqual(again.status_code, 400)
        self.assertEqual(
            again.json(), {"email": ["Dr. David Cohen already has access to Rex. Change their level in the list."]}
        )
        self.assertEqual(PetAccess.objects.count(), 2)

    def test_same_vet_can_be_given_two_different_pets(self):
        other_pet = make_pet(self.owner, "Luna")
        for pet in (self.pet, other_pet):
            response = self.client.post(access_url(pet.pk), {"email": "dcohen@example.com", "level": "VIEW"}, format="json")
            self.assertEqual(response.status_code, 201)

    def test_duplicate_race_is_a_400_not_a_500(self):
        with mock.patch.object(AccessSerializer, "save", side_effect=IntegrityError):
            response = self.client.post(
                access_url(self.pet.pk), {"email": "dcohen@example.com", "level": "VIEW"}, format="json"
            )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(), {"email": ["Dr. David Cohen already has access to Rex. Change their level in the list."]}
        )

    def test_grant_validation(self):
        for body in ({"email": "dcohen@example.com"}, {"email": "dcohen@example.com", "level": "OWNER"}):
            response = self.client.post(access_url(self.pet.pk), body, format="json")
            self.assertEqual(response.status_code, 400)
            self.assertIn("level", response.json())
        response = self.client.post(access_url(self.pet.pk), {"email": "nobody@example.com", "level": "VIEW"}, format="json")
        self.assertEqual(response.json(), {"email": [NOT_FOUND]})
        self.assertFalse(PetAccess.objects.exists())

    def test_owner_changes_level_and_revokes(self):
        row = grant(self.pet, self.vet)
        make_vet("other")
        response = self.client.patch(
            access_detail_url(self.pet.pk, row.pk), {"level": "EDIT", "email": "other@example.com"}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        row.refresh_from_db()
        self.assertEqual((row.level, row.user), ("EDIT", self.vet))
        self.assertEqual(self.client.delete(access_detail_url(self.pet.pk, row.pk)).status_code, 204)
        self.assertFalse(PetAccess.objects.exists())

    def test_access_endpoints_are_owner_only(self):
        row = grant(self.pet, self.vet, PetAccess.Level.EDIT)
        calls = (
            ("get", access_url(self.pet.pk), None),
            ("get", lookup_url(self.pet.pk, "dcohen@example.com"), None),
            ("post", access_url(self.pet.pk), {"email": "dcohen@example.com", "level": "VIEW"}),
            ("patch", access_detail_url(self.pet.pk, row.pk), {"level": "VIEW"}),
            ("delete", access_detail_url(self.pet.pk, row.pk), None),
        )
        expected = (
            (self.as_user(self.vet), 403),
            (self.as_user(make_user("dana")), 404),
            (self.as_user(make_vet("stranger")), 404),
            (APIClient(), 401),
        )
        for client, status in expected:
            for method, url, body in calls:
                response = getattr(client, method)(url, body, format="json")
                self.assertEqual(response.status_code, status, f"{method} {url}")
        row.refresh_from_db()
        self.assertEqual(row.level, "EDIT")

    def test_lookup_and_grant_are_throttled(self):
        for _ in range(100):
            self.assertEqual(self.client.get(lookup_url(self.pet.pk, "nobody@example.com")).status_code, 400)
        response = self.client.post(access_url(self.pet.pk), {"email": "dcohen@example.com", "level": "VIEW"}, format="json")
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.json()["detail"], "Too many lookups. Try again in an hour.")
        self.assertEqual(self.client.get(access_url(self.pet.pk)).status_code, 200)  # listing isn't limited

    def test_grants_are_deleted_with_the_pet(self):
        grant(self.pet, self.vet)
        self.assertEqual(self.client.delete(f"/api/pets/{self.pet.pk}/").status_code, 204)
        self.assertFalse(PetAccess.objects.exists())


class US16AccessRuleTests(SharingTestCase):
    def test_shared_pet_listed_once_with_my_access(self):
        edit_vet = make_vet("edit")
        grant(self.pet, self.vet, PetAccess.Level.VIEW)
        grant(self.pet, edit_vet, PetAccess.Level.EDIT)
        make_pet(make_user("dana"), "Other")

        mine = list(accessible_pets(self.owner))
        self.assertEqual([(p.pk, p.my_access) for p in mine], [(self.pet.pk, OWNER)])
        self.assertTrue(can_edit(mine[0]))

        viewer = list(accessible_pets(self.vet))
        self.assertEqual([(p.pk, p.my_access) for p in viewer], [(self.pet.pk, "VIEW")])
        self.assertFalse(can_edit(viewer[0]))

        editor = list(accessible_pets(edit_vet))
        self.assertEqual([(p.pk, p.my_access) for p in editor], [(self.pet.pk, "EDIT")])
        self.assertTrue(can_edit(editor[0]))

        self.assertEqual(list(accessible_pets(make_vet("stranger"))), [])


class US16EnforcementTests(SharingTestCase):
    """Every pet endpoint follows the grant: none → 404, VIEW → read only, EDIT → read and write."""

    def setUp(self):
        super().setUp()
        from care.models import CareRecord
        from documents.models import Document
        from medications.models import Medication
        from reminders.models import Reminder
        from symptoms.models import SymptomAttachment, SymptomLog
        from weights.models import WeightEntry

        now = timezone.now()
        self.view_vet, self.edit_vet, self.stranger_vet = self.vet, make_vet("edit"), make_vet("stranger")
        grant(self.pet, self.view_vet, PetAccess.Level.VIEW)
        grant(self.pet, self.edit_vet, PetAccess.Level.EDIT)
        self.care = CareRecord.objects.create(
            pet=self.pet, category="VACCINE", name="Rabies", given_on=timezone.localdate(), created_by=self.owner
        )
        self.med = Medication.objects.create(
            pet=self.pet, name="Carprofen", dosage="1 tablet", frequency="DAILY", dose_times=["08:00"],
            start_date=timezone.localdate(), created_by=self.owner,
        )
        self.symptom = SymptomLog.objects.create(
            pet=self.pet, description="Coughing", severity="MILD", status="ONGOING",
            occurred_at=now - timedelta(hours=1), created_by=self.owner,
        )
        self.file = SymptomAttachment.objects.create(
            symptom=self.symptom, kind="PHOTO", content_type="image/jpeg", data=b"jpeg", size=4
        )
        self.reminder = Reminder.objects.create(
            pet=self.pet, kind="VET_VISIT", title="Check-up", due_at=now - timedelta(hours=1), created_by=self.owner
        )
        WeightEntry.objects.create(pet=self.pet, weight_kg="30", measured_on=timezone.localdate(), created_by=self.owner)
        self.document = Document.objects.create(
            pet=self.pet, name="Blood test", doc_type="LAB", document_date=timezone.localdate(), kind="PDF",
            content_type="application/pdf", data=b"%PDF-", size=5, created_by=self.owner,
        )

    def base(self) -> str:
        return f"/api/pets/{self.pet.pk}"

    def reads(self) -> list[str]:
        b = self.base()
        return [
            f"{b}/", f"{b}/care/", f"{b}/care/{self.care.pk}/", f"{b}/medications/", f"{b}/symptoms/",
            f"{b}/symptoms/{self.symptom.pk}/attachments/{self.file.pk}/", f"{b}/reminders/",
            f"{b}/weights/", f"{b}/medical-file/", f"{b}/documents/", f"{b}/documents/{self.document.pk}/file/", f"{b}/consultations/",
        ]

    def writes(self) -> list[tuple[str, str, dict]]:
        b = self.base()
        return [
            ("post", f"{b}/care/", {"category": "VACCINE", "name": "DHPP", "given_on": timezone.localdate().isoformat()}),
            ("post", f"{b}/medications/{self.med.pk}/doses/", {"scheduled_time": "08:00"}),
            ("post", f"{b}/symptoms/{self.symptom.pk}/attachments/", {}),
            ("post", f"{b}/reminders/{self.reminder.pk}/done/", {}),
            ("post", f"{b}/weights/", {"weight_kg": "31", "measured_on": timezone.localdate().isoformat()}),
            ("patch", f"{b}/documents/{self.document.pk}/", {"name": "Renamed"}),
        ]

    def test_ac2_view_vet_reads_every_record_type(self):
        client = self.as_user(self.view_vet)
        for url in self.reads():
            self.assertEqual(client.get(url).status_code, 200, url)

    def test_ac5_view_vet_cannot_write(self):
        client = self.as_user(self.view_vet)
        for method, url, body in self.writes():
            self.assertEqual(getattr(client, method)(url, body, format="json").status_code, 403, url)
        self.assertEqual(self.care.pet.care_records.count(), 1)

    def test_ac5_edit_vet_writes_records_as_author(self):
        client = self.as_user(self.edit_vet)
        method, url, body = self.writes()[0]
        response = client.post(url, body, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.pet.care_records.get(pk=response.json()["id"]).created_by, self.edit_vet)
        self.assertEqual(client.post(self.writes()[1][1], {"scheduled_time": "08:00"}, format="json").status_code, 201)
        # The author rule still holds: the owner's record stays the owner's.
        owners = client.patch(f"{self.base()}/care/{self.care.pk}/", {"notes": "x"}, format="json")
        self.assertEqual(owners.status_code, 403)

    def test_ac6_vet_without_access_gets_404(self):
        client = self.as_user(self.stranger_vet)
        for url in self.reads():
            self.assertEqual(client.get(url).status_code, 404, url)
        for method, url, body in self.writes():
            self.assertEqual(getattr(client, method)(url, body, format="json").status_code, 404, url)

    def test_vets_never_manage_the_pet(self):
        client = self.as_user(self.edit_vet)
        self.assertEqual(client.patch(f"{self.base()}/", {"name": "Vet"}, format="json").status_code, 403)
        self.assertEqual(client.delete(f"{self.base()}/").status_code, 403)
        self.assertEqual(client.post("/api/pets/", {}, format="json").status_code, 403)
        self.assertEqual(client.get("/api/reminders/").status_code, 403)
        self.assertEqual(client.get("/api/medications/due-doses/").status_code, 403)
        self.pet.refresh_from_db()
        self.assertEqual(self.pet.name, "Rex")

    def test_vet_lists_shared_pets_with_level_and_owner(self):
        self.owner.first_name, self.owner.last_name = "Noa", "Mizrahi"
        self.owner.save()
        make_pet(self.owner, "Luna")  # not shared
        pets = self.as_user(self.view_vet).get("/api/pets/").json()
        self.assertEqual(
            [(p["name"], p["my_access"], p["owner_name"]) for p in pets], [("Rex", "VIEW", "Noa Mizrahi")]
        )
        mine = self.client.get("/api/pets/").json()
        self.assertEqual([(p["name"], p["my_access"]) for p in mine], [("Luna", OWNER), ("Rex", OWNER)])

    def test_ac4_revoked_vet_loses_access_on_next_request(self):
        client = self.as_user(self.view_vet)
        url = f"{self.base()}/care/"
        self.assertEqual(client.get(url).status_code, 200)
        row = PetAccess.objects.get(user=self.view_vet)
        self.assertEqual(self.client.delete(access_detail_url(self.pet.pk, row.pk)).status_code, 204)
        self.assertEqual(client.get(url).status_code, 404)
        self.assertEqual(client.get("/api/pets/").json(), [])

    def test_ac4_downgraded_vet_loses_write_on_next_request(self):
        client = self.as_user(self.edit_vet)
        method, url, body = self.writes()[0]
        self.assertEqual(client.post(url, body, format="json").status_code, 201)
        row = PetAccess.objects.get(user=self.edit_vet)
        self.client.patch(access_detail_url(self.pet.pk, row.pk), {"level": "VIEW"}, format="json")
        self.assertEqual(client.post(url, body, format="json").status_code, 403)

    def test_owner_changes_any_medicine_or_reminder_vets_only_their_own(self):
        """Ruling A: on medicines and reminders the owner may change anything, a vet only what they added."""
        from medications.models import Medication
        from reminders.models import Reminder

        vet = self.as_user(self.edit_vet)
        b = self.base()
        owners = {"medications": self.med.pk, "reminders": self.reminder.pk}
        for kind, pk in owners.items():
            self.assertEqual(vet.patch(f"{b}/{kind}/{pk}/", {"notes": "x"}, format="json").status_code, 403, kind)
            self.assertEqual(vet.delete(f"{b}/{kind}/{pk}/").status_code, 403, kind)
        self.assertTrue(Medication.objects.filter(pk=self.med.pk).exists())
        self.assertTrue(Reminder.objects.filter(pk=self.reminder.pk).exists())

        vets_med = Medication.objects.create(
            pet=self.pet, name="Gabapentin", dosage="1", frequency="AS_NEEDED", start_date=timezone.localdate(),
            created_by=self.edit_vet,
        )
        vets_reminder = Reminder.objects.create(
            pet=self.pet, kind="VET_VISIT", title="Recheck", due_at=timezone.now() + timedelta(days=7),
            created_by=self.edit_vet,
        )
        for kind, pk in (("medications", vets_med.pk), ("reminders", vets_reminder.pk)):
            self.assertEqual(vet.patch(f"{b}/{kind}/{pk}/", {"notes": "by vet"}, format="json").status_code, 200, kind)
            self.assertEqual(self.client.patch(f"{b}/{kind}/{pk}/", {"notes": "by owner"}, format="json").status_code, 200, kind)
            self.assertEqual(self.client.delete(f"{b}/{kind}/{pk}/").status_code, 204, kind)

    def test_view_vet_cannot_edit_or_delete_existing_records(self):
        client = self.as_user(self.view_vet)
        b = self.base()
        for url in (f"{b}/medications/{self.med.pk}/", f"{b}/reminders/{self.reminder.pk}/", f"{b}/care/{self.care.pk}/"):
            self.assertEqual(client.patch(url, {"notes": "x"}, format="json").status_code, 403, url)
            self.assertEqual(client.delete(url).status_code, 403, url)


class US21CaregiverTests(SharingTestCase):
    """PET-21 (US-21): sharing with family or a caregiver, and the "record care" level."""

    def setUp(self):
        super().setUp()
        from care.models import CareRecord
        from medications.models import Medication
        from reminders.models import Reminder

        self.dana = make_user("dana")
        self.dana.first_name, self.dana.last_name = "Dana", "Levi"
        self.dana.save()
        self.care = CareRecord.objects.create(
            pet=self.pet, category="VACCINE", name="Rabies", given_on=timezone.localdate(), created_by=self.owner
        )
        self.med = Medication.objects.create(
            pet=self.pet, name="Carprofen", dosage="1 tablet", frequency="DAILY", dose_times=["00:00"],
            start_date=timezone.localdate(), created_by=self.owner,
        )
        self.reminder = Reminder.objects.create(
            pet=self.pet, kind="TREATMENT", title="Flea drops", due_at=timezone.now() - timedelta(hours=1),
            created_by=self.owner,
        )
        self.b = f"/api/pets/{self.pet.pk}"

    def share(self, level: str) -> APIClient:
        grant(self.pet, self.dana, level)
        return self.as_user(self.dana)

    def mark_dose(self, client: APIClient):
        return client.post(f"{self.b}/medications/{self.med.pk}/doses/", {"scheduled_time": "00:00"}, format="json")

    def test_ac1_lookup_finds_any_account_with_role(self):
        self.assertEqual(
            self.client.get(lookup_url(self.pet.pk, "Dana@example.com")).json(),
            {"person_name": "Dana Levi", "person_email": "dana@example.com", "role": "PET_OWNER", "clinic_name": ""},
        )
        self.assertEqual(self.client.get(lookup_url(self.pet.pk, "dcohen@example.com")).json()["role"], "VETERINARIAN")

    def test_lookup_refuses_own_unknown_and_inactive_accounts(self):
        self.assertEqual(self.client.get(lookup_url(self.pet.pk, "NOA@example.com")).json(), {"email": [OWN_ACCOUNT]})
        User.objects.filter(pk=self.dana.pk).update(is_active=False)
        for email in ("dana@example.com", "nobody@example.com"):
            self.assertEqual(self.client.get(lookup_url(self.pet.pk, email)).json(), {"email": [NOT_FOUND]})
        response = self.client.post(access_url(self.pet.pk), {"email": "noa@example.com", "level": "VIEW"}, format="json")
        self.assertEqual(response.json(), {"email": [OWN_ACCOUNT]})
        self.assertFalse(PetAccess.objects.exists())

    def test_ac1_owner_shares_at_record_level(self):
        response = self.client.post(access_url(self.pet.pk), {"email": "dana@example.com", "level": "RECORD"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual((response.json()["level"], response.json()["role"]), ("RECORD", "PET_OWNER"))

    def test_ac3_record_caregiver_records_care_only(self):
        client = self.share(PetAccess.Level.RECORD)
        dose = self.mark_dose(client)
        self.assertEqual(dose.status_code, 201)
        undo = client.delete(f"{self.b}/medications/{self.med.pk}/doses/{dose.json()['id']}/")
        self.assertEqual(undo.status_code, 204)
        done = client.post(f"{self.b}/reminders/{self.reminder.pk}/done/", {}, format="json")
        self.assertEqual(done.status_code, 200)
        self.assertEqual(done.json()["done"]["done_by"], "Dana")  # AC4: who (done_at says when)
        today = timezone.localdate().isoformat()
        writes = (
            ("post", f"{self.b}/care/", {"category": "VACCINE", "name": "DHPP", "given_on": today}),
            ("patch", f"{self.b}/care/{self.care.pk}/", {"notes": "x"}),
            ("patch", f"{self.b}/medications/{self.med.pk}/", {"notes": "x"}),
            ("delete", f"{self.b}/medications/{self.med.pk}/", None),
            ("post", f"{self.b}/reminders/", {"kind": "VET_VISIT", "title": "Visit", "due_at": timezone.now().isoformat()}),
            ("post", f"{self.b}/symptoms/", {"description": "x"}),
            ("post", f"{self.b}/weights/", {"weight_kg": "31", "measured_on": today}),
        )
        for method, url, body in writes:
            self.assertEqual(getattr(client, method)(url, body, format="json").status_code, 403, f"{method} {url}")

    def test_record_caregiver_cannot_undo_someone_elses_dose(self):
        dose_id = self.mark_dose(self.client).json()["id"]
        client = self.share(PetAccess.Level.RECORD)
        self.assertEqual(client.delete(f"{self.b}/medications/{self.med.pk}/doses/{dose_id}/").status_code, 403)

    def test_view_level_cannot_record_care(self):
        client = self.share(PetAccess.Level.VIEW)
        self.assertEqual(self.mark_dose(client).status_code, 403)
        self.assertEqual(client.post(f"{self.b}/reminders/{self.reminder.pk}/done/", {}, format="json").status_code, 403)

    def test_caregiver_never_manages_pet_or_sharing(self):
        client = self.share(PetAccess.Level.EDIT)
        self.assertEqual(client.patch(f"{self.b}/", {"name": "Mine"}, format="json").status_code, 403)
        self.assertEqual(client.delete(f"{self.b}/").status_code, 403)
        self.assertEqual(client.get(access_url(self.pet.pk)).status_code, 403)

    def test_ac2_caregiver_sees_shared_pet_and_its_due_items(self):
        client = self.share(PetAccess.Level.RECORD)
        pets = client.get("/api/pets/").json()
        self.assertEqual([(p["name"], p["my_access"], p["owner_name"]) for p in pets], [("Rex", "RECORD", "noa")])
        self.assertEqual([r["id"] for r in client.get("/api/reminders/?due=1").json()], [self.reminder.pk])
        self.assertEqual([d["medication"] for d in client.get("/api/medications/due-doses/").json()], [self.med.pk])

    def test_ac6_revoked_caregiver_loses_everything_next_request(self):
        client = self.share(PetAccess.Level.RECORD)
        self.assertEqual(client.get(f"{self.b}/").status_code, 200)
        PetAccess.objects.filter(user=self.dana).delete()
        self.assertEqual(client.get(f"{self.b}/").status_code, 404)
        self.assertEqual(self.mark_dose(client).status_code, 404)
        self.assertEqual(client.get("/api/pets/").json(), [])
        self.assertEqual(client.get("/api/reminders/?due=1").json(), [])
        self.assertEqual(client.get("/api/medications/due-doses/").json(), [])

    def test_mine_on_medicines_and_reminders(self):
        client = self.share(PetAccess.Level.EDIT)
        for who, expected in ((self.client, True), (client, False)):
            self.assertEqual([m["mine"] for m in who.get(f"{self.b}/medications/").json()], [expected])
            self.assertEqual([r["mine"] for r in who.get(f"{self.b}/reminders/").json()], [expected])

    def test_next_repeat_stays_with_whoever_planned_it(self):
        """Marking a repeating reminder done must not hand the series to the person who marked it."""
        from reminders.models import Reminder

        Reminder.objects.filter(pk=self.reminder.pk).update(repeat="MONTHLY")
        for level in (PetAccess.Level.RECORD, PetAccess.Level.EDIT):
            PetAccess.objects.filter(user=self.dana).delete()
            client = self.share(level)
            open_one = Reminder.objects.get(pet=self.pet, done_at__isnull=True)
            done = client.post(f"{self.b}/reminders/{open_one.pk}/done/", {}, format="json").json()
            self.assertEqual(done["done"]["done_by"], "Dana")  # who did it is kept on the done one
            self.assertEqual(Reminder.objects.get(pk=done["next"]["id"]).created_by, self.owner)
            self.assertFalse(done["next"]["mine"])
            Reminder.objects.filter(pk=done["next"]["id"]).update(due_at=timezone.now() - timedelta(hours=1))
            response = client.patch(f"{self.b}/reminders/{done['next']['id']}/", {"notes": "mine now"}, format="json")
            self.assertEqual(response.status_code, 403, level)

    def test_lookup_never_finds_staff_accounts(self):
        User.objects.create_superuser("admin", "admin@example.com", "StrongPassword123!")
        self.assertEqual(self.client.get(lookup_url(self.pet.pk, "admin@example.com")).json(), {"email": [NOT_FOUND]})

    def test_record_level_other_writes_are_refused(self):
        from symptoms.models import SymptomAttachment, SymptomLog

        log = SymptomLog.objects.create(
            pet=self.pet, description="Coughing", severity="MILD", status="ONGOING",
            occurred_at=timezone.now(), created_by=self.owner,
        )
        file = SymptomAttachment.objects.create(symptom=log, kind="PHOTO", content_type="image/jpeg", data=b"x", size=1)
        client = self.share(PetAccess.Level.RECORD)
        calls = (
            ("patch", f"{self.b}/reminders/{self.reminder.pk}/", {"notes": "x"}),
            ("delete", f"{self.b}/reminders/{self.reminder.pk}/", None),
            ("patch", f"{self.b}/symptoms/{log.pk}/", {"status": "RESOLVED"}),
            ("post", f"{self.b}/symptoms/{log.pk}/attachments/", {}),
            ("delete", f"{self.b}/symptoms/{log.pk}/attachments/{file.pk}/", None),
        )
        for method, url, body in calls:
            self.assertEqual(getattr(client, method)(url, body, format="json").status_code, 403, f"{method} {url}")

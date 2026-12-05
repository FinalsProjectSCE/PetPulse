from datetime import date

from django.test import TestCase
from rest_framework.test import APIClient

from documents.models import Document
from pets.models import Pet
from pets.tests import make_user
from sharing.models import PetAccess
from sharing.tests import grant, make_vet

from .models import Consultation, ConsultationMessage


def threads_url(pet_id: int, thread_id: int | None = None) -> str:
    return f"/api/pets/{pet_id}/consultations/" + (f"{thread_id}/" if thread_id else "")


class ConsultationTestCase(TestCase):
    def setUp(self):
        self.owner = make_user("noa")
        self.owner.first_name, self.owner.last_name = "Noa", "Mizrahi"
        self.owner.save()
        self.pet = Pet.objects.create(owner=self.owner, name="Rex", species="DOG", birth_date=date(2022, 3, 2))
        self.vet = make_vet("cohen", "David", "Cohen", "Haifa Vet Center")
        grant(self.pet, self.vet, PetAccess.Level.VIEW)
        self.client = APIClient()

    def as_user(self, user):
        self.client.force_authenticate(user)
        return self.client

    def make_doc(self, pet=None, name="X-ray") -> Document:
        return Document.objects.create(
            pet=pet or self.pet, name=name, doc_type="IMAGING", document_date=date(2026, 1, 5), kind="PDF",
            content_type="application/pdf", data=b"%PDF-", size=5, created_by=self.owner,
        )

    def start(self, user=None, **overrides):
        body = {"vet": self.vet.id, "subject": "Limping after a walk", "body": "He limps on the front left leg.", "documents": []}
        body.update(overrides)
        return self.as_user(user or self.owner).post(threads_url(self.pet.id), body, format="json")


class StartConsultationTests(ConsultationTestCase):
    def test_ac1_owner_starts_a_thread_with_a_shared_vet(self):
        doc = self.make_doc()
        res = self.start(documents=[doc.id])
        self.assertEqual(res.status_code, 201, res.content)
        thread = Consultation.objects.get()
        self.assertEqual((thread.pet, thread.vet, thread.status), (self.pet, self.vet, "OPEN"))
        message = thread.messages.get()
        self.assertEqual((message.author, message.body), (self.owner, "He limps on the front left leg."))
        self.assertEqual(list(message.documents.all()), [doc])
        self.assertEqual(res.json()["vet_name"], "Dr. David Cohen · Haifa Vet Center")
        self.assertEqual(res.json()["vet_id"], self.vet.id)
        self.assertEqual(res.json()["status_label"], "Waiting for the vet")

    def test_vet_must_be_a_vet_the_pet_is_shared_with(self):
        family = make_user("dana")
        grant(self.pet, family, PetAccess.Level.EDIT)
        stranger_vet = make_vet("levi", "Ron", "Levi")
        for vet_id in (family.id, stranger_vet.id, 99999):
            with self.subTest(vet_id=vet_id):
                res = self.start(vet=vet_id)
                self.assertEqual(res.status_code, 400)
                self.assertEqual(res.json()["vet"], ["Choose a vet Rex is shared with."])

    def test_attachments_must_be_this_pets_and_at_most_five(self):
        other = Pet.objects.create(owner=self.owner, name="Mia", species="CAT", birth_date=date(2023, 1, 1))
        res = self.start(documents=[self.make_doc(pet=other).id])
        self.assertEqual(res.json()["documents"], ["Attach only Rex's documents."])
        res = self.start(documents=[self.make_doc().id for _ in range(6)])
        self.assertEqual(res.json()["documents"], ["Attach at most 5 documents."])

    def test_blank_subject_or_question(self):
        self.assertEqual(self.start(subject="  ").json()["subject"], ["Give the consultation a subject."])
        self.assertEqual(self.start(body="  ").json()["body"], ["Write your question."])

    def test_nothing_is_saved_on_any_error(self):
        self.start(vet=99999)
        self.start(body="")
        self.assertEqual((Consultation.objects.count(), ConsultationMessage.objects.count()), (0, 0))

    def test_only_the_owner_starts(self):
        family = make_user("dana")
        grant(self.pet, family, PetAccess.Level.EDIT)
        for user in (family, self.vet):
            with self.subTest(user=user.username):
                res = self.start(user)
                self.assertEqual(res.status_code, 403)
                self.assertEqual(res.json()["detail"], "Only Rex's owner can start a consultation.")
        self.assertEqual(Consultation.objects.count(), 0)

    def test_put_patch_delete_are_not_allowed(self):
        thread_id = self.start().json()["id"]
        client = self.as_user(self.owner)
        self.assertEqual(client.patch(threads_url(self.pet.id, thread_id), {}, format="json").status_code, 405)
        self.assertEqual(client.put(threads_url(self.pet.id, thread_id), {}, format="json").status_code, 405)
        self.assertEqual(client.delete(threads_url(self.pet.id, thread_id)).status_code, 405)


class ReadConsultationTests(ConsultationTestCase):
    def test_ac4_vet_lists_and_opens_the_thread(self):
        doc = self.make_doc(name="Blood test")
        thread_id = self.start(documents=[doc.id]).json()["id"]
        vet = self.as_user(self.vet)
        listed = vet.get(threads_url(self.pet.id)).json()
        self.assertEqual([t["id"] for t in listed], [thread_id])
        self.assertTrue(listed[0]["waiting_on_me"])
        self.assertEqual(listed[0]["message_count"], 1)
        detail = vet.get(threads_url(self.pet.id, thread_id)).json()
        self.assertEqual(detail["owner_name"], "Noa Mizrahi (owner)")
        message = detail["messages"][0]
        self.assertEqual((message["author_name"], message["mine"]), ("Noa Mizrahi (owner)", False))
        self.assertEqual(message["documents"], [{"id": doc.id, "name": "Blood test", "doc_type_label": "Imaging", "kind": "PDF"}])

    def test_owner_is_not_the_one_waiting_after_asking(self):
        self.start()
        self.assertFalse(self.as_user(self.owner).get(threads_url(self.pet.id)).json()[0]["waiting_on_me"])

    def test_access_list_carries_the_person_user_id(self):
        access = self.as_user(self.owner).get(f"/api/pets/{self.pet.id}/access/").json()
        self.assertEqual([a["user_id"] for a in access], [self.vet.id])


def messages_url(pet_id: int, thread_id: int) -> str:
    return f"{threads_url(pet_id, thread_id)}messages/"


class ReplyTests(ConsultationTestCase):
    def setUp(self):
        super().setUp()
        self.thread_id = self.start().json()["id"]

    def reply(self, user, body="Rest him for a week.", documents=()):
        return self.as_user(user).post(
            messages_url(self.pet.id, self.thread_id), {"body": body, "documents": list(documents)}, format="json"
        )

    def thread(self) -> Consultation:
        return Consultation.objects.get(pk=self.thread_id)

    def test_vet_reply_answers_and_owner_reply_waits_for_the_vet(self):
        before = self.thread().last_message_at
        res = self.reply(self.vet)
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()["author_name"], "Dr. David Cohen · Haifa Vet Center")
        self.assertEqual(self.thread().status, "ANSWERED")
        self.assertGreater(self.thread().last_message_at, before)
        self.reply(self.owner, "Thanks, should I ice it?")
        self.assertEqual(self.thread().status, "OPEN")
        self.assertEqual(self.thread().messages.count(), 3)

    def test_reply_can_attach_the_pets_documents(self):
        doc = self.make_doc(name="X-ray")
        res = self.reply(self.vet, documents=[doc.id])
        self.assertEqual([d["name"] for d in res.json()["documents"]], ["X-ray"])

    def test_empty_reply_is_refused_and_changes_nothing(self):
        doc = self.make_doc()
        for body, docs in (("   ", ()), ("", (doc.id,))):
            with self.subTest(body=body):
                res = self.reply(self.vet, body, docs)
                self.assertEqual(res.status_code, 400)
                self.assertEqual(res.json()["body"], ["Write a message."])
        self.assertEqual((self.thread().status, self.thread().messages.count()), ("OPEN", 1))

    def test_owner_closes_and_reopens_and_closed_threads_take_no_replies(self):
        self.reply(self.vet)
        client = self.as_user(self.owner)
        res = client.post(f"{threads_url(self.pet.id, self.thread_id)}close/")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual((res.json()["status"], self.thread().closed_at is not None), ("CLOSED", True))
        for user in (self.owner, self.vet):
            res = self.reply(user)
            self.assertEqual(res.status_code, 400)
            self.assertEqual(res.json()["detail"], "This consultation is closed. Reopen it to reply.")
        res = self.as_user(self.owner).post(f"{threads_url(self.pet.id, self.thread_id)}reopen/")
        self.assertEqual(res.json()["status"], "ANSWERED")  # the vet wrote last
        self.assertIsNone(self.thread().closed_at)

    def test_reopen_waits_for_the_vet_when_the_owner_wrote_last(self):
        client = self.as_user(self.owner)
        client.post(f"{threads_url(self.pet.id, self.thread_id)}close/")
        self.assertEqual(client.post(f"{threads_url(self.pet.id, self.thread_id)}reopen/").json()["status"], "OPEN")

    def test_the_vet_cannot_close_or_reopen(self):
        vet = self.as_user(self.vet)
        for action in ("close", "reopen"):
            res = vet.post(f"{threads_url(self.pet.id, self.thread_id)}{action}/")
            self.assertEqual(res.status_code, 403)
            self.assertEqual(res.json()["detail"], "Only the owner can close or reopen a consultation.")
        self.assertEqual(self.thread().status, "OPEN")

    def test_deleted_vet_account_keeps_the_history_but_takes_no_replies(self):
        self.reply(self.vet)
        self.vet.delete()
        client = self.as_user(self.owner)
        detail = client.get(threads_url(self.pet.id, self.thread_id)).json()
        self.assertEqual((detail["vet_name"], detail["vet_id"]), ("A deleted account", None))
        self.assertEqual(detail["messages"][1]["author_name"], "A deleted account")
        res = self.reply(self.owner)
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["detail"], "The vet's account no longer exists.")

    def test_a_deleted_document_just_drops_out_of_the_message(self):
        doc = self.make_doc()
        self.reply(self.vet, documents=[doc.id])
        doc.delete()
        res = self.as_user(self.owner).get(threads_url(self.pet.id, self.thread_id))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["messages"][1]["documents"], [])


class PrivacyTests(ConsultationTestCase):
    """AC6: only the owner and the thread's vet ever see it; to anyone else it doesn't exist (404)."""

    def setUp(self):
        super().setUp()
        self.thread_id = self.start().json()["id"]

    def assert_hidden_from(self, user):
        client = self.as_user(user)
        self.assertEqual(client.get(threads_url(self.pet.id)).json(), [])
        base = threads_url(self.pet.id, self.thread_id)
        self.assertEqual(client.get(base).status_code, 404)
        self.assertEqual(client.post(f"{base}messages/", {"body": "hi"}, format="json").status_code, 404)
        self.assertEqual(client.post(f"{base}close/").status_code, 404)

    def test_a_second_vet_and_family_with_edit_access_see_nothing(self):
        second_vet = make_vet("levi", "Ron", "Levi")
        family = make_user("dana")
        grant(self.pet, second_vet, PetAccess.Level.EDIT)
        grant(self.pet, family, PetAccess.Level.EDIT)
        for user in (second_vet, family):
            with self.subTest(user=user.username):
                self.assert_hidden_from(user)
        self.assertEqual(ConsultationMessage.objects.count(), 1)

    def test_thread_id_under_another_pets_url_is_404(self):
        other = Pet.objects.create(owner=self.owner, name="Mia", species="CAT", birth_date=date(2023, 1, 1))
        client = self.as_user(self.owner)
        self.assertEqual(client.get(threads_url(other.id, self.thread_id)).status_code, 404)
        self.assertEqual(client.post(f"{threads_url(other.id, self.thread_id)}messages/", {"body": "x"}, format="json").status_code, 404)

    def test_revoked_vet_loses_the_thread_at_once_and_the_owner_keeps_it(self):
        PetAccess.objects.filter(user=self.vet).delete()
        vet = self.as_user(self.vet)
        self.assertEqual(vet.get(threads_url(self.pet.id)).status_code, 404)
        self.assertEqual(vet.get(threads_url(self.pet.id, self.thread_id)).status_code, 404)
        self.assertEqual(vet.post(f"{threads_url(self.pet.id, self.thread_id)}messages/", {"body": "x"}, format="json").status_code, 404)
        self.assertEqual(vet.get("/api/consultations/").json(), [])
        self.assertEqual(ConsultationMessage.objects.count(), 1)
        self.assertEqual(self.as_user(self.owner).get(threads_url(self.pet.id, self.thread_id)).status_code, 200)

    def test_stranger_404_and_signed_out_401(self):
        self.assertEqual(self.as_user(make_user("eve")).get(threads_url(self.pet.id)).status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(threads_url(self.pet.id)).status_code, 401)
        self.assertEqual(self.client.get("/api/consultations/").status_code, 401)

    def test_not_in_the_medical_file_or_at_a_glance(self):
        from django.utils import timezone

        from medical_file.timeline import build_timeline
        from summary.summary import build_summary

        self.assertEqual(build_timeline(self.pet), [])
        summary = build_summary(self.pet, timezone.localdate())
        self.assertEqual(set(summary), {"active_medications", "care_attention", "open_symptoms", "recent_events", "recent_documents"})
        self.assertEqual(summary["recent_events"], [])


class InboxTests(ConsultationTestCase):
    def test_vet_inbox_across_pets_waiting_first(self):
        mia = Pet.objects.create(owner=self.owner, name="Mia", species="CAT", birth_date=date(2023, 1, 1))
        grant(mia, self.vet, PetAccess.Level.VIEW)
        answered = self.start().json()["id"]
        self.as_user(self.vet).post(messages_url(self.pet.id, answered), {"body": "Rest."}, format="json")
        waiting = self.as_user(self.owner).post(
            threads_url(mia.id), {"vet": self.vet.id, "subject": "Not eating", "body": "Since Monday."}, format="json"
        ).json()["id"]

        inbox = self.as_user(self.vet).get("/api/consultations/").json()
        self.assertEqual([t["id"] for t in inbox], [waiting, answered])
        self.assertEqual([t["pet_name"] for t in inbox], ["Mia", "Rex"])
        self.assertEqual([t["id"] for t in self.client.get("/api/consultations/?waiting=1").json()], [waiting])

    def test_owner_inbox_lists_their_threads_answered_first(self):
        first = self.start(subject="First").json()["id"]
        second = self.start(subject="Second").json()["id"]
        self.as_user(self.vet).post(messages_url(self.pet.id, first), {"body": "Rest."}, format="json")
        inbox = self.as_user(self.owner).get("/api/consultations/").json()
        self.assertEqual([t["id"] for t in inbox], [first, second])
        self.assertTrue(inbox[0]["waiting_on_me"])

    def test_other_vets_inbox_is_empty(self):
        self.start()
        other = make_vet("levi")
        grant(self.pet, other, PetAccess.Level.EDIT)
        self.assertEqual(self.as_user(other).get("/api/consultations/").json(), [])


class VetMustStillReadTests(ConsultationTestCase):
    """Review fix: a question can't go to a vet who can no longer read it (access revoked or account deactivated)."""

    def setUp(self):
        super().setUp()
        self.thread_id = self.start().json()["id"]

    def owner_reply(self):
        return self.as_user(self.owner).post(messages_url(self.pet.id, self.thread_id), {"body": "Any news?"}, format="json")

    def test_owner_cannot_write_to_a_revoked_vet(self):
        PetAccess.objects.filter(user=self.vet).delete()
        res = self.owner_reply()
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["detail"], "Dr. David Cohen no longer has access to Rex. Share Rex again to continue.")
        self.assertEqual(ConsultationMessage.objects.count(), 1)
        detail = self.as_user(self.owner).get(threads_url(self.pet.id, self.thread_id)).json()
        self.assertFalse(detail["vet_has_access"])
        self.assertFalse(self.client.get(threads_url(self.pet.id)).json()[0]["vet_has_access"])

    def test_deactivated_vet_takes_no_new_questions_or_replies(self):
        self.vet.is_active = False
        self.vet.save()
        self.assertEqual(self.owner_reply().status_code, 400)
        res = self.start()
        self.assertEqual(res.json()["vet"], ["Choose a vet Rex is shared with."])

    def test_vet_with_access_is_flagged_readable(self):
        self.assertTrue(self.as_user(self.owner).get(threads_url(self.pet.id, self.thread_id)).json()["vet_has_access"])
        self.assertTrue(self.client.get("/api/consultations/").json()[0]["vet_has_access"])

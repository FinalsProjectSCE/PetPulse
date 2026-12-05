from datetime import date, datetime, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from care.models import CareRecord
from documents.models import Document
from medical_file.timeline import build_timeline
from medications.models import Medication
from pets.models import Pet
from pets.tests import make_user
from sharing.models import PetAccess
from symptoms.models import SymptomLog

from .summary import build_summary

TODAY = date(2026, 12, 4)


def summary_url(pet_id: int) -> str:
    return f"/api/pets/{pet_id}/summary/"


def days(n: int) -> date:
    return TODAY + timedelta(days=n)


class SummaryTestCase(TestCase):
    def setUp(self):
        self.owner = make_user("noa")
        self.pet = Pet.objects.create(owner=self.owner, name="Rex", species="DOG", birth_date=date(2022, 3, 2))

    def med(self, name: str, start: int, end: int | None, **fields) -> Medication:
        return Medication.objects.create(
            pet=self.pet, name=name, dosage="1 tablet", frequency="DAILY", dose_times=["08:00"],
            start_date=days(start), end_date=None if end is None else days(end), created_by=self.owner, **fields,
        )

    def care(self, name: str, given: int, next_due: int | None) -> CareRecord:
        return CareRecord.objects.create(
            pet=self.pet, category="VACCINE", name=name, given_on=days(given),
            next_due=None if next_due is None else days(next_due), created_by=self.owner,
        )

    def symptom(self, description: str, days_ago: int, status: str = "ONGOING") -> SymptomLog:
        moment = timezone.make_aware(datetime.combine(days(-days_ago), datetime.min.time())) + timedelta(hours=10)
        return SymptomLog.objects.create(
            pet=self.pet, description=description, severity="MILD", status=status, occurred_at=moment,
            created_by=self.owner,
        )


class US10SummaryTests(SummaryTestCase):
    def test_active_medicines_only(self):
        self.med("Carprofen", -5, 5)
        self.med("Amoxicillin", -20, -1)  # ended yesterday
        self.med("Gabapentin", 1, None)  # starts tomorrow
        self.med("Apoquel", -100, None)  # ongoing
        meds = build_summary(self.pet, TODAY)["active_medications"]
        self.assertEqual([m["name"] for m in meds], ["Apoquel", "Carprofen"])
        self.assertEqual(
            set(meds[0]), {"id", "name", "dosage", "frequency", "dose_times", "end_date"}
        )
        self.assertEqual(meds[1]["end_date"], days(5).isoformat())

    def test_care_needing_attention_only(self):
        self.care("DHPP", -400, 10)  # due soon
        self.care("Rabies", -370, -5)  # overdue
        self.care("Leptospirosis", -300, 60)  # up to date
        self.care("Bordetella", -400, -30)  # overdue but renewed below
        self.care("Bordetella", -2, 360)
        self.care("Microchip check", -50, None)  # no next due
        items = build_summary(self.pet, TODAY)["care_attention"]
        self.assertEqual([(i["name"], i["due_status"]) for i in items], [("Rabies", "OVERDUE"), ("DHPP", "DUE_SOON")])
        self.assertEqual(set(items[0]), {"id", "name", "category", "next_due", "due_status"})

    def test_open_symptoms_only_newest_first(self):
        self.symptom("Coughing", 5)
        self.symptom("Limping", 1)
        self.symptom("Vomiting", 2, status="RESOLVED")
        items = build_summary(self.pet, TODAY)["open_symptoms"]
        self.assertEqual([s["description"] for s in items], ["Limping", "Coughing"])
        self.assertEqual(set(items[0]), {"id", "description", "severity", "occurred_at"})

    def test_recent_events_are_the_newest_five(self):
        for n in range(7):
            self.care(f"Vaccine {n}", -n * 10, None)
        events = build_summary(self.pet, TODAY)["recent_events"]
        self.assertEqual(len(events), 5)
        self.assertEqual(events, build_timeline(self.pet, TODAY)[:5])

    def test_recent_documents_are_the_newest_three_by_document_date(self):
        """PET-7 (AC6): the vet sees the newest papers first."""
        made = [
            Document.objects.create(
                pet=self.pet, name=f"Doc {n}", doc_type="LAB", document_date=days(-n * 30), kind="PDF",
                content_type="application/pdf", data=b"%PDF-", size=5, created_by=self.owner,
            )
            for n in (3, 0, 2, 1)
        ]
        docs = build_summary(self.pet, TODAY)["recent_documents"]
        self.assertEqual([d["name"] for d in docs], ["Doc 0", "Doc 1", "Doc 2"])
        self.assertEqual(docs[0], {
            "id": made[1].id, "name": "Doc 0", "doc_type": "LAB", "doc_type_label": "Lab result",
            "document_date": days(0).isoformat(), "kind": "PDF",
        })

    def test_empty_pet(self):
        self.assertEqual(
            build_summary(self.pet, TODAY),
            {"active_medications": [], "care_attention": [], "open_symptoms": [], "recent_events": [], "recent_documents": []},
        )


class US10SummaryAccessTests(SummaryTestCase):
    def test_access(self):
        vet = make_user("dcohen", role=User.Role.VETERINARIAN)
        client = APIClient()
        client.force_authenticate(self.owner)
        self.assertEqual(client.get(summary_url(self.pet.pk)).status_code, 200)
        self.assertEqual(client.post(summary_url(self.pet.pk), {}, format="json").status_code, 405)

        client.force_authenticate(vet)
        self.assertEqual(client.get(summary_url(self.pet.pk)).status_code, 404)  # not shared
        grant = PetAccess.objects.create(pet=self.pet, user=vet, level="VIEW", granted_by=self.owner)
        response = client.get(summary_url(self.pet.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(set(response.json()), {"active_medications", "care_attention", "open_symptoms", "recent_events", "recent_documents"})
        grant.delete()
        self.assertEqual(client.get(summary_url(self.pet.pk)).status_code, 404)  # access removed

        client.force_authenticate(None)
        self.assertEqual(client.get(summary_url(self.pet.pk)).status_code, 401)


class US10DueWindowTests(SummaryTestCase):
    def test_due_today_and_in_30_days_count_but_31_does_not(self):
        self.care("Due today", -365, 0)
        self.care("Due in 30", -335, 30)
        self.care("Due in 31", -334, 31)
        names = [i["name"] for i in build_summary(self.pet, TODAY)["care_attention"]]
        self.assertEqual(names, ["Due today", "Due in 30"])

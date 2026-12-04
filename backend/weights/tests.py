from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from pets.models import Pet
from pets.tests import make_user

from .models import WeightEntry


def list_url(pet_id: int) -> str:
    return f"/api/pets/{pet_id}/weights/"


def detail_url(pet_id: int, entry_id: int) -> str:
    return f"/api/pets/{pet_id}/weights/{entry_id}/"


def days(n: int) -> date:
    """A date n days from today (negative = in the past)."""
    return timezone.localdate() + timedelta(days=n)


class WeightApiTestCase(TestCase):
    def setUp(self):
        self.owner = make_user("noa")
        self.other_owner = make_user("dana")
        self.vet = make_user("dr_levi", role=User.Role.VETERINARIAN)
        self.pet = self.make_pet(self.owner, "Milo")
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    @staticmethod
    def make_pet(owner: User, name: str) -> Pet:
        return Pet.objects.create(owner=owner, name=name, species="DOG", birth_date=date(2024, 7, 2))

    def make_entry(self, kg: str, measured_on: date, created_by: User | None = None) -> WeightEntry:
        return WeightEntry.objects.create(
            pet=self.pet, weight_kg=kg, measured_on=measured_on, created_by=created_by or self.owner
        )


class WeightEntryTests(WeightApiTestCase):
    def test_create_and_list_newest_first(self):
        first = self.client.post(list_url(self.pet.pk), {"measured_on": "2026-01-10", "weight_kg": "30.00"}, format="json")
        second = self.client.post(
            list_url(self.pet.pk), {"measured_on": "2026-03-01", "weight_kg": "31.20", "notes": " after walk "}, format="json"
        )

        self.assertEqual(first.status_code, 201, first.content)
        self.assertEqual(second.status_code, 201, second.content)
        body = self.client.get(list_url(self.pet.pk)).json()
        self.assertEqual([e["measured_on"] for e in body], ["2026-03-01", "2026-01-10"])
        self.assertEqual(body[0]["weight_kg"], "31.20")
        self.assertEqual(body[0]["notes"], "after walk")
        self.assertTrue(body[0]["mine"])
        entry = WeightEntry.objects.get(pk=body[0]["id"])
        self.assertEqual((entry.pet, entry.created_by), (self.pet, self.owner))

    def test_validation(self):
        cases = [
            ({"weight_kg": "0"}, "weight_kg"),
            ({"weight_kg": "-1"}, "weight_kg"),
            ({"weight_kg": "250"}, "weight_kg"),
            ({"measured_on": days(1).isoformat()}, "measured_on"),
            ({"measured_on": "2024-07-01"}, "measured_on"),  # the day before Milo was born
        ]
        for override, field in cases:
            with self.subTest(override=override):
                data = {"measured_on": days(0).isoformat(), "weight_kg": "30.00", **override}
                res = self.client.post(list_url(self.pet.pk), data, format="json")
                self.assertEqual(res.status_code, 400, res.content)
                self.assertIn(field, res.json())
        self.assertFalse(WeightEntry.objects.exists())

    def test_one_measurement_per_day(self):
        self.make_entry("30.00", date(2026, 3, 1))
        res = self.client.post(list_url(self.pet.pk), {"measured_on": "2026-03-01", "weight_kg": "31.00"}, format="json")
        self.assertEqual(res.status_code, 400, res.content)
        self.assertIn("measured_on", res.json())

        other = self.make_entry("30.50", date(2026, 3, 5))
        moved = self.client.patch(detail_url(self.pet.pk, other.pk), {"measured_on": "2026-03-01"}, format="json")
        self.assertEqual(moved.status_code, 400, moved.content)
        self.assertIn("measured_on", moved.json())
        # Saving an entry on its own day is fine, and another pet may use the same day.
        self.assertEqual(self.client.patch(detail_url(self.pet.pk, other.pk), {"weight_kg": "30.60"}, format="json").status_code, 200)
        other_pet = self.make_pet(self.owner, "Luna")
        self.assertEqual(self.client.post(list_url(other_pet.pk), {"measured_on": "2026-03-01", "weight_kg": "4"}, format="json").status_code, 201)

    def test_edit_and_delete_author_only(self):
        mine = self.make_entry("30.00", days(-20))
        theirs = self.make_entry("30.50", days(-10), created_by=self.other_owner)

        self.assertEqual(self.client.patch(detail_url(self.pet.pk, theirs.pk), {"weight_kg": "31"}, format="json").status_code, 403)
        self.assertEqual(self.client.delete(detail_url(self.pet.pk, theirs.pk)).status_code, 403)
        res = self.client.patch(detail_url(self.pet.pk, mine.pk), {"weight_kg": "29.90"}, format="json")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.json()["weight_kg"], "29.90")
        self.assertFalse(self.client.get(list_url(self.pet.pk)).json()[0]["mine"])  # theirs is newest

    def test_cannot_delete_only_entry(self):
        only = self.make_entry("30.00", days(-20))
        res = self.client.delete(detail_url(self.pet.pk, only.pk))
        self.assertEqual(res.status_code, 400)
        self.assertIn("at least one weight", res.json()["detail"])

        self.make_entry("31.00", days(-5))
        self.assertEqual(self.client.delete(detail_url(self.pet.pk, only.pk)).status_code, 204)

    def test_access(self):
        entry = self.make_entry("30.00", days(-20))
        other_pet = self.make_pet(self.other_owner, "Bella")

        self.assertEqual(self.client.get(list_url(other_pet.pk)).status_code, 404)
        self.assertEqual(self.client.post(list_url(other_pet.pk), {"measured_on": "2026-01-10", "weight_kg": "3"}, format="json").status_code, 404)
        self.client.force_authenticate(self.other_owner)
        self.assertEqual(self.client.get(detail_url(self.pet.pk, entry.pk)).status_code, 404)
        self.client.force_authenticate(self.vet)  # no access granted (PET-16)
        self.assertEqual(self.client.get(list_url(self.pet.pk)).status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(list_url(self.pet.pk)).status_code, 401)

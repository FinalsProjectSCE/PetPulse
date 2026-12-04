"""Moves each pet's stored weight into its weight history, as the first measurement.

Dated the day the pet was created; the next migration drops the Pet.weight_kg column.
"""

from django.db import migrations
from django.utils import timezone


def copy_weights_to_history(apps, schema_editor):
    Pet = apps.get_model("pets", "Pet")
    WeightEntry = apps.get_model("weights", "WeightEntry")
    WeightEntry.objects.bulk_create(
        WeightEntry(
            pet=pet,
            measured_on=timezone.localdate(pet.created_at),
            weight_kg=pet.weight_kg,
            created_by_id=pet.owner_id,
        )
        for pet in Pet.objects.all()
    )


def copy_latest_back(apps, schema_editor):
    """Undo: put each pet's latest measurement back on the pet."""
    Pet = apps.get_model("pets", "Pet")
    WeightEntry = apps.get_model("weights", "WeightEntry")
    for pet in Pet.objects.all():
        latest = WeightEntry.objects.filter(pet=pet).order_by("-measured_on", "-id").first()
        if latest:
            pet.weight_kg = latest.weight_kg
            pet.save(update_fields=["weight_kg"])


class Migration(migrations.Migration):
    dependencies = [
        ("pets", "0001_initial"),
        ("weights", "0001_initial"),
    ]

    operations = [migrations.RunPython(copy_weights_to_history, copy_latest_back)]

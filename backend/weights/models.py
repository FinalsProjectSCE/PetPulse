from decimal import Decimal

from django.conf import settings
from django.db import models
from rest_framework import serializers

MIN_KG = Decimal("0")
MAX_KG = Decimal("200")


def validate_weight(value: Decimal) -> Decimal:
    """Refuses weights of 0 or less, or over 200 kg (shared with the pet form, PET-1)."""
    if not MIN_KG < value <= MAX_KG:
        raise serializers.ValidationError("Weight must be more than 0 and at most 200 kg.")
    return value


class WeightEntry(models.Model):
    """One dated weight measurement of a pet. The newest one is the pet's current weight."""

    pet = models.ForeignKey("pets.Pet", on_delete=models.CASCADE, related_name="weights")
    measured_on = models.DateField()
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2)
    notes = models.CharField(max_length=300, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-measured_on", "-id"]  # newest first
        constraints = [
            # One measurement per pet per day: a second weighing that day edits the first.
            models.UniqueConstraint(fields=["pet", "measured_on"], name="one_weight_per_pet_per_day"),
        ]

    def __str__(self) -> str:
        return f"{self.pet.name}: {self.weight_kg} kg on {self.measured_on}"

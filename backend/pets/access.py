from django.db.models import DecimalField, OuterRef, Subquery

from weights.models import WeightEntry

from .models import Pet


def latest_weight():
    """The pet's newest measurement in kg (same order as the history: date, then the later-added one)."""
    newest = WeightEntry.objects.filter(pet=OuterRef("pk")).order_by("-measured_on", "-id").values("weight_kg")[:1]
    return Subquery(newest, output_field=DecimalField(max_digits=5, decimal_places=2))


def accessible_pets(user):
    """
    The one access rule for pets and their records.
    Each pet carries `weight_kg`, its latest measurement (None if it has none).
    PET-21 adds pets an owner shared with a vet.
    """
    return Pet.objects.filter(owner=user).annotate(weight_kg=latest_weight())

from django.db.models import Case, CharField, DecimalField, OuterRef, Q, Subquery, Value, When

from sharing.models import PetAccess
from weights.models import WeightEntry

from .models import Pet

OWNER = "OWNER"  # my_access of the pet's owner; shared pets carry the grant's level (VIEW, RECORD or EDIT)


def latest_weight():
    """The pet's newest measurement in kg (same order as the history: date, then the later-added one)."""
    newest = WeightEntry.objects.filter(pet=OuterRef("pk")).order_by("-measured_on", "-id").values("weight_kg")[:1]
    return Subquery(newest, output_field=DecimalField(max_digits=5, decimal_places=2))


def accessible_pets(user):
    """
    The one access rule for pets and their records: the user's own pets plus pets shared with them (PET-16).
    Each pet carries `weight_kg`, its latest measurement (None if it has none),
    and `my_access`: OWNER, EDIT, RECORD or VIEW.
    """
    grants = PetAccess.objects.filter(user=user)
    # A subquery, not a join: a pet shared with several vets must still appear once.
    level = Subquery(grants.filter(pet=OuterRef("pk")).values("level")[:1], output_field=CharField())
    return (
        Pet.objects.filter(Q(owner=user) | Q(pk__in=grants.values("pet")))
        .select_related("owner")
        .annotate(
            weight_kg=latest_weight(),
            my_access=Case(When(owner=user, then=Value(OWNER)), default=level, output_field=CharField()),
        )
    )


def can_edit(pet) -> bool:
    """Whether the caller may write the pet's records; `pet` must come from accessible_pets."""
    return pet.my_access in (OWNER, PetAccess.Level.EDIT)


def can_record_care(pet) -> bool:
    """PET-21: whether the caller may mark doses given and reminders done (owner, EDIT or RECORD)."""
    return can_edit(pet) or pet.my_access == PetAccess.Level.RECORD


def owner_or_author(user, pet, record) -> bool:
    """
    Medicines and reminders (PET-16 ruling A): the pet's owner changes any of them, anyone else only what they added.
    `pet` must come from accessible_pets; `record` has a `created_by`.
    """
    return pet.my_access == OWNER or record.created_by_id == user.id

"""PET-14 (AC6): who may see a consultation — stricter than the pet's records, which the whole care team reads."""

from django.db.models import BooleanField, Case, Exists, OuterRef, Q, Value, When

from pets.access import OWNER
from sharing.models import PetAccess

from .models import Consultation


def visible_consultations(user, pet):
    """
    The pet's threads this user may see: the owner sees all of them, a vet only the ones they're in, anyone else none.
    `pet` must come from accessible_pets(user), so a vet whose access was revoked never gets here (404).
    """
    threads = Consultation.objects.filter(pet=pet)
    if pet.my_access == OWNER:
        return threads
    return threads.filter(vet=user)


def vet_has_access():
    """Per thread, in the query: the vet's account is active and the pet is still shared with them."""
    return Exists(PetAccess.objects.filter(pet=OuterRef("pet"), user=OuterRef("vet"), user__is_active=True))


def waiting_on(user) -> Q:
    """Threads waiting on this user: OPEN ones they're the vet of, ANSWERED ones about their own pets."""
    return Q(status=Consultation.Status.OPEN, vet=user) | Q(status=Consultation.Status.ANSWERED, pet__owner=user)


def is_waiting_on(thread: Consultation, user) -> bool:
    """The same rule as waiting_on(), for one thread already loaded."""
    if thread.status == Consultation.Status.OPEN:
        return thread.vet_id == user.id
    if thread.status == Consultation.Status.ANSWERED:
        return thread.pet.owner_id == user.id
    return False


def inbox(user, pets):
    """
    Every thread the user may see across `pets` (their accessible pets), as owner or as the thread's vet,
    the ones waiting on them first, then newest activity. Each carries `is_waiting`.
    """
    waiting = Case(When(waiting_on(user), then=Value(True)), default=Value(False), output_field=BooleanField())
    return (
        Consultation.objects.filter(pet__in=pets)
        .filter(Q(pet__owner=user) | Q(vet=user))
        .annotate(is_waiting=waiting)
        .order_by("-is_waiting", "-last_message_at", "-id")
    )

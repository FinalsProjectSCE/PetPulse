from rest_framework import permissions

from accounts.models import User

from .access import OWNER, can_edit, can_record_care


class IsPetOwner(permissions.BasePermission):
    """Only pet-owner accounts; used where only owners belong (all-pets reminders, due doses)."""

    message = "Only pet owner accounts can manage pets."

    def has_permission(self, request, view) -> bool:
        """Lets the request through only for pet-owner accounts."""
        return getattr(request.user, "role", None) == User.Role.PET_OWNER


class CanUsePetRecords(permissions.BasePermission):
    """
    PET-16 (US-16 AC5): a pet's records. Anyone with access reads; writing needs the owner or EDIT access.
    PET-21: the actions a viewset lists in `care_actions` (marking doses given, reminders done) also allow RECORD.
    The view's get_pet() answers 404 first when the user has no access at all.
    """

    message = "You can view this pet's records but not change them."

    def has_permission(self, request, view) -> bool:
        if request.method in permissions.SAFE_METHODS:
            return True
        if getattr(view, "action", None) in getattr(view, "care_actions", ()):  # plain APIViews have no action
            return can_record_care(view.get_pet())
        return can_edit(view.get_pet())


class PetProfilePermission(permissions.BasePermission):
    """The pet profile: only pet owners add pets; anyone with access reads; only the owner edits or deletes."""

    message = "Only the pet's owner can change or delete it."

    def has_permission(self, request, view) -> bool:
        if view.action == "create":
            return IsPetOwner().has_permission(request, view)
        return True

    def has_object_permission(self, request, view, pet) -> bool:
        return request.method in permissions.SAFE_METHODS or pet.my_access == OWNER

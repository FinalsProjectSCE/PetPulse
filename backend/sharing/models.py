from django.conf import settings
from django.db import models


class PetAccess(models.Model):
    """
    PET-16 / PET-21: one pet shared with one account (a vet, family member or caregiver), at one level.
    Revoking deletes the row, so access ends on the next request.
    """

    class Level(models.TextChoices):
        VIEW = "VIEW", "Can view"
        RECORD = "RECORD", "Can view and record care"  # PET-21: mark doses given and reminders done only
        EDIT = "EDIT", "Can view and edit"

    pet = models.ForeignKey("pets.Pet", on_delete=models.CASCADE, related_name="access_grants")
    # Named `user`, not `vet`: PET-21 shares with caregivers through the same table.
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="pet_access")
    level = models.CharField(max_length=10, choices=Level.choices)
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    granted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["granted_at", "id"]
        constraints = [models.UniqueConstraint(fields=["pet", "user"], name="one_grant_per_pet_and_user")]

    def __str__(self) -> str:
        return f"{self.pet} → {self.user} ({self.level})"

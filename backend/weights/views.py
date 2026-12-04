from django.shortcuts import get_object_or_404
from rest_framework import exceptions, permissions, viewsets

from pets.access import accessible_pets
from pets.permissions import CanUsePetRecords

from .models import WeightEntry
from .serializers import WeightSerializer


class WeightViewSet(viewsets.ModelViewSet):
    """A pet's weight history (/api/pets/<pet_id>/weights/), newest first."""

    serializer_class = WeightSerializer
    permission_classes = [permissions.IsAuthenticated, CanUsePetRecords]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_pet(self):
        """Loads the pet from the URL once per request; a pet the user can't access answers 404."""
        if not hasattr(self, "_pet"):
            self._pet = get_object_or_404(accessible_pets(self.request.user), pk=self.kwargs["pet_id"])
        return self._pet

    def get_queryset(self):
        return self.get_pet().weights.all()

    def get_serializer_context(self):
        """The pet is needed to check a date isn't before its birth."""
        return {**super().get_serializer_context(), "pet": self.get_pet()}

    def perform_create(self, serializer):
        serializer.save(pet=self.get_pet(), created_by=self.request.user)

    def perform_update(self, serializer):
        self.check_author(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        """Only the author deletes, and never the pet's only measurement (a pet always has a weight)."""
        self.check_author(instance)
        if self.get_pet().weights.count() == 1:
            raise exceptions.ValidationError(
                {"detail": "A pet needs at least one weight. Add a new measurement before deleting this one."}
            )
        instance.delete()

    def check_author(self, entry: WeightEntry):
        if entry.created_by_id != self.request.user.id:
            raise exceptions.PermissionDenied("Only the person who added this measurement can change it.")

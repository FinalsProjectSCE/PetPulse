from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from pets.access import accessible_pets
from pets.permissions import CanUsePetRecords

from .timeline import build_timeline


class MedicalFileView(APIView):
    """PET-2 (US-2): GET /api/pets/<pet_id>/medical-file/ — the pet's medical timeline, newest first (read-only)."""

    permission_classes = [permissions.IsAuthenticated, CanUsePetRecords]

    def get_pet(self):
        """The pet from the URL; a pet the user can't access answers 404."""
        return get_object_or_404(accessible_pets(self.request.user), pk=self.kwargs["pet_id"])

    def get(self, request, pet_id: int):
        """Anyone with access to the pet reads its file (PET-16)."""
        return Response(build_timeline(self.get_pet()))

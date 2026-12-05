from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from pets.access import accessible_pets

from .summary import build_summary


class SummaryView(APIView):
    """PET-10 (US-10): GET /api/pets/<pet_id>/summary/ — the pet's "At a glance" (read-only).
    Anyone with access to the pet reads it; a pet the user can't reach answers 404."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pet_id: int):
        pet = get_object_or_404(accessible_pets(request.user), pk=pet_id)
        return Response(build_summary(pet, timezone.localdate()))

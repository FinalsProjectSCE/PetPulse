from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import exceptions, permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ErrorDetail
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from pets.access import OWNER, accessible_pets

from .serializers import AccessSerializer, LookupSerializer, PersonCardSerializer, already_has_access

# Both reveal whether an email belongs to an account, so both are rate-limited (settings: "share_lookup").
THROTTLED_ACTIONS = ("create", "lookup")


class AccessViewSet(viewsets.ModelViewSet):
    """
    PET-16 / PET-21: the owner manages who (vets, family, caregivers) can reach one pet's records (/api/pets/<pet_id>/access/).
    No access to the pet → 404; access without being the owner → 403.
    """

    serializer_class = AccessSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    throttle_scope = "share_lookup"

    def get_throttles(self):
        """Only finding a person and granting are limited; listing, changing and revoking aren't."""
        return [ScopedRateThrottle()] if self.action in THROTTLED_ACTIONS else []

    def throttled(self, request, wait):
        """A friendlier message than DRF's default; `wait` still fills the Retry-After header."""
        error = exceptions.Throttled(wait)
        error.detail = ErrorDetail("Too many lookups. Try again in an hour.", code=error.default_code)
        raise error

    def get_pet(self):
        """The pet from the URL, only for its owner."""
        if not hasattr(self, "_pet"):
            pet = get_object_or_404(accessible_pets(self.request.user), pk=self.kwargs["pet_id"])
            if pet.my_access != OWNER:
                raise exceptions.PermissionDenied("Only the pet's owner can manage who has access.")
            self._pet = pet
        return self._pet

    def get_queryset(self):
        return self.get_pet().access_grants.select_related("user")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if "pet_id" in self.kwargs:  # absent only while DRF builds its browsable forms
            context["pet"] = self.get_pet()
        return context

    def perform_create(self, serializer):
        """Saves the grant; a second click racing the first gets the same "already has access" answer."""
        person = serializer.validated_data["email"]
        try:
            with transaction.atomic():  # a failed insert must not break an outer transaction
                serializer.save(pet=self.get_pet(), granted_by=self.request.user)
        except IntegrityError:
            raise serializers.ValidationError({"email": [already_has_access(person, self.get_pet())]})

    @action(detail=False, methods=["get"])
    def lookup(self, request, pet_id=None):
        """AC1: the account with this email (`?email=`), so the owner sees who it is before sharing."""
        self.get_pet()
        query = LookupSerializer(data={"email": request.query_params.get("email", "")}, context={"request": request})
        query.is_valid(raise_exception=True)
        return Response(PersonCardSerializer(query.validated_data["email"]).data)

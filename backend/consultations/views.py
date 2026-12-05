from django.db.models import Count, Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import exceptions, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from pets.access import OWNER, accessible_pets

from .access import inbox, vet_has_access, visible_consultations
from .models import ConsultationMessage, ReplyRefused
from .serializers import (
    ConsultationDetailSerializer,
    ConsultationListSerializer,
    MessageSerializer,
    ReplySerializer,
    StartConsultationSerializer,
)


class ReplyNotAllowed(exceptions.APIException):
    """400 with the plain reason ("This consultation is closed. …")."""

    status_code = status.HTTP_400_BAD_REQUEST


class ConsultationViewSet(viewsets.GenericViewSet):
    """
    PET-14 (US-14): a pet's consultations (/api/pets/<pet_id>/consultations/).
    Only the owner and each thread's vet see a thread; anyone else gets 404, as if it didn't exist.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get_pet(self):
        """Loads the pet from the URL once per request; a pet the user can't access answers 404."""
        if not hasattr(self, "_pet"):
            self._pet = get_object_or_404(accessible_pets(self.request.user), pk=self.kwargs["pet_id"])
        return self._pet

    def get_queryset(self):
        """The threads this user may see, with what the answers need, in a fixed number of queries."""
        messages = ConsultationMessage.objects.select_related("author").prefetch_related("documents")
        return (
            visible_consultations(self.request.user, self.get_pet())
            .select_related("pet__owner", "vet")
            .annotate(message_count=Count("messages"), vet_has_access=vet_has_access())
            .prefetch_related(Prefetch("messages", queryset=messages))
        )

    def list(self, request, pet_id=None):
        threads = self.get_queryset()
        return Response(ConsultationListSerializer(threads, many=True, context={"request": request}).data)

    def retrieve(self, request, pet_id=None, pk=None):
        thread = get_object_or_404(self.get_queryset(), pk=pk)
        return Response(ConsultationDetailSerializer(thread, context={"request": request}).data)

    def create(self, request, pet_id=None):
        """Only the pet's owner starts a consultation."""
        pet = self.get_pet()
        if pet.my_access != OWNER:
            raise exceptions.PermissionDenied(f"Only {pet.name}'s owner can start a consultation.")
        serializer = StartConsultationSerializer(data=request.data, context={"request": request, "pet": pet})
        serializer.is_valid(raise_exception=True)
        thread = serializer.save()
        thread = self.get_queryset().get(pk=thread.pk)
        return Response(ConsultationDetailSerializer(thread, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def messages(self, request, pet_id=None, pk=None):
        """A reply from the owner or the thread's vet."""
        thread = get_object_or_404(self.get_queryset(), pk=pk)
        serializer = ReplySerializer(data=request.data, context={"pet": self.get_pet()})
        serializer.is_valid(raise_exception=True)
        try:
            message = thread.add_message(request.user, serializer.validated_data["body"], serializer.validated_data["documents"])
        except ReplyRefused as refused:
            raise ReplyNotAllowed(str(refused)) from refused
        return Response(MessageSerializer(message, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def close(self, request, pet_id=None, pk=None):
        return self.change_state(request, pk, "close")

    @action(detail=True, methods=["post"])
    def reopen(self, request, pet_id=None, pk=None):
        return self.change_state(request, pk, "reopen")

    def change_state(self, request, pk, change: str):
        """Closing and reopening are the owner's: it's their question."""
        thread = get_object_or_404(self.get_queryset(), pk=pk)
        if self.get_pet().my_access != OWNER:
            raise exceptions.PermissionDenied("Only the owner can close or reopen a consultation.")
        getattr(thread, change)()
        thread = self.get_queryset().get(pk=pk)
        return Response(ConsultationDetailSerializer(thread, context={"request": request}).data)


class ConsultationInboxView(APIView):
    """
    PET-14 (AC4): /api/consultations/ — every thread the user is in, across pets they can still reach,
    waiting-on-me first. ?waiting=1 keeps only those. Vets use it as their inbox; owners get theirs too.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        threads = inbox(request.user, accessible_pets(request.user)).select_related("pet__owner", "vet")
        threads = threads.annotate(message_count=Count("messages"), vet_has_access=vet_has_access())
        if request.query_params.get("waiting") == "1":
            threads = threads.filter(is_waiting=True)
        return Response(ConsultationListSerializer(threads, many=True, context={"request": request}).data)

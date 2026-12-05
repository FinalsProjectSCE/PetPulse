from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils.http import content_disposition_header
from rest_framework import exceptions, permissions, viewsets
from rest_framework.decorators import action

from pets.access import accessible_pets, owner_or_author
from pets.permissions import CanUsePetRecords
from pets.views import PayloadTooLarge

from .files import MAX_DOCUMENT_BYTES
from .models import Document
from .serializers import DocumentSerializer

MAX_REQUEST_BYTES = MAX_DOCUMENT_BYTES + 1024 * 1024  # the largest file plus the form fields around it
EXTENSIONS = {Document.Kind.PDF: ".pdf", Document.Kind.IMAGE: ".jpg"}


def file_name(doc: Document) -> str:
    """The name a saved file gets: the document's name (no path separators) plus its extension."""
    return doc.name.replace("/", "-").replace("\\", "-") + EXTENSIONS[doc.kind]


class DocumentViewSet(viewsets.ModelViewSet):
    """PET-7 (US-7): a pet's medical documents (/api/pets/<pet_id>/documents/).

    Any access reads; the owner or EDIT uploads; the owner changes any document, others only their own.
    """

    serializer_class = DocumentSerializer
    permission_classes = [permissions.IsAuthenticated, CanUsePetRecords]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def initial(self, request, *args, **kwargs):
        """After the sign-in check, refuses bodies over 11 MB before reading them (as symptoms do)."""
        super().initial(request, *args, **kwargs)
        if int(request.META.get("CONTENT_LENGTH") or 0) > MAX_REQUEST_BYTES:
            raise PayloadTooLarge("The file must be 10 MB or smaller.")

    def get_pet(self):
        """Loads the pet from the URL once per request; a pet the user can't access answers 404."""
        if not hasattr(self, "_pet"):
            self._pet = get_object_or_404(accessible_pets(self.request.user), pk=self.kwargs["pet_id"])
        return self._pet

    def get_queryset(self):
        """The pet's documents without their bytes (listing never loads files); ?type= keeps one type."""
        docs = self.get_pet().documents.defer("data").select_related("created_by", "pet")
        doc_type = self.request.query_params.get("type")
        return docs.filter(doc_type=doc_type) if doc_type else docs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["pet"] = self.get_pet()
        return context

    def perform_create(self, serializer):
        serializer.save(pet=self.get_pet(), created_by=self.request.user)

    def perform_update(self, serializer):
        self.check_can_change(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        self.check_can_change(instance)
        instance.delete()

    @action(detail=True, methods=["get"], url_path="file")
    def file(self, request, pet_id=None, pk=None):
        """The stored file, for anyone with access: shown in the browser, or saved with ?download=1."""
        doc = get_object_or_404(self.get_pet().documents, pk=pk)  # with its bytes, unlike the list
        disposition = content_disposition_header(request.query_params.get("download") == "1", file_name(doc))
        return HttpResponse(
            bytes(doc.data),
            content_type=doc.content_type,
            headers={"Content-Disposition": disposition, "X-Content-Type-Options": "nosniff"},
        )

    def check_can_change(self, doc: Document):
        """The owner changes any document; anyone else with edit access only what they uploaded."""
        if not owner_or_author(self.request.user, self.get_pet(), doc):
            raise exceptions.PermissionDenied("Only the pet's owner or the person who uploaded this document can change it.")

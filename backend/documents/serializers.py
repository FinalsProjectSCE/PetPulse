from django.utils import timezone
from rest_framework import serializers

from sharing.serializers import author_line

from .files import read_document
from .models import Document

NO_FILE_CHANGE = "To change the file, delete this document and upload it again."


class DocumentSerializer(serializers.ModelSerializer):
    """PET-7: a document's details. The file comes in once, on upload, and is never sent back here (see the file action)."""

    file = serializers.FileField(write_only=True, required=False)
    doc_type_label = serializers.CharField(source="get_doc_type_display", read_only=True)
    uploaded_by = serializers.SerializerMethodField()
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            "id", "name", "doc_type", "doc_type_label", "document_date", "notes",
            "kind", "size", "uploaded_at", "uploaded_by", "mine", "file",
        ]
        read_only_fields = ["id", "kind", "size", "uploaded_at"]

    def get_uploaded_by(self, doc: Document) -> str:
        return author_line(doc.created_by, doc.pet)

    def get_mine(self, doc: Document) -> bool:
        """True if the signed-in user uploaded it."""
        return doc.created_by_id == self.context["request"].user.id

    def validate_name(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Give the document a name.")
        return value

    def validate_notes(self, value: str) -> str:
        return value.strip()

    def validate_document_date(self, value):
        """Not in the future (local date) and not before the pet was born."""
        pet = self.context["pet"]
        if value > timezone.localdate():
            raise serializers.ValidationError("The document date can't be in the future.")
        if value < pet.birth_date:
            raise serializers.ValidationError(f"The document date can't be before {pet.name} was born.")
        return value

    def validate(self, attrs):
        """A new document needs a file, checked by content; an existing one keeps its file."""
        if self.instance is not None:
            if "file" in self.initial_data:
                raise serializers.ValidationError({"file": NO_FILE_CHANGE})
            return attrs
        upload = attrs.pop("file", None)
        if not upload:
            raise serializers.ValidationError({"file": "Choose a PDF or a photo of the document."})
        try:
            kind, content_type, data = read_document(upload)
        except serializers.ValidationError as exc:
            raise serializers.ValidationError({"file": exc.detail}) from exc
        return {**attrs, "kind": kind, "content_type": content_type, "data": data, "size": len(data)}

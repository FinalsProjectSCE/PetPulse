from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    """PET-7: documents in the admin, without the file bytes."""

    list_display = ("name", "pet", "doc_type", "document_date", "kind", "size", "uploaded_at")
    list_filter = ("doc_type", "kind")
    exclude = ("data",)

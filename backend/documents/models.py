from django.conf import settings
from django.db import models


class Document(models.Model):
    """PET-7 (US-7): one medical document of a pet (a PDF or a photo), with the file stored in the database."""

    class DocType(models.TextChoices):
        """What the paper is, for filtering now and for the AI reader later (PET-8)."""

        LAB = "LAB", "Lab result"
        IMAGING = "IMAGING", "Imaging"
        REPORT = "REPORT", "Vet report"
        PRESCRIPTION = "PRESCRIPTION", "Prescription"
        VACCINE_CERT = "VACCINE_CERT", "Vaccination certificate"
        INSURANCE = "INSURANCE", "Insurance"
        OTHER = "OTHER", "Other"

    class Kind(models.TextChoices):
        """PDF or photo, decided by the server from the file's content."""

        PDF = "PDF", "PDF"
        IMAGE = "IMAGE", "Photo"

    pet = models.ForeignKey("pets.Pet", on_delete=models.CASCADE, related_name="documents")
    name = models.CharField(max_length=120)
    doc_type = models.CharField(max_length=20, choices=DocType.choices, default=DocType.OTHER)
    document_date = models.DateField()  # the date on the paper; places it on the timeline
    notes = models.TextField(max_length=1000, blank=True)
    kind = models.CharField(max_length=5, choices=Kind.choices)
    content_type = models.CharField(max_length=40)
    data = models.BinaryField()
    size = models.PositiveIntegerField()
    created_by = models.ForeignKey(  # the uploader; named like other records so owner_or_author works
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-document_date", "-id"]  # newest paper first (AC4)

    def __str__(self) -> str:
        """How a document appears in the admin, e.g. "Blood test (Rex (Dog))"."""
        return f"{self.name} ({self.pet})"

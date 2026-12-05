from django.apps import AppConfig


class DocumentsConfig(AppConfig):
    """Registers the medical documents app (PET-7: upload and keep the pet's medical papers)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "documents"

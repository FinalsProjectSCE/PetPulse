from django.apps import AppConfig


class SharingConfig(AppConfig):
    """Registers the app that shares a pet's records with vets (PET-16)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "sharing"

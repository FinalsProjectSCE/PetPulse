from django.apps import AppConfig


class ConsultationsConfig(AppConfig):
    """Registers the consultations app (PET-14: private owner–vet threads about a pet)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "consultations"

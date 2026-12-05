from django.apps import AppConfig


class SummaryConfig(AppConfig):
    """Registers the pet summary app (PET-10: the vet's "At a glance")."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "summary"

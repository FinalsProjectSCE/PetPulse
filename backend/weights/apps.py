from django.apps import AppConfig


class WeightsConfig(AppConfig):
    """Registers the pet weight history app with Django."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "weights"

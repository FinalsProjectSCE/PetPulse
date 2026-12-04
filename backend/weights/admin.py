from django.contrib import admin

from .models import WeightEntry


@admin.register(WeightEntry)
class WeightEntryAdmin(admin.ModelAdmin):
    """Admin screen for weight measurements, searchable by pet or owner."""

    list_display = ("pet", "measured_on", "weight_kg", "created_by")
    search_fields = ("pet__name", "pet__owner__username")

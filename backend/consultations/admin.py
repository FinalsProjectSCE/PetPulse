from django.contrib import admin

from .models import Consultation, ConsultationMessage


class MessageInline(admin.TabularInline):
    model = ConsultationMessage
    extra = 0
    fields = ("author", "body", "created_at")
    readonly_fields = ("created_at",)


@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    """PET-14: consultations in the admin, with their messages."""

    list_display = ("subject", "pet", "vet", "status", "last_message_at")
    list_filter = ("status",)
    inlines = [MessageInline]

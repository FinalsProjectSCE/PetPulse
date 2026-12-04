from django.contrib import admin

from .models import PetAccess


@admin.register(PetAccess)
class PetAccessAdmin(admin.ModelAdmin):
    list_display = ("pet", "user", "level", "granted_by", "granted_at")
    list_filter = ("level",)

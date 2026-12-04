from django.utils import timezone
from rest_framework import serializers

from .models import WeightEntry, validate_weight


class WeightSerializer(serializers.ModelSerializer):
    """Turns a weight measurement into JSON and validates the add/edit form. The view puts `pet` in the context."""

    mine = serializers.SerializerMethodField()

    class Meta:
        model = WeightEntry
        fields = ["id", "measured_on", "weight_kg", "notes", "mine", "created_at"]
        read_only_fields = ["id", "created_at"]

    def get_mine(self, entry: WeightEntry) -> bool:
        """True if the signed-in user added this measurement, so the screen shows Edit and Delete."""
        return entry.created_by_id == self.context["request"].user.id

    def validate_weight_kg(self, value):
        return validate_weight(value)

    def validate_measured_on(self, value):
        """Not in the future, not before the pet was born, and not a day that already has a measurement."""
        pet = self.context["pet"]
        if value > timezone.localdate():
            raise serializers.ValidationError("The date can't be in the future.")
        if value < pet.birth_date:
            raise serializers.ValidationError("The date can't be before the pet's birth date.")
        same_day = pet.weights.filter(measured_on=value)
        if self.instance is not None:
            same_day = same_day.exclude(pk=self.instance.pk)
        if same_day.exists():
            raise serializers.ValidationError("There's already a measurement on this day. Edit that one instead.")
        return value

    def validate_notes(self, value: str) -> str:
        return value.strip()

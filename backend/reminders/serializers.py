from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from medications.models import Medication

from .models import Reminder


class ReminderSerializer(serializers.ModelSerializer):
    """Turns a reminder into JSON and validates what the form sends.
    The server sets the pet, who created it and whether it's done."""

    pet_name = serializers.CharField(source="pet.name", read_only=True)
    medication = serializers.PrimaryKeyRelatedField(
        queryset=Medication.objects.none(), required=False, allow_null=True  # narrowed to the pet in __init__
    )
    medication_name = serializers.CharField(source="medication.name", read_only=True, default=None)
    is_due = serializers.SerializerMethodField()
    can_mark_done = serializers.BooleanField(source="can_be_marked_done", read_only=True)
    done_by = serializers.SerializerMethodField()
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Reminder
        fields = [
            "id", "pet", "pet_name", "kind", "title", "due_at", "repeat", "medication", "medication_name",
            "notes", "is_due", "can_mark_done", "done_at", "done_by", "done_notes", "mine", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "pet", "done_at", "done_notes", "created_at", "updated_at"]

    def get_mine(self, reminder: Reminder) -> bool:
        """True if the signed-in user added it; with owner-or-author (PET-16) the screen shows Edit and Delete."""
        return reminder.created_by_id == self.context["request"].user.id

    def __init__(self, *args, **kwargs):
        """AC6: only the medicines of the pet in the URL can be linked. Another pet's medicine
        answers "does not exist", like a made-up id, so it never shows that the medicine is there."""
        super().__init__(*args, **kwargs)
        pet = self.context.get("pet")
        if pet is not None:
            self.fields["medication"].queryset = pet.medications.all()

    def validate(self, attrs):
        """A done reminder is history: it can be deleted, not changed.
        Only a Medication reminder can link a medicine (AC6)."""
        if self.instance is not None and self.instance.done_at is not None:
            raise serializers.ValidationError("A done reminder can't be edited.")
        kind = attrs.get("kind", getattr(self.instance, "kind", None))
        medication = attrs.get("medication", getattr(self.instance, "medication", None))
        if medication is not None and kind != Reminder.Kind.MEDICATION:
            raise serializers.ValidationError({"medication": "Only a medication reminder can link a medicine."})
        return attrs

    def get_is_due(self, reminder: Reminder) -> bool:
        """True when it's still open and its time has come (shown as "Overdue")."""
        return reminder.done_at is None and reminder.due_at <= timezone.now()

    def get_done_by(self, reminder: Reminder) -> str | None:
        """Who marked it done: first name, else username; None while it's open."""
        return done_by_name(reminder) if reminder.done_at else None


def done_by_name(reminder: Reminder) -> str:
    """The name shown for who marked it done: first name, else username."""
    user = reminder.done_by
    return (user.first_name or user.username) if user else "A deleted account"


# A browser clock a little ahead of the server must not get its own "now" refused.
CLOCK_SLACK = timedelta(minutes=5)


class MarkDoneSerializer(serializers.Serializer):
    """PET-18: the optional body of "Mark done" — when it was really done and a note about it.
    The view puts the `pet` in the context: the time can't be before it was born."""

    done_at = serializers.DateTimeField(required=False)
    note = serializers.CharField(required=False, allow_blank=True, max_length=300, default="")

    def validate_done_at(self, value):
        """Can be earlier than now (given before it was logged), but never in the future,
        and never before the pet was born (catches typos like year 0026)."""
        if value > timezone.now() + CLOCK_SLACK:
            raise serializers.ValidationError("The time it was done can't be in the future.")
        pet = self.context["pet"]
        if value.date() < pet.birth_date:
            raise serializers.ValidationError(f"The time it was done can't be before {pet.name} was born.")
        return value

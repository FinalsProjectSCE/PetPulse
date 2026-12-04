from rest_framework import serializers

from accounts.models import User

from .models import PetAccess

NOT_A_VET = "No veterinarian account uses this email."


def vet_name(vet: User) -> str:
    """How a vet is shown to owners, e.g. "Dr. David Cohen" (or "Dr. <username>" without a name)."""
    return f"Dr. {vet.get_full_name() or vet.username}"


def already_has_access(vet: User, pet) -> str:
    return f"{vet_name(vet)} already has access to {pet.name}. Change their level in the list."


def find_vet(email: str) -> User:
    """
    The vet account with this exact email (trimmed, any case).
    Owner accounts and unknown emails get the same error, so the form can't be used to find who is registered.
    """
    email = email.strip()
    vet = email and User.objects.filter(email__iexact=email, role=User.Role.VETERINARIAN, is_active=True).first()
    if not vet:  # also a blank email, which must never match an account without one
        raise serializers.ValidationError(NOT_A_VET)
    return vet


class VetCardSerializer(serializers.Serializer):
    """What the owner sees of a vet: name, email and clinic (the lookup's answer)."""

    vet_name = serializers.SerializerMethodField()
    vet_email = serializers.EmailField(source="email")
    clinic_name = serializers.CharField()

    def get_vet_name(self, vet: User) -> str:
        return vet_name(vet)


class LookupSerializer(serializers.Serializer):
    """The ?email= of the lookup: turns it into the vet account."""

    email = serializers.CharField(allow_blank=True, trim_whitespace=True)

    def validate_email(self, value: str) -> User:
        return find_vet(value)


class AccessSerializer(serializers.ModelSerializer):
    """
    One grant. Created with the vet's `email` and a `level`;
    afterwards only the level changes (the email is ignored on edit).
    """

    email = serializers.CharField(write_only=True, allow_blank=True)
    vet_name = serializers.SerializerMethodField()
    vet_email = serializers.EmailField(source="user.email", read_only=True)
    clinic_name = serializers.CharField(source="user.clinic_name", read_only=True)

    class Meta:
        model = PetAccess
        fields = ["id", "email", "level", "vet_name", "vet_email", "clinic_name", "granted_at"]
        read_only_fields = ["id", "granted_at"]

    def get_vet_name(self, access: PetAccess) -> str:
        return vet_name(access.user)

    def validate_email(self, value: str):
        """On create, the vet account; on edit, ignored."""
        return value if self.instance is not None else find_vet(value)

    def validate(self, attrs):
        """A vet has at most one grant per pet."""
        vet = attrs.get("email")
        pet = self.context["pet"]
        if self.instance is None and PetAccess.objects.filter(pet=pet, user=vet).exists():
            raise serializers.ValidationError({"email": already_has_access(vet, pet)})
        return attrs

    def create(self, validated_data):
        vet = validated_data.pop("email")
        return PetAccess.objects.create(user=vet, **validated_data)

    def update(self, instance, validated_data):
        """Only the level changes."""
        instance.level = validated_data.get("level", instance.level)
        instance.save(update_fields=["level"])
        return instance

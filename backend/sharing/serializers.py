from rest_framework import serializers

from accounts.models import User

from .models import PetAccess

NOT_FOUND = "No PetPulse account uses this email."
OWN_ACCOUNT = "That's your own account."


def person_name(user: User) -> str:
    """How a person is shown to the owner: vets as "Dr. David Cohen", others as "Dana Levi" (username without a name)."""
    name = user.get_full_name() or user.username
    return f"Dr. {name}" if user.role == User.Role.VETERINARIAN else name


def author_line(user: User | None, pet) -> str:
    """Who added a record (PET-11 visits, PET-7 documents): "Dr. David Cohen · Haifa Vet Center",
    "Noa Mizrahi (owner)", just the name, or "A deleted account"."""
    if user is None:
        return "A deleted account"
    name = person_name(user)
    if user.role == User.Role.VETERINARIAN and user.clinic_name:
        return f"{name} · {user.clinic_name}"
    if user.id == pet.owner_id:
        return f"{name} (owner)"
    return name


def already_has_access(person: User, pet) -> str:
    return f"{person_name(person)} already has access to {pet.name}. Change their level in the list."


def find_person(email: str, owner: User) -> User:
    """
    PET-21: the active account with this exact email (trimmed, any case): a vet, a family member or a caregiver.
    A blank email never matches, admin accounts are never offered, and the owner can't share with themselves.
    """
    email = email.strip()
    people = User.objects.filter(email__iexact=email, is_active=True, is_staff=False)  # never admin accounts
    person = email and people.first()
    if not person:
        raise serializers.ValidationError(NOT_FOUND)
    if person.pk == owner.pk:
        raise serializers.ValidationError(OWN_ACCOUNT)
    return person


class PersonCardSerializer(serializers.Serializer):
    """The lookup's answer, so the owner sees who it is before sharing: name, email, role and (for vets) clinic."""

    person_name = serializers.SerializerMethodField()
    person_email = serializers.EmailField(source="email")
    role = serializers.CharField()
    clinic_name = serializers.CharField()

    def get_person_name(self, user: User) -> str:
        return person_name(user)


class LookupSerializer(serializers.Serializer):
    """The ?email= of the lookup: turns it into the account."""

    email = serializers.CharField(allow_blank=True, trim_whitespace=True)

    def validate_email(self, value: str) -> User:
        return find_person(value, self.context["request"].user)


class AccessSerializer(serializers.ModelSerializer):
    """
    One grant. Created with the person's `email` and a `level`;
    afterwards only the level changes (the email is ignored on edit).
    """

    email = serializers.CharField(write_only=True, allow_blank=True)
    person_name = serializers.SerializerMethodField()
    person_email = serializers.EmailField(source="user.email", read_only=True)
    role = serializers.CharField(source="user.role", read_only=True)
    clinic_name = serializers.CharField(source="user.clinic_name", read_only=True)
    user_id = serializers.IntegerField(source="user.id", read_only=True)  # PET-14: which vet a consultation goes to

    class Meta:
        model = PetAccess
        fields = ["id", "email", "level", "person_name", "person_email", "role", "clinic_name", "user_id", "granted_at"]
        read_only_fields = ["id", "granted_at"]

    def get_person_name(self, access: PetAccess) -> str:
        return person_name(access.user)

    def validate_email(self, value: str):
        """On create, the account; on edit, ignored."""
        return value if self.instance is not None else find_person(value, self.context["request"].user)

    def validate(self, attrs):
        """A person has at most one grant per pet."""
        person = attrs.get("email")
        pet = self.context["pet"]
        if self.instance is None and PetAccess.objects.filter(pet=pet, user=person).exists():
            raise serializers.ValidationError({"email": already_has_access(person, pet)})
        return attrs

    def create(self, validated_data):
        person = validated_data.pop("email")
        return PetAccess.objects.create(user=person, **validated_data)

    def update(self, instance, validated_data):
        """Only the level changes."""
        instance.level = validated_data.get("level", instance.level)
        instance.save(update_fields=["level"])
        return instance

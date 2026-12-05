from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from accounts.models import User
from sharing.models import PetAccess
from sharing.serializers import author_line

from .access import is_waiting_on
from .models import Consultation, ConsultationMessage

MAX_DOCUMENTS = 5


def check_documents(pet, ids: list[int]):
    """The pet's own documents, at most 5, in the order given."""
    if len(ids) > MAX_DOCUMENTS:
        raise serializers.ValidationError(f"Attach at most {MAX_DOCUMENTS} documents.")
    docs = {d.id: d for d in pet.documents.defer("data").filter(id__in=ids)}
    if len(docs) != len(set(ids)):
        raise serializers.ValidationError(f"Attach only {pet.name}'s documents.")
    return [docs[i] for i in dict.fromkeys(ids)]


class ConsultationListSerializer(serializers.ModelSerializer):
    """PET-14: a thread as it appears in a list (no messages)."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    vet_name = serializers.SerializerMethodField()
    owner_name = serializers.SerializerMethodField()
    pet_id = serializers.IntegerField(source="pet.id", read_only=True)
    pet_name = serializers.CharField(source="pet.name", read_only=True)
    message_count = serializers.SerializerMethodField()
    waiting_on_me = serializers.SerializerMethodField()
    vet_has_access = serializers.SerializerMethodField()

    class Meta:
        model = Consultation
        fields = [
            "id", "subject", "status", "status_label", "vet_id", "vet_name", "vet_has_access", "owner_name", "pet_id", "pet_name",
            "created_at", "last_message_at", "closed_at", "message_count", "waiting_on_me",
        ]

    def get_vet_name(self, thread: Consultation) -> str:
        return author_line(thread.vet, thread.pet)

    def get_owner_name(self, thread: Consultation) -> str:
        return author_line(thread.pet.owner, thread.pet)

    def get_message_count(self, thread: Consultation) -> int:
        count = getattr(thread, "message_count", None)  # annotated in lists
        return thread.messages.count() if count is None else count

    def get_vet_has_access(self, thread: Consultation) -> bool:
        """Whether the vet can still read the thread (annotated in lists; checked directly otherwise)."""
        annotated = getattr(thread, "vet_has_access", None)
        return thread.vet_still_reads() if annotated is None else annotated

    def get_waiting_on_me(self, thread: Consultation) -> bool:
        return is_waiting_on(thread, self.context["request"].user)


class MessageSerializer(serializers.ModelSerializer):
    """One message with its author line and the documents it points to (never their bytes)."""

    author_name = serializers.SerializerMethodField()
    mine = serializers.SerializerMethodField()
    documents = serializers.SerializerMethodField()

    class Meta:
        model = ConsultationMessage
        fields = ["id", "author_name", "mine", "body", "created_at", "documents"]

    def get_author_name(self, message: ConsultationMessage) -> str:
        return author_line(message.author, message.consultation.pet)

    def get_mine(self, message: ConsultationMessage) -> bool:
        return message.author_id == self.context["request"].user.id

    def get_documents(self, message: ConsultationMessage) -> list[dict]:
        return [
            {"id": d.id, "name": d.name, "doc_type_label": d.get_doc_type_display(), "kind": d.kind}
            for d in message.documents.all()
        ]


class ConsultationDetailSerializer(ConsultationListSerializer):
    """A thread with its whole conversation, oldest message first."""

    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ConsultationListSerializer.Meta):
        fields = ConsultationListSerializer.Meta.fields + ["messages"]


class ReplySerializer(serializers.Serializer):
    """A reply in a thread: text, and any of the pet's documents."""

    body = serializers.CharField(max_length=4000, allow_blank=True, trim_whitespace=False)
    documents = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)

    def validate_body(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Write a message.")
        return value

    def validate_documents(self, ids: list[int]):
        return check_documents(self.context["pet"], ids)


class StartConsultationSerializer(serializers.Serializer):
    """The owner's new question: which vet, a subject, the description and any of the pet's documents."""

    vet = serializers.IntegerField()
    subject = serializers.CharField(max_length=120, allow_blank=True)
    body = serializers.CharField(max_length=4000, allow_blank=True, trim_whitespace=False)
    documents = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)

    def validate_vet(self, vet_id: int) -> User:
        """A vet account the pet is shared with right now (any level: replying isn't editing records)."""
        pet = self.context["pet"]
        access = PetAccess.objects.filter(pet=pet, user_id=vet_id, user__role=User.Role.VETERINARIAN, user__is_active=True).select_related("user")
        grant = access.first()
        if grant is None:
            raise serializers.ValidationError(f"Choose a vet {pet.name} is shared with.")
        return grant.user

    def validate_subject(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Give the consultation a subject.")
        return value

    def validate_body(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Write your question.")
        return value

    def validate_documents(self, ids: list[int]):
        return check_documents(self.context["pet"], ids)

    @transaction.atomic
    def create(self, data: dict) -> Consultation:
        """The thread and its first message together, or nothing (NFR04)."""
        pet, author = self.context["pet"], self.context["request"].user
        thread = Consultation.objects.create(
            pet=pet, vet=data["vet"], subject=data["subject"], last_message_at=timezone.now()
        )
        message = ConsultationMessage.objects.create(consultation=thread, author=author, body=data["body"])
        message.documents.set(data["documents"])
        return thread

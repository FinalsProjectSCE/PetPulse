from django.conf import settings
from django.db import models, transaction
from django.utils import timezone


class ReplyRefused(Exception):
    """A reply the thread can't take right now (closed, or the vet's account is gone); the message says why."""


class Consultation(models.Model):
    """PET-14 (US-14): one question about a pet, a private thread between the pet's owner and one vet."""

    class Status(models.TextChoices):
        """Who the thread is waiting for: the vet (OPEN), the owner (ANSWERED), or nobody (CLOSED)."""

        OPEN = "OPEN", "Waiting for the vet"
        ANSWERED = "ANSWERED", "Answered"
        CLOSED = "CLOSED", "Closed"

    pet = models.ForeignKey("pets.Pet", on_delete=models.CASCADE, related_name="consultations")
    vet = models.ForeignKey(  # null once the vet deletes their account; the owner keeps the history
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="consultations"
    )
    subject = models.CharField(max_length=120)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)
    last_message_at = models.DateTimeField()
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-last_message_at", "-id"]  # newest activity first

    def __str__(self) -> str:
        """How a thread appears in the admin, e.g. "Limping (Rex (Dog))"."""
        return f"{self.subject} ({self.pet})"

    def vet_still_reads(self) -> bool:
        """The vet can read this thread: their account is active and the pet is still shared with them."""
        from sharing.models import PetAccess  # sharing doesn't depend on consultations; imported here to keep models light

        return PetAccess.objects.filter(pet_id=self.pet_id, user_id=self.vet_id, user__is_active=True).exists()

    def locked(self) -> "Consultation":
        """This thread re-read under a row lock, so two writes at once can't leave a stale status."""
        return Consultation.objects.select_for_update().get(pk=self.pk)

    @transaction.atomic
    def add_message(self, author, body: str, documents) -> "ConsultationMessage":
        """Saves a reply and what it means for the thread: the vet wrote → ANSWERED, the owner wrote → OPEN."""
        thread = self.locked()
        if thread.status == self.Status.CLOSED:
            raise ReplyRefused("This consultation is closed. Reopen it to reply.")
        if thread.vet_id is None:
            raise ReplyRefused("The vet's account no longer exists.")
        if not thread.vet_still_reads():  # revoked or deactivated: nobody would read the reply
            from sharing.serializers import person_name

            pet = thread.pet.name
            raise ReplyRefused(f"{person_name(thread.vet)} no longer has access to {pet}. Share {pet} again to continue.")
        message = ConsultationMessage.objects.create(consultation=thread, author=author, body=body)
        message.documents.set(documents)
        thread.status = self.Status.ANSWERED if author.id == thread.vet_id else self.Status.OPEN
        thread.last_message_at = message.created_at
        thread.save(update_fields=["status", "last_message_at"])
        return message

    @transaction.atomic
    def close(self) -> None:
        """The owner marks the question resolved; the thread is read-only until reopened."""
        thread = self.locked()
        thread.status, thread.closed_at = self.Status.CLOSED, timezone.now()
        thread.save(update_fields=["status", "closed_at"])

    @transaction.atomic
    def reopen(self) -> None:
        """Back to whoever is waiting: the vet if the owner wrote last, else the owner."""
        thread = self.locked()
        last = thread.messages.order_by("-created_at", "-id").first()
        vet_wrote_last = last is not None and last.author_id is not None and last.author_id == thread.vet_id
        thread.status = self.Status.ANSWERED if vet_wrote_last else self.Status.OPEN
        thread.closed_at = None
        thread.save(update_fields=["status", "closed_at"])


class ConsultationMessage(models.Model):
    """PET-14: one message in a consultation, optionally pointing to some of the pet's documents (PET-7)."""

    consultation = models.ForeignKey(Consultation, on_delete=models.CASCADE, related_name="messages")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    body = models.TextField(max_length=4000)
    documents = models.ManyToManyField("documents.Document", blank=True, related_name="+")  # a deleted document just drops out
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]  # the conversation in the order it happened

    def __str__(self) -> str:
        return f"Message in {self.consultation}"

"""PET-10 (US-10): a pet's "At a glance" for the vet, built from the rules the other apps own.

Reusable by PET-9 (medical summary + PDF). One small function per block.
"""

from datetime import date

from care.status import DUE_SOON, OVERDUE, due_status, replaced_ids
from medical_file.timeline import build_timeline
from pets.models import Pet
from symptoms.models import SymptomLog

RECENT_EVENTS = 5
RECENT_DOCUMENTS = 3


def active_medications(pet: Pet, today: date) -> list[dict]:
    """Medicines whose course covers today (started, not ended), by name."""
    return [
        {"id": m.id, "name": m.name, "dosage": m.dosage, "frequency": m.frequency,
         "dose_times": m.dose_times, "end_date": m.end_date.isoformat() if m.end_date else None}
        for m in pet.medications.order_by("name", "id")
        if m.is_active_on(today)
    ]


def care_attention(pet: Pet, today: date) -> list[dict]:
    """Vaccinations and treatments overdue or due within 30 days, not renewed by a later dose; overdue first."""
    records = list(pet.care_records.all())
    replaced = replaced_ids([(r.id, r.category, r.name, r.given_on) for r in records])
    items = []
    for r in records:
        status = due_status(r.next_due, r.id in replaced, today)
        if status in (OVERDUE, DUE_SOON):
            items.append({"id": r.id, "name": r.name, "category": r.category,
                          "next_due": r.next_due.isoformat(), "due_status": status})
    return sorted(items, key=lambda i: (i["due_status"] != OVERDUE, i["next_due"], i["id"]))


def open_symptoms(pet: Pet) -> list[dict]:
    """Symptoms still ongoing, newest first."""
    ongoing = pet.symptoms.filter(status=SymptomLog.Status.ONGOING).order_by("-occurred_at", "-id")
    return [
        {"id": s.id, "description": s.description, "severity": s.severity, "occurred_at": s.occurred_at.isoformat()}
        for s in ongoing
    ]


def recent_documents(pet: Pet) -> list[dict]:
    """PET-7: the newest papers by the date on them."""
    return [
        {
            "id": d.id, "name": d.name, "doc_type": d.doc_type, "doc_type_label": d.get_doc_type_display(),
            "document_date": d.document_date.isoformat(), "kind": d.kind,
        }
        for d in pet.documents.defer("data")[:RECENT_DOCUMENTS]
    ]


def build_summary(pet: Pet, today: date) -> dict:
    """The blocks a vet checks first."""
    return {
        "active_medications": active_medications(pet, today),
        "care_attention": care_attention(pet, today),
        "open_symptoms": open_symptoms(pet),
        "recent_events": build_timeline(pet, today)[:RECENT_EVENTS],
        "recent_documents": recent_documents(pet),
    }

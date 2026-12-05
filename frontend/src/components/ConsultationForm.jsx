import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { vetChoices } from "../lib/consultations";
import usePetDocuments from "../hooks/usePetDocuments";
import { DocumentPicker } from "../ui/ConsultationCards";

const MAX_DOCUMENTS = 5; // same limit as the API

/** A field's error under it, linked with aria-describedby (NFR03). */
function FieldError({ id, messages }) {
  if (!messages) return null;
  return <p className="field-error" id={id}>{[].concat(messages).join(" ")}</p>;
}

/**
 * PET-14 (AC1–AC3): the owner asks one of the pet's vets a question — vet, subject, description, documents.
 * With no vet in the care team yet, it explains and offers the Sharing tab.
 */
export default function ConsultationForm({ pet, onSaved, onCancel, onGoToSharing }) {
  const [vets, setVets] = useState(null); // null while loading
  const [form, setForm] = useState({ vet: "", subject: "", body: "" });
  const [attached, setAttached] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const documents = usePetDocuments(pet.id);

  useEffect(() => {
    apiFetch(`/pets/${pet.id}/access/`)
      .then((access) => {
        const choices = vetChoices(access);
        setVets(choices);
        if (choices.length === 1) setForm((f) => ({ ...f, vet: String(choices[0].id) }));
      })
      .catch((err) => {
        setVets([]);
        setErrors({ detail: err.message });
      });
  }, [pet.id]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const describedBy = (id, messages) => ({ "aria-invalid": Boolean(messages), "aria-describedby": messages ? id : undefined });

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const saved = await apiFetch(`/pets/${pet.id}/consultations/`, {
        method: "POST",
        body: JSON.stringify({ vet: Number(form.vet), subject: form.subject, body: form.body, documents: attached }),
      });
      onSaved(saved);
    } catch (err) {
      setErrors(err.fields && Object.keys(err.fields).length ? err.fields : { detail: err.message });
      setSaving(false);
    }
  }

  if (vets === null) return <p className="file-details-note" role="status">Loading…</p>;

  if (vets.length === 0) {
    return (
      <div className="ppp-consult-novet">
        {errors.detail && <div className="error-alert" role="alert">{errors.detail}</div>}
        <h4 className="med-form-title">Share {pet.name} with a vet first</h4>
        <p>
          Consultations go to a vet who can see {pet.name}’s file. Add your vet in Sharing using the email of their
          PetPulse account, then come back here to ask your question.
        </p>
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline" onClick={onGoToSharing}>Go to Sharing</button>
          <button type="button" className="btn-line" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <form className="med-form" onSubmit={handleSubmit} noValidate aria-busy={saving}>
      <h4 className="med-form-title">Ask a vet about {pet.name}</h4>
      {errors.detail && <div className="error-alert" role="alert">{errors.detail}</div>}
      <p className="visit-hint">Only you and the vet you choose can read this conversation.</p>

      <div className="row-2">
        <div>
          <label htmlFor="consult-vet">Vet</label>
          <select id="consult-vet" className="layer-3-input" value={form.vet} onChange={set("vet")} required
            {...describedBy("consult-vet-error", errors.vet)}>
            <option value="">Choose a vet…</option>
            {vets.map((v) => (
              <option key={v.id} value={v.id}>{v.label}</option>
            ))}
          </select>
          <FieldError id="consult-vet-error" messages={errors.vet} />
        </div>
        <div>
          <label htmlFor="consult-subject">Subject</label>
          <input id="consult-subject" className="layer-3-input" value={form.subject} onChange={set("subject")} maxLength={120}
            placeholder="Limping after a walk" required {...describedBy("consult-subject-error", errors.subject)} />
          <FieldError id="consult-subject-error" messages={errors.subject} />
        </div>
      </div>

      <div>
        <label htmlFor="consult-body">Your question</label>
        <textarea id="consult-body" className="layer-3-input sym-notes-input" rows={4} maxLength={4000} value={form.body}
          onChange={set("body")} placeholder="What you noticed, since when, and what you'd like to know."
          required {...describedBy("consult-body-error", errors.body)} />
        <FieldError id="consult-body-error" messages={errors.body} />
      </div>

      <DocumentPicker documents={documents} selected={attached} onChange={setAttached} max={MAX_DOCUMENTS} idPrefix="consult-doc" />
      <FieldError id="consult-docs-error" messages={errors.documents} />

      <div className="form-actions">
        <button type="submit" className="btn-3d btn-inline" disabled={saving}>
          {saving ? "Sending…" : "Send question"}
        </button>
        <button type="button" className="btn-line" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}

import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { ACCEPT, DOC_TYPES, checkFile, documentBody, fileSizeLabel } from "../lib/documents";
import { localToday } from "../lib/petAge";

function initialForm(doc) {
  if (!doc) return { name: "", doc_type: "LAB", document_date: localToday(), notes: "" };
  const { name, doc_type, document_date, notes } = doc;
  return { name, doc_type, document_date, notes };
}

/** A field's error under it, linked with aria-describedby (NFR03). */
function FieldError({ id, messages }) {
  if (!messages) return null;
  return <p className="field-error" id={id}>{[].concat(messages).join(" ")}</p>;
}

/**
 * PET-7 (US-7): upload a document, or edit its details. `doc` is null when uploading;
 * the file can only be chosen then (to change it, delete the document and upload again).
 */
export default function DocumentForm({ pet, doc, onSaved, onCancel }) {
  const [form, setForm] = useState(() => initialForm(doc));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const describedBy = (id, messages) => ({ "aria-invalid": Boolean(messages), "aria-describedby": messages ? id : undefined });

  function pickFile(e) {
    const picked = e.target.files[0] ?? null;
    setFile(picked);
    const problem = picked && checkFile(picked);
    setErrors({ ...errors, file: problem || undefined });
    if (picked && !form.name.trim()) setForm({ ...form, name: picked.name.replace(/\.[^.]+$/, "") });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!doc) {
      const problem = checkFile(file);
      if (problem) return setErrors({ file: problem });
    }
    setErrors({});
    setSaving(true);
    try {
      const saved = doc
        ? await apiFetch(`/pets/${pet.id}/documents/${doc.id}/`, { method: "PATCH", body: JSON.stringify(form) })
        : await apiFetch(`/pets/${pet.id}/documents/`, { method: "POST", body: documentBody(form, file) });
      onSaved(saved);
    } catch (err) {
      setErrors(err.fields && Object.keys(err.fields).length ? err.fields : { detail: err.message });
      setSaving(false);
    }
  }

  return (
    <form className="med-form" onSubmit={handleSubmit} noValidate aria-busy={saving}>
      <h4 className="med-form-title">{doc ? "Edit document details" : "Upload a document"}</h4>
      {errors.detail && <div className="error-alert" role="alert">{errors.detail}</div>}

      {!doc && (
        <div>
          <label htmlFor="doc-file">File (PDF or photo, up to 10 MB)</label>
          <input id="doc-file" type="file" className="layer-3-input" accept={ACCEPT} onChange={pickFile} required
            {...describedBy("doc-file-error", errors.file)} />
          {file && !errors.file && (
            <p className="ppp-doc-picked">{file.name} · {fileSizeLabel(file.size)}</p>
          )}
          <FieldError id="doc-file-error" messages={errors.file} />
        </div>
      )}

      <div className="row-2">
        <div>
          <label htmlFor="doc-name">Name</label>
          <input id="doc-name" className="layer-3-input" value={form.name} onChange={set("name")} maxLength={120}
            placeholder="Blood test – kidney panel" required {...describedBy("doc-name-error", errors.name)} />
          <FieldError id="doc-name-error" messages={errors.name} />
        </div>
        <div>
          <label htmlFor="doc-type">Type</label>
          <select id="doc-type" className="layer-3-input" value={form.doc_type} onChange={set("doc_type")}
            {...describedBy("doc-type-error", errors.doc_type)}>
            {DOC_TYPES.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <FieldError id="doc-type-error" messages={errors.doc_type} />
        </div>
      </div>

      <div>
        <label htmlFor="doc-date">Date on the document</label>
        <input id="doc-date" type="date" className="layer-3-input" value={form.document_date} onChange={set("document_date")}
          min={pet.birth_date} max={localToday()} required {...describedBy("doc-date-error", errors.document_date)} />
        <p className="visit-hint">The medical file shows the document on this date.</p>
        <FieldError id="doc-date-error" messages={errors.document_date} />
      </div>

      <div>
        <label htmlFor="doc-notes">Notes (optional)</label>
        <textarea id="doc-notes" className="layer-3-input sym-notes-input" value={form.notes} onChange={set("notes")}
          maxLength={1000} rows={2} {...describedBy("doc-notes-error", errors.notes)} />
        <FieldError id="doc-notes-error" messages={errors.notes} />
      </div>

      {doc && <p className="visit-hint">To change the file, delete this document and upload it again.</p>}

      <div className="form-actions">
        <button type="submit" className="btn-3d btn-inline" disabled={saving}>
          {saving ? (doc ? "Saving…" : "Uploading…") : doc ? "Save changes" : "Upload document"}
        </button>
        <button type="button" className="btn-line" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

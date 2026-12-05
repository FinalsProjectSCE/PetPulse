import React, { useState } from "react";
import { apiFetch, errorText } from "../lib/api";
import { localToday } from "../lib/petAge";

/** Add or edit one weight measurement. `entry` is null when adding. */
export default function WeightForm({ pet, entry, onSaved, onCancel }) {
  const [form, setForm] = useState(() => ({
    measured_on: entry?.measured_on ?? localToday(),
    weight_kg: entry ? String(Number(entry.weight_kg)) : "",
    notes: entry?.notes ?? "",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = entry ? `/pets/${pet.id}/weights/${entry.id}/` : `/pets/${pet.id}/weights/`;
      await apiFetch(url, { method: entry ? "PATCH" : "POST", body: JSON.stringify(form) });
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  }

  return (
    <form className="med-form" onSubmit={handleSubmit}>
      <h4 className="med-form-title">{entry ? "Edit measurement" : "Add a measurement"}</h4>
      {error && <div className="error-alert" role="alert">{error}</div>}

      <div className="row-2">
        <div>
          <label htmlFor="weight-date">Date</label>
          <input id="weight-date" type="date" className="layer-3-input" value={form.measured_on} onChange={set("measured_on")}
            min={pet.birth_date} max={localToday()} required />
        </div>
        <div>
          <label htmlFor="weight-kg">Weight (kg)</label>
          <input id="weight-kg" type="number" inputMode="decimal" step="0.01" min="0.01" max="200" className="layer-3-input"
            value={form.weight_kg} onChange={set("weight_kg")} required />
        </div>
      </div>

      <label htmlFor="weight-notes">Note (optional)</label>
      <input id="weight-notes" className="layer-3-input" value={form.notes} onChange={set("notes")} maxLength={300}
        placeholder="Home scale, at the vet, after a meal…" />

      <div className="form-actions">
        <button type="submit" className="btn-3d btn-inline" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" className="btn-line" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

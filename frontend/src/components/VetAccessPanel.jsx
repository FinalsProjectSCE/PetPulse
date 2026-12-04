import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import { LEVELS, levelLabel, vetLabel } from "../vetAccess";
import RecordSection from "./RecordSection";
import VetAccessForm from "./VetAccessForm";

/**
 * PET-16 (US-16): the owner's Vet access section on a pet's page.
 * Lists the vets who can open this pet's records, changes their level, removes them, and gives a new vet access.
 */
export default function VetAccessPanel({ pet }) {
  const [rows, setRows] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [toRemove, setToRemove] = useState(null);
  const [removeError, setRemoveError] = useState("");
  const [saving, setSaving] = useState(null); // id of the row whose level or removal is being saved
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const base = `/pets/${pet.id}/access/`;

  function load() {
    return apiFetch(base)
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [pet.id]);

  async function changeLevel(row, level) {
    setNotice("");
    setError("");
    setSaving(row.id);
    try {
      await apiFetch(`${base}${row.id}/`, { method: "PATCH", body: JSON.stringify({ level }) });
      setNotice(`${row.vet_name} now has “${levelLabel(level)}” access.`);
    } catch (err) {
      setError(err.message);
    }
    await load();
    setSaving(null);
  }

  function askToRemove(row) {
    setToRemove(row);
    setRemoveError("");
    dialogRef.current.showModal();
    cancelRef.current.focus(); // safe default: Enter must not remove
  }

  async function handleRemove() {
    setSaving(toRemove.id);
    try {
      await apiFetch(`${base}${toRemove.id}/`, { method: "DELETE" });
      dialogRef.current.close();
      setNotice(`${toRemove.vet_name} can no longer open ${pet.name}’s records.`);
      await load();
    } catch (err) {
      setRemoveError(err.message);
    }
    setSaving(null);
  }

  return (
    <RecordSection
      id="vet-access"
      title="Vet access"
      action={
        !adding && (
          <button type="button" className="btn-line btn-small" onClick={() => { setAdding(true); setNotice(""); }}>
            Give a vet access
          </button>
        )
      }
    >
      {error && <div className="error-alert" role="alert">{error}</div>}
      <div role="status">{notice && <div className="success-alert-3d">{notice}</div>}</div>

      {adding && (
        <VetAccessForm
          pet={pet}
          onCancel={() => setAdding(false)}
          onGranted={async (row) => {
            setAdding(false);
            setNotice(`${row.vet_name} can now open ${pet.name}’s records (${levelLabel(row.level).toLowerCase()}).`);
            await load();
          }}
        />
      )}

      {rows && rows.length === 0 && !adding && (
        <p className="med-empty">Only you can see {pet.name}’s records. Give a vet access to share them.</p>
      )}

      {rows && rows.length > 0 && (
        <ul className="med-list">
          {rows.map((row) => (
            <li key={row.id} className="med-card">
              <div className="med-card-main">
                <strong>{vetLabel(row)}</strong>
                <small>{row.vet_email}</small>
              </div>
              <div className="med-card-actions">
                <label className="visually-hidden" htmlFor={`access-level-${row.id}`}>
                  Access for {row.vet_name}
                </label>
                <select id={`access-level-${row.id}`} className="layer-3-input access-select" value={row.level}
                  onChange={(e) => changeLevel(row, e.target.value)} disabled={saving === row.id}>
                  {LEVELS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToRemove(row)}
                  aria-label={`Remove ${row.vet_name}’s access`}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="access-remove-title">
        <h3 id="access-remove-title">Remove {toRemove?.vet_name}’s access to {pet.name}?</h3>
        <p>They won’t be able to open {pet.name}’s records any more. You can give access again later.</p>
        {removeError && <div className="error-alert" role="alert">{removeError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleRemove}
            disabled={saving === toRemove?.id}>
            {saving === toRemove?.id ? "Removing…" : "Remove access"}
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}

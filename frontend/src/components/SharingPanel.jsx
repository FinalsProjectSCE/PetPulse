import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import { LEVELS, levelLabel, personLabel, roleLabel } from "../sharing";
import RecordSection from "./RecordSection";
import ShareForm from "./ShareForm";

/**
 * PET-16 / PET-21: the owner's Sharing section on a pet's page.
 * Lists everyone who can open this pet's records (vets, family, caregivers), changes their level,
 * removes them, and shares with someone new.
 */
export default function SharingPanel({ pet }) {
  const [rows, setRows] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [toRemove, setToRemove] = useState(null);
  const [removeError, setRemoveError] = useState("");
  const [saving, setSaving] = useState(null); // id of the row whose level or removal is being saved
  const [picked, setPicked] = useState({}); // row id → level chosen in its list but not saved yet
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
      setNotice(`${row.person_name} now has “${levelLabel(level)}” access.`);
    } catch (err) {
      setError(err.message);
    }
    await load();
    setPicked(({ [row.id]: _, ...rest }) => rest);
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
      setNotice(`${toRemove.person_name} can no longer open ${pet.name}’s records.`);
      await load();
    } catch (err) {
      setRemoveError(err.message);
    }
    setSaving(null);
  }

  return (
    <RecordSection
      id="sharing"
      title="Sharing"
      action={
        !adding && (
          <button type="button" className="btn-line btn-small" onClick={() => { setAdding(true); setNotice(""); }}>
            Share {pet.name}
          </button>
        )
      }
    >
      {error && <div className="error-alert" role="alert">{error}</div>}
      <div role="status">{notice && <div className="success-alert-3d">{notice}</div>}</div>

      {adding && (
        <ShareForm
          pet={pet}
          onCancel={() => setAdding(false)}
          onShared={async (row) => {
            setAdding(false);
            setNotice(`${row.person_name} can now open ${pet.name}’s records (${levelLabel(row.level).toLowerCase()}).`);
            await load();
          }}
        />
      )}

      {rows && rows.length === 0 && !adding && (
        <p className="med-empty">Only you can see {pet.name}’s records. Share them with your vet or family.</p>
      )}

      {rows && rows.length > 0 && (
        <ul className="med-list">
          {rows.map((row) => (
            <li key={row.id} className="med-card">
              <div className="med-card-main">
                <strong>{personLabel(row)}</strong>
                <small>
                  <span className="sym-badge access-badge">{roleLabel(row.role)}</span> {row.person_email}
                </small>
              </div>
              <div className="med-card-actions">
                <label className="visually-hidden" htmlFor={`access-level-${row.id}`}>
                  Access for {row.person_name}
                </label>
                {/* Choosing a level doesn't save it: arrowing through the list would save every step on the way. */}
                <select id={`access-level-${row.id}`} className="layer-3-input access-select"
                  value={picked[row.id] ?? row.level} onChange={(e) => setPicked({ ...picked, [row.id]: e.target.value })}>
                  {LEVELS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                {picked[row.id] && picked[row.id] !== row.level && (
                  <button type="button" className="btn-3d btn-inline btn-small" onClick={() => changeLevel(row, picked[row.id])}
                    disabled={saving === row.id} aria-label={`Save ${row.person_name}’s access`}>
                    {saving === row.id ? "Saving…" : "Save"}
                  </button>
                )}
                <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToRemove(row)}
                  aria-label={`Remove ${row.person_name}’s access`}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="access-remove-title">
        <h3 id="access-remove-title">Remove {toRemove?.person_name}’s access to {pet.name}?</h3>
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

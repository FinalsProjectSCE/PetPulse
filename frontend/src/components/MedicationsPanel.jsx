import React, { useEffect, useRef, useState } from "react";
import { apiFetch, errorText } from "../lib/api";
import { showDate } from "../lib/petAge";
import { notifyRecordsChanged, onRecordsChanged } from "../lib/recordsChanged";
import { announceDueChanged } from "../lib/reminders";
import { canChange, canEdit, canRecordCare } from "../lib/sharing";
import MedicationForm from "./MedicationForm";
import RecordSection from "./RecordSection";
import { EmptyState } from "../ui/PetRecordCards";
import { IconCapsule, IconCheck, IconClock } from "../ui/Icons";

function schedule(med) {
  return med.frequency === "DAILY" ? `daily at ${med.dose_times.join(", ")}` : "as needed";
}

const clock = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function period(med) {
  return med.end_date ? `${showDate(med.start_date)} – ${showDate(med.end_date)}` : `From ${showDate(med.start_date)}, ongoing`;
}

/** PET-4 (US-4): the Medications section of a pet's page. */
export default function MedicationsPanel({ pet }) {
  const [meds, setMeds] = useState(null); // null while loading
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | a medication
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [doseError, setDoseError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const listUrl = `/pets/${pet.id}/medications/`;

  function load() {
    return apiFetch(listUrl)
      .then((data) => {
        setMeds(data);
        setLoadError("");
      })
      .catch((err) => setLoadError(err.message));
  }

  useEffect(() => {
    load();
    return onRecordsChanged(pet.id, load); // PET-11: a vet visit prescribed medicines
  }, [pet.id]);

  // AC4: tick today's dose, or undo your own tick; then show the server's state.
  async function doseAction(path, options) {
    setDoseError("");
    setBusy(true);
    try {
      await apiFetch(`${listUrl}${path}`, options);
      announceDueChanged(); // PET-5: a given dose leaves the bell at once
    } catch (err) {
      setDoseError(errorText(err));
    }
    await load();
    setBusy(false);
  }

  const markGiven = (med, time) =>
    doseAction(`${med.id}/doses/`, { method: "POST", body: JSON.stringify(time ? { scheduled_time: time } : {}) });
  const undo = (med, dose) => doseAction(`${med.id}/doses/${dose.id}/`, { method: "DELETE" });

  function givenLine(med, dose) {
    return (
      <span className="dose-given">
        Given {clock(dose.given_at)} by {dose.given_by}
        {dose.mine && canRecordCare(pet) && (
          <button type="button" className="link-btn" onClick={() => undo(med, dose)} disabled={busy}
            aria-label={`Undo ${med.name} dose given at ${clock(dose.given_at)}`}>
            Undo
          </button>
        )}
      </span>
    );
  }

  const daily = (meds || []).filter((m) => m.frequency === "DAILY" && m.today.length);
  const asNeeded = (meds || []).filter((m) => m.frequency === "AS_NEEDED" && (m.is_active || m.today.length));

  function askToDelete(med) {
    setToDelete(med);
    setDeleteError("");
    dialogRef.current.showModal();
    cancelRef.current.focus(); // safe default: Enter must not delete
  }

  async function handleDelete() {
    try {
      await apiFetch(`${listUrl}${toDelete.id}/`, { method: "DELETE" });
      dialogRef.current.close();
      await load();
      notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  return (
    <RecordSection
      id="meds"
      title="Medications"
      action={
        !editing && canEdit(pet) && (
          <button type="button" className="btn-line btn-small" onClick={() => setEditing("new")}>
            Add medication
          </button>
        )
      }
    >

      {loadError && <div className="error-alert" role="alert">{loadError}</div>}

      {!editing && (daily.length > 0 || asNeeded.length > 0) && (
        <div className="ppp-dose-board">
          <div className="ppp-dose-board-head">
            <span className="ppp-dose-board-icon" aria-hidden="true">
              <IconClock />
            </span>
            <div>
              <h4 className="ppp-dose-board-title">Today’s dose organizer</h4>
              <p className="ppp-dose-board-sub">Tap a slot as soon as {pet.name} takes it.</p>
            </div>
          </div>
          {doseError && <div className="error-alert" role="alert">{doseError}</div>}
          <ul className="ppp-dose-grid">
            {daily.flatMap((med) =>
              med.today.map(({ time, dose }) => (
                <li key={`${med.id}-${time}`} className={dose ? "ppp-dose-tile is-done" : "ppp-dose-tile"}>
                  <div className="ppp-dose-tile-top">
                    <span className="ppp-dose-time-pill">{time}</span>
                    {dose && (
                      <span className="ppp-dose-check" aria-hidden="true">
                        <IconCheck />
                      </span>
                    )}
                  </div>
                  <div className="ppp-dose-tile-body">
                    <strong>{med.name}</strong>
                    <span className="ppp-dose-dosage">{med.dosage}</span>
                  </div>
                  <div className="ppp-dose-tile-foot">
                    {dose ? givenLine(med, dose) : canRecordCare(pet) && (
                      <button type="button" className="btn-line btn-small" onClick={() => markGiven(med, time)} disabled={busy}
                        aria-label={`Mark ${med.name} ${time} as given`}>
                        Mark as given
                      </button>
                    )}
                  </div>
                </li>
              ))
            )}
            {asNeeded.map((med) => (
              <li key={med.id} className="ppp-dose-tile is-prn">
                <div className="ppp-dose-tile-top">
                  <span className="ppp-dose-time-pill">As needed</span>
                </div>
                <div className="ppp-dose-tile-body">
                  <strong>{med.name}</strong>
                  <span className="ppp-dose-dosage">{med.dosage}</span>
                  {med.today.map(({ dose }) => <span key={dose.id} className="dose-log">{givenLine(med, dose)}</span>)}
                </div>
                {med.is_active && canRecordCare(pet) && (
                  <div className="ppp-dose-tile-foot">
                    <button type="button" className="btn-line btn-small" onClick={() => markGiven(med, null)} disabled={busy}
                      aria-label={`Log a dose of ${med.name}`}>
                      Log a dose
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {editing ? (
        <MedicationForm
          petId={pet.id}
          med={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            await load();
            notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
            setEditing(null);
          }}
        />
      ) : meds?.length === 0 ? (
        <EmptyState
          icon={IconCapsule}
          title="No medications on file"
          body={`Add ${pet.name}’s prescriptions or supplements to track daily doses and schedules.`}
          action={
            canEdit(pet) && (
              <button type="button" className="btn-3d btn-inline" onClick={() => setEditing("new")}>
                Add medication
              </button>
            )
          }
        />
      ) : (
        <div className="ppp-rx-section">
          <h4 className="care-subtitle">Prescriptions &amp; courses</h4>
          <ul className="ppp-rx-grid">
            {meds?.map((med) => (
              <li key={med.id} className={med.is_active ? "ppp-rx-card is-active" : "ppp-rx-card is-ended"}>
                <div className="ppp-rx-top">
                  <span className={`ppp-rx-status ${med.is_active ? "is-active" : "is-ended"}`}>
                    <span className="ppp-rx-dot" aria-hidden="true" />
                    {med.is_active ? "Active" : "Not active today"}
                  </span>
                  <span className="ppp-rx-freq">{med.frequency === "DAILY" ? "Daily" : "As needed"}</span>
                </div>

                <div className="ppp-rx-main">
                  <strong className="ppp-rx-name">{med.name}</strong>
                  <span className="ppp-rx-dosage">{med.dosage}</span>
                </div>

                <div className="ppp-rx-times">
                  {med.frequency === "DAILY" ? (
                    med.dose_times.map((t) => (
                      <span key={t} className="ppp-rx-time-chip">
                        <IconClock />
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="ppp-rx-time-chip">{schedule(med)}</span>
                  )}
                </div>

                <div className="ppp-rx-meta">
                  <span>{period(med)}</span>
                  {med.visit_date && <span className="ppp-rx-visit-tag">From visit {showDate(med.visit_date)}</span>}
                </div>
                {med.notes && <p className="ppp-card-note">{med.notes}</p>}

                {canChange(pet, med) && (
                  <div className="ppp-card-foot">
                    <button type="button" className="btn-line btn-small" onClick={() => setEditing(med)} aria-label={`Edit ${med.name}`}>
                      Edit
                    </button>
                    <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToDelete(med)} aria-label={`Delete ${med.name}`}>
                      Delete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="med-delete-title">
        <h3 id="med-delete-title">Delete {toDelete?.name}?</h3>
        <p>This also deletes every dose recorded for it. To stop a course but keep its record, set an end date instead.</p>
        {deleteError && <div className="error-alert" role="alert">{deleteError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete}>
            Delete medication
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}

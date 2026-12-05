import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { medLine } from "../lib/glance";
import { showDate } from "../lib/petAge";
import { notifyRecordsChanged, onRecordsChanged } from "../lib/recordsChanged";
import { announceDueChanged } from "../lib/reminders";
import { canChange, canEdit } from "../lib/sharing";
import { visitDetails } from "../lib/visits";
import RecordSection from "./RecordSection";
import VisitForm from "./VisitForm";
import { DateLeaf, EmptyState } from "../ui/PetRecordCards";
import { IconCapsule, IconStethoscope } from "../ui/Icons";

/**
 * PET-11 (US-11): the Vet visits section of a pet's page — visit summaries with their prescriptions, newest first.
 * People with edit access add visits; the owner edits or deletes any, others only their own.
 */
export default function VisitsPanel({ pet }) {
  const [visits, setVisits] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | {} (new) | { visit }
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const listUrl = `/pets/${pet.id}/visits/`;

  function load() {
    return apiFetch(listUrl)
      .then((data) => {
        setVisits(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
    return onRecordsChanged(pet.id, load); // a prescribed medicine was edited or deleted in Medications
  }, [pet.id]);

  function askToDelete(visit) {
    setToDelete(visit);
    setDeleteError("");
    dialogRef.current.showModal();
    cancelRef.current.focus(); // safe default: Enter must not delete
  }

  async function handleDelete() {
    try {
      await apiFetch(`${listUrl}${toDelete.id}/`, { method: "DELETE" });
      dialogRef.current.close();
      notifyRecordsChanged(pet.id); // reloads this list, the medical file and At a glance
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  return (
    <RecordSection
      id="visits"
      title="Vet visits"
      action={
        !editing && canEdit(pet) && (
          <button type="button" className="btn-line btn-small" onClick={() => setEditing({})}>
            Add visit
          </button>
        )
      }
    >
      {error && <div className="error-alert" role="alert">{error}</div>}

      {editing ? (
        <VisitForm
          pet={pet}
          visit={editing.visit ?? null}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            notifyRecordsChanged(pet.id); // reloads this list, Medications, the medical file and At a glance
            announceDueChanged(); // prescribed medicines can have doses due today (bell, Today strip)
          }}
        />
      ) : visits && visits.length === 0 ? (
        <EmptyState
          icon={IconStethoscope}
          title="No vet visits logged yet"
          body={`After a clinic checkup, record what the vet found and prescribed so ${pet.name}’s chart stays complete.`}
          action={
            canEdit(pet) && (
              <button type="button" className="btn-3d btn-inline" onClick={() => setEditing({})}>
                Add first visit
              </button>
            )
          }
        />
      ) : (
        <ul className="ppp-visit-grid">
          {(visits ?? []).map((visit) => {
            const fields = visitDetails(visit);
            return (
              <li key={visit.id} className="ppp-visit-card">
                <div className="ppp-visit-head">
                  <DateLeaf iso={visit.visit_date} showYear tone="teal" />
                  <div className="ppp-visit-title-wrap">
                    <div className="ppp-visit-meta">
                      <time dateTime={visit.visit_date}>{showDate(visit.visit_date)}</time>
                      <span className="ppp-visit-author">by {visit.author}</span>
                    </div>
                    <strong className="ppp-visit-reason">{visit.reason}</strong>
                  </div>
                  {canChange(pet, visit) && (
                    <div className="ppp-card-actions">
                      <button type="button" className="btn-line btn-small" onClick={() => setEditing({ visit })}
                        aria-label={`Edit the visit on ${showDate(visit.visit_date)}`}>
                        Edit
                      </button>
                      <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToDelete(visit)}
                        aria-label={`Delete the visit on ${showDate(visit.visit_date)}`}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {fields.length > 0 && (
                  <dl className="ppp-visit-fields">
                    {fields.map(([label, text]) => (
                      <div key={label} className="ppp-visit-field">
                        <dt>{label}</dt>
                        <dd>{text}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {visit.prescriptions.length > 0 && (
                  <div className="ppp-visit-rx">
                    <span className="ppp-visit-rx-label">
                      <IconCapsule />
                      Prescribed
                    </span>
                    <ul className="ppp-visit-rx-pills">
                      {visit.prescriptions.map((med) => (
                        <li key={med.id}>{medLine(med)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="visit-delete-title">
        <h3 id="visit-delete-title">Delete this visit?</h3>
        <p>
          The visit on {toDelete && showDate(toDelete.visit_date)} will be removed for good.
          {toDelete?.prescriptions.length > 0 && " Its prescribed medicines stay in Medications."}
        </p>
        {deleteError && <div className="error-alert" role="alert">{deleteError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete}>
            Delete visit
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}

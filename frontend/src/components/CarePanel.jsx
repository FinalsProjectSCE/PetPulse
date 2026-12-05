import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { CATEGORY } from "../lib/careNames";
import { showDate } from "../lib/petAge";
import { notifyRecordsChanged } from "../lib/recordsChanged";
import { canEdit } from "../lib/sharing";
import CareForm from "./CareForm";
import RecordSection from "./RecordSection";
import { EmptyState } from "../ui/PetRecordCards";
import { IconShield } from "../ui/Icons";

const DUE = {
  OVERDUE: ["Overdue", "care-overdue"],
  DUE_SOON: ["Due soon", "care-soon"],
  UP_TO_DATE: ["Up to date", "care-ok"],
};

const FILTERS = [["", "All"], ...Object.entries(CATEGORY)];

/** PET-3 (US-3): the Vaccinations & treatments section of a pet's page — coming up, history, add / edit / delete. */
export default function CarePanel({ pet }) {
  const [records, setRecords] = useState(null); // null while loading
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | {} (new) | { record } | { nextDoseOf }
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const listUrl = `/pets/${pet.id}/care/`;

  // One request for both lists: "coming up" needs every category, the history filters on screen.
  function load() {
    return apiFetch(listUrl)
      .then((data) => {
        setRecords(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [pet.id]);

  function askToDelete(record) {
    setToDelete(record);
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

  // AC6: the current dose of each care that has a next date, soonest first.
  const comingUp = (records ?? []).filter((r) => r.due_status).sort((a, b) => a.next_due.localeCompare(b.next_due));
  const history = (records ?? []).filter((r) => !filter || r.category === filter);

  return (
    <RecordSection
      id="care"
      title="Vaccinations & treatments"
      action={
        !editing && canEdit(pet) && (
          <button type="button" className="btn-line btn-small" onClick={() => setEditing({})}>
            Add
          </button>
        )
      }
    >

      {error && <div className="error-alert" role="alert">{error}</div>}

      {editing ? (
        <CareForm
          pet={pet}
          record={editing.record ?? null}
          nextDoseOf={editing.nextDoseOf ?? null}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            await load();
            notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
            setEditing(null);
          }}
        />
      ) : (
        <>
          {comingUp.length > 0 && (
            <div className="ppp-care-block">
              <h4 className="care-subtitle">Coming up</h4>
              <ul className="ppp-stamp-grid">
                {comingUp.map((record) => {
                  const [label, tone] = DUE[record.due_status];
                  return (
                    <li key={record.id} className={`ppp-stamp-card ${tone}`}>
                      <div className="ppp-stamp-top">
                        <span className={`sym-badge ${tone}`}>{label}</span>
                        <span className="ppp-stamp-cat">{CATEGORY[record.category]}</span>
                      </div>
                      <strong className="ppp-stamp-name">{record.name}</strong>
                      <div className="ppp-stamp-dates">
                        <span className="ppp-stamp-due">Due {showDate(record.next_due)}</span>
                        <small>Last given {showDate(record.given_on)}</small>
                      </div>
                      {canEdit(pet) && (
                        <div className="ppp-stamp-foot">
                          <button type="button" className="btn-line btn-small" onClick={() => setEditing({ nextDoseOf: record })}
                            aria-label={`Record next dose of ${record.name}`}>
                            Record next dose
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="ppp-care-block">
            <h4 className="care-subtitle">Passport stamp history</h4>
            <div className="sym-filter" role="group" aria-label="Show vaccinations and treatments">
              {FILTERS.map(([value, label]) => (
                <button key={label} type="button" className="btn-line btn-small" aria-pressed={filter === value}
                  onClick={() => setFilter(value)}>
                  {label}
                </button>
              ))}
            </div>

            {records && history.length === 0 ? (
              <EmptyState
                icon={IconShield}
                title={filter ? `No ${CATEGORY[filter].toLowerCase()} records` : "No passport stamps yet"}
                body={
                  filter
                    ? `No ${CATEGORY[filter].toLowerCase()} records.`
                    : `Add ${pet.name}’s vaccinations and flea, tick or worm treatments to track when the next dose is due.`
                }
                action={
                  !filter && canEdit(pet) && (
                    <button type="button" className="btn-3d btn-inline" onClick={() => setEditing({})}>
                      Add record
                    </button>
                  )
                }
              />
            ) : (
              <ul className="ppp-care-grid">
                {history.map((record) => (
                  <li key={record.id} className="ppp-care-card">
                    <div className="ppp-care-card-top">
                      <span className="sym-badge file-vaccine">{CATEGORY[record.category]}</span>
                      <time className="file-date" dateTime={record.given_on}>{showDate(record.given_on)}</time>
                    </div>
                    <strong className="ppp-care-card-name">{record.name}</strong>
                    <div className="ppp-care-meta">
                      {record.given_by && <span>Given by {record.given_by}</span>}
                      {record.next_due && <span className="ppp-care-next">Next due {showDate(record.next_due)}</span>}
                    </div>
                    {record.notes && <p className="ppp-card-note">{record.notes}</p>}
                    {canEdit(pet) && record.mine && (
                      <div className="ppp-card-foot">
                        <button type="button" className="btn-line btn-small" onClick={() => setEditing({ record })}
                          aria-label={`Edit ${record.name} on ${showDate(record.given_on)}`}>
                          Edit
                        </button>
                        <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToDelete(record)}
                          aria-label={`Delete ${record.name} on ${showDate(record.given_on)}`}>
                          Delete
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="care-delete-title">
        <h3 id="care-delete-title">Delete this record?</h3>
        <p>
          {toDelete?.name} on {toDelete && showDate(toDelete.given_on)} will be removed for good.
        </p>
        {deleteError && <div className="error-alert" role="alert">{deleteError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete}>
            Delete record
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}

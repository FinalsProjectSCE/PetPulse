import React, { useEffect, useRef, useState } from "react";
import { apiFetch, errorText } from "../lib/api";
import { showDateTime } from "../lib/petAge";
import { notifyRecordsChanged } from "../lib/recordsChanged";
import { canEdit } from "../lib/sharing";
import AttachmentView from "./AttachmentView";
import RecordSection from "./RecordSection";
import SymptomForm, { SEVERITY } from "./SymptomForm";
import { EmptyState } from "../ui/PetRecordCards";
import { IconActivity } from "../ui/Icons";

const FILTERS = [
  ["", "All"],
  ["ONGOING", "Ongoing"],
  ["RESOLVED", "Resolved"],
];

/** PET-6 (US-6): the Symptoms section of a pet's page — history, filter, add / edit / delete. */
export default function SymptomsPanel({ pet }) {
  const [records, setRecords] = useState(null); // null while loading
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | a record
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const listUrl = `/pets/${pet.id}/symptoms/`;

  // AC4: the history, newest first; the server applies the filter.
  function load() {
    return apiFetch(filter ? `${listUrl}?status=${filter}` : listUrl)
      .then((data) => {
        setRecords(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [pet.id, filter]);

  async function toggleStatus(record) {
    setBusy(true);
    setError("");
    try {
      const status = record.status === "ONGOING" ? "RESOLVED" : "ONGOING";
      await apiFetch(`${listUrl}${record.id}/`, { method: "PATCH", body: JSON.stringify({ status }) });
    } catch (err) {
      setError(errorText(err));
    }
    await load();
    notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
    setBusy(false);
  }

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

  const emptyText = filter
    ? `No ${filter === "ONGOING" ? "ongoing" : "resolved"} symptoms.`
    : `No symptoms recorded yet. Note anything unusual so you can show ${pet.name}’s vet how it developed.`;

  return (
    <RecordSection
      id="symptoms"
      title="Symptoms"
      action={
        !editing && canEdit(pet) && (
          <button type="button" className="btn-line btn-small" onClick={() => setEditing("new")}>
            Add symptom
          </button>
        )
      }
    >

      {error && <div className="error-alert" role="alert">{error}</div>}

      {editing ? (
        <SymptomForm
          petId={pet.id}
          record={editing === "new" ? null : editing}
          onCancel={async () => {
            await load(); // a cancelled form may already have saved the record (e.g. a file upload failed)
            notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
            setEditing(null);
          }}
          onSaved={async () => {
            await load();
            notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
            setEditing(null);
          }}
        />
      ) : (
        <>
          <div className="sym-filter" role="group" aria-label="Show symptoms">
            {FILTERS.map(([value, label]) => (
              <button
                key={label}
                type="button"
                className="btn-line btn-small"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {records?.length === 0 ? (
            <EmptyState
              icon={IconActivity}
              title={filter ? `No ${filter === "ONGOING" ? "ongoing" : "resolved"} symptoms` : "No symptoms recorded"}
              body={emptyText}
              action={
                !filter && canEdit(pet) && (
                  <button type="button" className="btn-3d btn-inline" onClick={() => setEditing("new")}>
                    Add symptom
                  </button>
                )
              }
            />
          ) : (
            <ul className="ppp-sym-grid">
              {records?.map((record) => {
                const sevClass = `sev-${record.severity.toLowerCase()}`;
                const resolvedClass = record.status === "RESOLVED" ? " is-resolved" : "";
                return (
                  <li key={record.id} className={`ppp-sym-card ${sevClass}${resolvedClass}`}>
                    <div className="ppp-sym-top">
                      <span className="sym-tags">
                        <span className={`sym-badge sym-${record.severity.toLowerCase()}`}>{SEVERITY[record.severity]}</span>
                        <span className={`ppp-sym-state ${record.status === "RESOLVED" ? "is-resolved" : "is-ongoing"}`}>
                          {record.status === "RESOLVED" ? "Resolved" : "Ongoing"}
                        </span>
                      </span>
                      <time className="file-date" dateTime={record.occurred_at}>{showDateTime(record.occurred_at)}</time>
                    </div>

                    <strong className="ppp-sym-desc">{record.description}</strong>
                    <span className="ppp-sym-by">Noted by {record.created_by}</span>

                    {record.notes && <p className="ppp-card-note">{record.notes}</p>}

                    {record.attachments.length > 0 && (
                      <ul className="sym-files">
                        {record.attachments.map((attachment, i) => (
                          <li key={attachment.id}>
                            <AttachmentView url={`${listUrl}${record.id}/attachments/${attachment.id}/`} attachment={attachment}
                              label={`${attachment.kind === "VIDEO" ? "Video" : "Photo"} ${i + 1} of ${record.description}`} />
                          </li>
                        ))}
                      </ul>
                    )}

                    {canEdit(pet) && record.mine && (
                      <div className="ppp-card-foot">
                        <button type="button" className="btn-line btn-small" onClick={() => toggleStatus(record)} disabled={busy}
                          aria-label={`${record.status === "ONGOING" ? "Mark resolved" : "Reopen"}: ${record.description}`}>
                          {record.status === "ONGOING" ? "Mark resolved" : "Reopen"}
                        </button>
                        <button type="button" className="btn-line btn-small" onClick={() => setEditing(record)}
                          aria-label={`Edit ${record.description}`}>
                          Edit
                        </button>
                        <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToDelete(record)}
                          aria-label={`Delete ${record.description}`}>
                          Delete
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="sym-delete-title">
        <h3 id="sym-delete-title">Delete this record?</h3>
        <p>“{toDelete?.description}” and its photos and videos will be removed for good.</p>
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

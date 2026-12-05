import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { DOC_TYPES, docTypeLabel, filterByType, thumbnailUrl } from "../lib/documents";
import { notifyRecordsChanged, onRecordsChanged } from "../lib/recordsChanged";
import { canChange, canEdit } from "../lib/sharing";
import useDocumentFile, { useFileUrl } from "../hooks/useDocumentFile";
import DocumentForm from "./DocumentForm";
import RecordSection from "./RecordSection";
import { DocumentCard, DocumentThumb } from "../ui/DocumentCards";
import { EmptyState } from "../ui/PetRecordCards";
import { IconDocument } from "../ui/Icons";

const FILTERS = [{ value: "ALL", label: "All" }, ...DOC_TYPES];

/** A photo's thumbnail is fetched with the token once the section has been opened; a PDF needs no request. */
function Thumb({ petId, doc, opened }) {
  const { src, failed } = useFileUrl(thumbnailUrl(petId, doc, opened));
  return <DocumentThumb kind={doc.kind} src={src} failed={failed} label={doc.name} />;
}

/**
 * PET-7 (US-7): the Documents section of a pet's page — lab results, imaging, reports and certificates.
 * Everyone with access views and downloads; the owner and edit-level people upload;
 * the owner changes any document, others only what they uploaded.
 */
export default function DocumentsPanel({ pet }) {
  const [docs, setDocs] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [editing, setEditing] = useState(null); // null | {} (new) | { doc }
  const [opened, setOpened] = useState(false); // thumbnails wait until the Documents tab is opened
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const file = useDocumentFile(pet.id);
  const listUrl = `/pets/${pet.id}/documents/`;

  function load() {
    return apiFetch(listUrl)
      .then((data) => {
        setDocs(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
    return onRecordsChanged(pet.id, load);
  }, [pet.id]);

  function askToDelete(doc) {
    setToDelete(doc);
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

  const shown = filterByType(docs ?? [], filter);
  const addButton = (label, className) =>
    canEdit(pet) && (
      <button type="button" className={className} onClick={() => setEditing({})}>
        {label}
      </button>
    );

  return (
    <RecordSection id="documents" title="Documents" onOpen={() => setOpened(true)} action={!editing && addButton("Add document", "btn-line btn-small")}>
      {error && <div className="error-alert" role="alert">{error}</div>}
      {file.error && <div className="error-alert" role="alert">{file.error}</div>}

      {editing ? (
        <DocumentForm
          pet={pet}
          doc={editing.doc ?? null}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            notifyRecordsChanged(pet.id);
          }}
        />
      ) : docs && docs.length === 0 ? (
        <EmptyState
          icon={IconDocument}
          title="No documents yet"
          body={`Keep ${pet.name}’s lab results, X-rays, clinic reports and certificates here, so they’re in one place for you and your vet.`}
          action={addButton("Upload first document", "btn-3d btn-inline")}
        />
      ) : (
        <>
          <div className="sym-filter" role="group" aria-label="Show documents by type">
            {FILTERS.map(({ value, label }) => (
              <button key={value} type="button" className="btn-line btn-small" aria-pressed={filter === value}
                onClick={() => setFilter(value)}>
                {label}
              </button>
            ))}
          </div>

          {docs && shown.length === 0 ? (
            <p className="ppp-doc-none">No {docTypeLabel(filter).toLowerCase()} documents.</p>
          ) : (
            <ul className="ppp-doc-grid">
              {shown.map((doc) => {
                const changeable = canChange(pet, doc);
                return (
                  <DocumentCard
                    key={doc.id}
                    doc={doc}
                    thumb={<Thumb petId={pet.id} doc={doc} opened={opened} />}
                    busy={file.busyId === doc.id}
                    onView={() => file.view(doc)}
                    onDownload={() => file.download(doc)}
                    onEdit={changeable ? () => setEditing({ doc }) : null}
                    onDelete={changeable ? () => askToDelete(doc) : null}
                  />
                );
              })}
            </ul>
          )}
        </>
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="doc-delete-title">
        <h3 id="doc-delete-title">Delete this document?</h3>
        <p>“{toDelete?.name}” and its file will be removed for good, for everyone {pet.name} is shared with.</p>
        {deleteError && <div className="error-alert" role="alert">{deleteError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete}>
            Delete document
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}

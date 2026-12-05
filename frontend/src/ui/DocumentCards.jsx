import React from "react";
import { fileSizeLabel } from "../lib/documents";
import { showDate, showDateTime } from "../lib/petAge";
import { DateLeaf } from "./PetRecordCards";
import { IconDocument, IconDownload, IconOpen } from "./Icons";

/** PET-7: the file preview tile — a photo thumbnail, or a brass-stamped PDF sheet. */
export function DocumentThumb({ kind, src, failed, label }) {
  if (kind === "PDF") {
    return (
      <span className="ppp-doc-thumb is-pdf" aria-hidden="true">
        <IconDocument />
        <span className="ppp-doc-thumb-stamp">PDF</span>
      </span>
    );
  }
  if (failed) return <span className="ppp-doc-thumb is-empty">Preview unavailable</span>;
  if (!src) return <span className="ppp-doc-thumb is-loading" aria-label={`Loading ${label}`} />;
  return <img className="ppp-doc-thumb" src={src} alt={label} />;
}

/**
 * PET-7: one medical document — preview, type, name, the date on the paper, who uploaded it and when.
 * `thumb` is the preview element; the buttons appear only when their handler is given.
 */
export function DocumentCard({ doc, thumb, busy, onView, onDownload, onEdit, onDelete }) {
  return (
    <li className="ppp-doc-card">
      <div className="ppp-doc-preview">{thumb}</div>

      <div className="ppp-doc-body">
        <div className="ppp-doc-head">
          <DateLeaf iso={doc.document_date} showYear tone="brass" />
          <div className="ppp-doc-title-wrap">
            <span className="ppp-doc-type">{doc.doc_type_label}</span>
            <strong className="ppp-doc-name">{doc.name}</strong>
            <span className="ppp-doc-date">
              Dated <time dateTime={doc.document_date}>{showDate(doc.document_date)}</time>
            </span>
          </div>
        </div>

        <p className="ppp-doc-meta">
          Uploaded {showDateTime(doc.uploaded_at)} by {doc.uploaded_by} · {fileSizeLabel(doc.size)}
        </p>
        {doc.notes && <p className="ppp-doc-notes">{doc.notes}</p>}

        <div className="ppp-doc-actions">
          <button type="button" className="btn-line btn-small" onClick={onView} disabled={busy}
            aria-label={`View ${doc.name}`}>
            <IconOpen />
            View
          </button>
          <button type="button" className="btn-line btn-small" onClick={onDownload} disabled={busy}
            aria-label={`Download ${doc.name}`}>
            <IconDownload />
            Download
          </button>
          {onEdit && (
            <button type="button" className="btn-line btn-small" onClick={onEdit} aria-label={`Edit ${doc.name}`}>
              Edit
            </button>
          )}
          {onDelete && (
            <button type="button" className="btn-line btn-line-danger btn-small" onClick={onDelete}
              aria-label={`Delete ${doc.name}`}>
              Delete
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

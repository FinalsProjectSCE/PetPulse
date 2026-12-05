import React from "react";
import { STATUS, statusTone } from "../lib/consultations";
import { showDateTime } from "../lib/petAge";
import { IconArrowRight, IconDocument } from "./Icons";

/** PET-14: a thread's status as a pill with its words (never colour alone). */
export function ConsultationStatusPill({ status }) {
  return <span className={`ppp-consult-pill tone-${statusTone(status)}`}>{STATUS[status]}</span>;
}

/**
 * One thread in a list: subject, status, who it's with, last activity, and a "Your reply needed" flag.
 * `withPet` adds the pet's name (the vet's inbox spans patients); `otherParty` is the vet or the owner line.
 */
export function ThreadCard({ thread, otherParty, withPet = false, onOpen }) {
  return (
    <li>
      <button type="button" className={`ppp-consult-card ${thread.waiting_on_me ? "is-waiting" : ""}`} onClick={onOpen}>
        <span className="ppp-consult-card-main">
          <span className="ppp-consult-card-top">
            <ConsultationStatusPill status={thread.status} />
            {thread.waiting_on_me && <span className="ppp-consult-flag">Your reply needed</span>}
          </span>
          <strong className="ppp-consult-subject">{thread.subject}</strong>
          <span className="ppp-consult-meta">
            {withPet && <>{thread.pet_name} · </>}
            {otherParty} · {thread.message_count} {thread.message_count === 1 ? "message" : "messages"} · last{" "}
            {showDateTime(thread.last_message_at)}
          </span>
        </span>
        <span className="ppp-consult-arrow" aria-hidden="true">
          <IconArrowRight />
        </span>
      </button>
    </li>
  );
}

/** One message: the author's line, when, the text, and the pet documents it points to (opened by the caller). */
export function MessageBubble({ message, side, onOpenDocument }) {
  return (
    <li className={`ppp-consult-msg side-${side} ${message.mine ? "is-mine" : ""}`}>
      <div className="ppp-consult-msg-head">
        <strong>{message.mine ? "You" : message.author_name}</strong>
        <time dateTime={message.created_at}>{showDateTime(message.created_at)}</time>
      </div>
      <p className="ppp-consult-msg-body">{message.body}</p>
      {message.documents.length > 0 && (
        <ul className="ppp-consult-docs" aria-label="Attached documents">
          {message.documents.map((doc) => (
            <li key={doc.id}>
              <button type="button" className="ppp-consult-doc" onClick={() => onOpenDocument(doc)}>
                <IconDocument />
                <span>{doc.name}</span>
                <span className="ppp-consult-doc-type">{doc.doc_type_label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Checkboxes for attaching the pet's documents, at most `max`. */
export function DocumentPicker({ documents, selected, onChange, max, idPrefix }) {
  if (documents.length === 0) {
    return <p className="visit-hint">No documents to attach yet. Add them in the Documents tab.</p>;
  }
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <fieldset className="ppp-consult-picker">
      <legend>Attach documents (optional, up to {max})</legend>
      <ul>
        {documents.map((doc) => {
          const checked = selected.includes(doc.id);
          return (
            <li key={doc.id}>
              <label htmlFor={`${idPrefix}-${doc.id}`}>
                <input id={`${idPrefix}-${doc.id}`} type="checkbox" checked={checked}
                  disabled={!checked && selected.length >= max} onChange={() => toggle(doc.id)} />
                <span>{doc.name}</span>
                <span className="ppp-consult-doc-type">{doc.doc_type_label}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

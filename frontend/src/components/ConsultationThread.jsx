import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { canReply, messageBody, replyBlockedReason } from "../lib/consultations";
import useDocumentFile from "../hooks/useDocumentFile";
import usePetDocuments from "../hooks/usePetDocuments";
import usePolling from "../hooks/usePolling";
import { ConsultationStatusPill, DocumentPicker, MessageBubble } from "../ui/ConsultationCards";
import { IconArrowLeft, IconSend } from "../ui/Icons";

const MAX_DOCUMENTS = 5; // same limit as the API

/**
 * PET-14: one consultation — the conversation oldest first, a reply box, and Close / Reopen for the owner.
 * Used on the pet's Consultations tab and in the vet's inbox. Checks for new messages every 30 s.
 */
export default function ConsultationThread({ petId, threadId, viewerIsOwner, onBack, onChanged }) {
  const [thread, setThread] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [text, setText] = useState("");
  const [attached, setAttached] = useState([]);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const documents = usePetDocuments(petId);
  const file = useDocumentFile(petId);
  const url = `/pets/${petId}/consultations/${threadId}/`;

  function load() {
    return apiFetch(url)
      .then((data) => {
        setThread(data);
        setLoadError("");
      })
      .catch((err) => setLoadError(err.status === 404 ? "This consultation is no longer available." : err.message));
  }

  usePolling(load, [url]);

  async function send(e) {
    e.preventDefault();
    setErrors({});
    setSending(true);
    try {
      await apiFetch(`${url}messages/`, { method: "POST", body: JSON.stringify(messageBody(text, attached)) });
      setText("");
      setAttached([]);
      await load();
      onChanged?.();
    } catch (err) {
      setErrors(err.fields && Object.keys(err.fields).length ? err.fields : { detail: err.message });
    } finally {
      setSending(false);
    }
  }

  async function changeState(change) {
    setErrors({});
    try {
      setThread(await apiFetch(`${url}${change}/`, { method: "POST" }));
      onChanged?.();
    } catch (err) {
      setErrors({ detail: err.message });
    }
  }

  const back = (
    <button type="button" className="ppp-back-btn" onClick={onBack}>
      <IconArrowLeft />
      All consultations
    </button>
  );

  if (loadError) {
    return (
      <div className="ppp-consult-thread">
        {back}
        <div className="error-alert" role="alert">{loadError}</div>
      </div>
    );
  }
  if (!thread) return <p className="file-details-note" role="status">Loading…</p>;

  // Two people in a thread: whoever wrote a message is either the viewer or the other side.
  const sideOf = (message) => (message.mine === viewerIsOwner ? "owner" : "vet");
  const replyOpen = canReply(thread);

  return (
    <div className="ppp-consult-thread">
      {back}
      <header className="ppp-consult-thread-head">
        <div>
          <ConsultationStatusPill status={thread.status} />
          <h4 className="ppp-consult-thread-title">{thread.subject}</h4>
          <p className="ppp-consult-meta">
            {thread.pet_name} · {viewerIsOwner ? thread.vet_name : thread.owner_name}
          </p>
        </div>
        {viewerIsOwner && (
          <button type="button" className="btn-line btn-small" onClick={() => changeState(thread.status === "CLOSED" ? "reopen" : "close")}>
            {thread.status === "CLOSED" ? "Reopen" : "Mark resolved"}
          </button>
        )}
      </header>

      {file.error && <div className="error-alert" role="alert">{file.error}</div>}
      <ol className="ppp-consult-msgs" aria-label="Messages" aria-live="polite">
        {thread.messages.map((message) => (
          <MessageBubble key={message.id} message={message} side={sideOf(message)} onOpenDocument={file.view} />
        ))}
      </ol>

      {errors.detail && <div className="error-alert" role="alert">{errors.detail}</div>}
      {replyOpen ? (
        <form className="ppp-consult-reply" onSubmit={send} noValidate aria-busy={sending}>
          <label htmlFor={`reply-${threadId}`}>Your reply</label>
          <textarea id={`reply-${threadId}`} className="layer-3-input sym-notes-input" rows={3} maxLength={4000}
            value={text} onChange={(e) => setText(e.target.value)}
            aria-invalid={Boolean(errors.body)} aria-describedby={errors.body ? `reply-${threadId}-error` : undefined} />
          {errors.body && <p className="field-error" id={`reply-${threadId}-error`}>{[].concat(errors.body).join(" ")}</p>}
          <DocumentPicker documents={documents} selected={attached} onChange={setAttached} max={MAX_DOCUMENTS} idPrefix={`reply-${threadId}-doc`} />
          {errors.documents && <p className="field-error" role="alert">{[].concat(errors.documents).join(" ")}</p>}
          <div className="form-actions">
            <button type="submit" className="btn-3d btn-inline" disabled={sending}>
              <IconSend />
              {sending ? "Sending…" : "Send reply"}
            </button>
          </div>
        </form>
      ) : (
        <p className="ppp-consult-closed" role="status">{replyBlockedReason(thread, viewerIsOwner)}</p>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from "react";
import { apiFetch, errorText } from "../lib/api";
import { localDateTime, showDate, showDateTime } from "../lib/petAge";
import { KINDS, REPEATS, announceDueChanged, doneBody, fixableInDoneDialog, reminderStatus } from "../lib/reminders";
import { canChange, canEdit, canRecordCare } from "../lib/sharing";
import RecordSection from "./RecordSection";
import ReminderForm from "./ReminderForm";
import { DateLeaf, EmptyState } from "../ui/PetRecordCards";
import { IconBell, IconRepeat } from "../ui/Icons";

const FILTERS = [
  ["open", "Upcoming"],
  ["done", "History"], // PET-18 (AC5): what was done, when and by whom
];

// PET-18 (AC6): every card says where it stands in words, not by colour alone.
const STATUS = {
  PENDING: ["Pending", "care-soon"],
  OVERDUE: ["Overdue", "sym-severe"],
  DONE: ["Done", "care-ok"],
};

/** PET-5 (US-5) + PET-18 (US-18): the Reminders section of a pet's page — upcoming / history, add / edit / delete,
 * and mark done with the time it was really done and a note. */
export default function RemindersPanel({ pet }) {
  const [filter, setFilter] = useState("open");
  const [reminders, setReminders] = useState(null); // null while loading
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | a reminder
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [doneError, setDoneError] = useState(""); // shown in the Mark done dialog: a time or note to fix
  const [sectionError, setSectionError] = useState(""); // shown above the list: e.g. "Dana already marked this done…"
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneOf, setDoneOf] = useState(null); // the reminder being marked done
  const [doneForm, setDoneForm] = useState({ done_at: "", note: "" });
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const doneDialogRef = useRef(null);
  const listUrl = `/pets/${pet.id}/reminders/`;

  // AC5: upcoming soonest first, or done latest first; the server sorts and filters.
  function load() {
    return apiFetch(`${listUrl}?status=${filter}`)
      .then((data) => {
        setReminders(data);
        setLoadError("");
      })
      .catch((err) => setLoadError(err.message));
  }

  useEffect(() => {
    load();
  }, [pet.id, filter]);

  // Opening the form or the delete dialog starts a new action, so the last "Done…" message goes.
  function openForm(target) {
    setNotice("");
    setSectionError("");
    setEditing(target);
  }

  // The button just used goes away with its card or form; keep keyboard users in this section.
  const focusSection = () => document.querySelector("#reminders-title button")?.focus();

  // PET-18: Mark done asks when it was really done (default now, reset on each open) and for an optional note.
  function askDone(reminder) {
    setNotice("");
    setDoneError("");
    setSectionError("");
    setDoneOf(reminder);
    setDoneForm({ done_at: localDateTime(), note: "" });
    doneDialogRef.current.showModal();
  }

  // AC7: mark it done; a repeating reminder comes back, so say when.
  // If someone else already did it, the server says who and when, and the list reloads to show it.
  async function markDone(e) {
    e.preventDefault();
    setDoneError("");
    setBusy(true);
    try {
      const { next } = await apiFetch(`${listUrl}${doneOf.id}/done/`, { method: "POST", body: JSON.stringify(doneBody(doneForm)) });
      doneDialogRef.current.close();
      setNotice(next ? `Done. Next one: ${showDateTime(next.due_at)}.` : `“${doneOf.title}” marked done.`);
      announceDueChanged();
      focusSection();
    } catch (err) {
      if (fixableInDoneDialog(err.fields)) {
        setDoneError(errorText(err));
      } else {
        // Nothing to fix in the dialog (already done by someone, deleted, offline): close it, say why next to
        // the reloaded list, and keep focus in this section instead of on a button that's gone.
        doneDialogRef.current.close();
        setSectionError(errorText(err));
        focusSection();
      }
    }
    await load();
    setBusy(false);
  }

  function askToDelete(reminder) {
    setNotice("");
    setSectionError("");
    setToDelete(reminder);
    setDeleteError("");
    dialogRef.current.showModal();
    cancelRef.current.focus(); // safe default: Enter must not delete
  }

  async function handleDelete() {
    try {
      await apiFetch(`${listUrl}${toDelete.id}/`, { method: "DELETE" });
      dialogRef.current.close();
      announceDueChanged();
      await load();
      focusSection();
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  const emptyText = filter === "done"
    ? "Nothing done yet. Treatments you mark done show up here with when and who."
    : `No upcoming reminders. Add one so you don’t miss ${pet.name}’s next vaccine, treatment or visit.`;

  return (
    <RecordSection
      id="reminders"
      title="Reminders"
      action={
        !editing && canEdit(pet) && (
          <button type="button" className="btn-line btn-small" onClick={() => openForm("new")}>
            Add reminder
          </button>
        )
      }
    >

      {loadError && <div className="error-alert" role="alert">{loadError}</div>}

      {editing ? (
        <ReminderForm
          petId={pet.id}
          reminder={editing === "new" ? null : editing}
          onCancel={() => {
            setEditing(null);
            focusSection();
          }}
          onSaved={async () => {
            announceDueChanged();
            await load();
            setEditing(null);
            focusSection();
          }}
        />
      ) : (
        <>
          <div className="sym-filter" role="group" aria-label="Show reminders">
            {FILTERS.map(([value, label]) => (
              <button key={value} type="button" className="btn-line btn-small" aria-pressed={filter === value}
                onClick={() => { setFilter(value); setNotice(""); setSectionError(""); }}>
                {label}
              </button>
            ))}
          </div>

          {sectionError && <div className="error-alert" role="alert">{sectionError}</div>}
          <p className="rem-notice" role="status">{notice}</p>

          {reminders?.length === 0 ? (
            <EmptyState
              icon={IconBell}
              title={filter === "done" ? "No completed reminders yet" : "All caught up"}
              body={emptyText}
              action={
                filter !== "done" && canEdit(pet) && (
                  <button type="button" className="btn-3d btn-inline" onClick={() => openForm("new")}>
                    Add reminder
                  </button>
                )
              }
            />
          ) : (
            <ul className="ppp-rem-grid">
              {reminders?.map((r) => {
                const statusKey = reminderStatus(r);
                const [statusLabel, statusTone] = STATUS[statusKey];
                const leafTone = r.done_at ? "ok" : r.is_due ? "due" : "soon";
                const cardClass = r.done_at ? "ppp-rem-card is-done" : r.is_due ? "ppp-rem-card is-due" : "ppp-rem-card";
                return (
                  <li key={r.id} className={cardClass}>
                    <div className="ppp-rem-head">
                      <DateLeaf iso={r.due_at} showTime tone={leafTone} />
                      <div className="ppp-rem-main">
                        <span className="sym-tags">
                          <span className="sym-badge rem-kind">{KINDS[r.kind]}</span>
                          <span className={`sym-badge ${statusTone}`}>{statusLabel}</span>
                        </span>
                        <strong className="ppp-rem-title">{r.title}</strong>
                        <span className="ppp-rem-when">
                          <time dateTime={r.due_at}>{showDateTime(r.due_at)}</time>
                          {r.repeat !== "NONE" && (
                            <span className="ppp-rem-repeat">
                              <IconRepeat />
                              {REPEATS[r.repeat]}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="ppp-rem-meta">
                      {/* due_at comes in the server's time zone, so its date is the day the server's rule uses */}
                      {!r.done_at && !r.can_mark_done && (
                        <small>Can be marked done from {showDate(r.due_at.slice(0, 10))}</small>
                      )}
                      {r.medication_name && <span className="ppp-rem-link-chip">Linked to {r.medication_name}</span>}
                      {r.done_at && <small className="ppp-rem-done-line">Done {showDateTime(r.done_at)} by {r.done_by}</small>}
                      {r.done_notes && <p className="ppp-card-note">Note: {r.done_notes}</p>}
                      {r.notes && <p className="ppp-card-note">{r.notes}</p>}
                    </div>

                    <div className="ppp-card-foot">
                      {!r.done_at && (
                        <>
                          {r.can_mark_done && canRecordCare(pet) && (
                            <button type="button" className="btn-3d btn-inline btn-small" onClick={() => askDone(r)} disabled={busy}
                              aria-label={`Mark ${r.title} as done`}>
                              Mark done
                            </button>
                          )}
                          {canChange(pet, r) && (
                            <button type="button" className="btn-line btn-small" onClick={() => openForm(r)} aria-label={`Edit ${r.title}`}>
                              Edit
                            </button>
                          )}
                        </>
                      )}
                      {canChange(pet, r) && (
                        <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToDelete(r)}
                          aria-label={`Delete ${r.title}`}>
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <dialog ref={doneDialogRef} className="pet-dialog" aria-labelledby="rem-done-title" onClose={() => setDoneOf(null)}>
        <form onSubmit={markDone}>
          <h3 id="rem-done-title">Mark “{doneOf?.title}” done</h3>
          {doneError && <div className="error-alert" role="alert">{doneError}</div>}
          <label htmlFor="rem-done-at">When was it done?</label>
          <input id="rem-done-at" type="datetime-local" className="layer-3-input" value={doneForm.done_at}
            min={`${pet.birth_date}T00:00`} max={localDateTime()} required
            onChange={(e) => setDoneForm({ ...doneForm, done_at: e.target.value })} />
          <label htmlFor="rem-done-note">Note (optional)</label>
          <textarea id="rem-done-note" className="layer-3-input sym-notes-input" rows={3} maxLength={300}
            value={doneForm.note} placeholder="Batch number, how it went, anything the next person should know…"
            onChange={(e) => setDoneForm({ ...doneForm, note: e.target.value })} />
          <div className="form-actions">
            <button type="submit" className="btn-3d btn-inline" disabled={busy}>
              {busy ? "Saving…" : "Mark done"}
            </button>
            <button type="button" className="btn-line" onClick={() => doneDialogRef.current.close()} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="rem-delete-title">
        <h3 id="rem-delete-title">Delete {toDelete?.title}?</h3>
        <p>
          {toDelete?.repeat !== "NONE" && !toDelete?.done_at
            ? "This deletes the reminder and stops it repeating."
            : "This removes the reminder for good."}
        </p>
        {deleteError && <div className="error-alert" role="alert">{deleteError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete}>
            Delete reminder
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}

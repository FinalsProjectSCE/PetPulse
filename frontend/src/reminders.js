// PET-5 (US-5): labels and small helpers shared by the reminder screens.
import { localDateTime } from "./petAge.js";

export const KINDS = {
  MEDICATION: "Medication",
  VACCINATION: "Vaccination",
  TREATMENT: "Treatment",
  VET_VISIT: "Vet visit",
};

export const REPEATS = {
  NONE: "Does not repeat",
  WEEKLY: "Every week",
  MONTHLY: "Every month",
  YEARLY: "Every year",
};

/** The form's default alert time: tomorrow at 09:00, as a datetime-local value. */
export function defaultDueAt(now = new Date()) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0);
  return localDateTime(tomorrow);
}

/** Fired after a reminder or a medicine dose changes (added, edited, done, given, deleted), so the bell checks again at once. */
export const DUE_CHANGED = "petpulse:due-changed";
export const announceDueChanged = () => window.dispatchEvent(new Event(DUE_CHANGED));

/** PET-18 (AC6): where a reminder stands, so its badge says it in words: done, overdue, or still pending. */
export function reminderStatus(reminder) {
  if (reminder.done_at) return "DONE";
  return reminder.is_due ? "OVERDUE" : "PENDING";
}

/** PET-18: the Mark done body — the time it was really done (the browser's local time → UTC) and a trimmed note. */
export function doneBody(form) {
  return { done_at: new Date(form.done_at).toISOString(), note: form.note.trim() };
}

/** PET-18: a wrong time or note can be fixed in the Mark done dialog; anything else ("already done by …",
 * deleted, network) can't, so the dialog closes and the message shows in the section with the reloaded list. */
export function fixableInDoneDialog(fields) {
  return Boolean(fields && ("done_at" in fields || "note" in fields));
}

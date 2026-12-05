// PET-14: consultation labels and small rules (pure, tested in consultations.test.js).

export const POLL_MS = 30000; // how often an open thread or inbox checks for new messages

export const STATUS = { OPEN: "Waiting for the vet", ANSWERED: "Answered", CLOSED: "Closed" };

const TONE = { OPEN: "soon", ANSWERED: "ok", CLOSED: "neutral" };

/** The pill colour for a status; the pill always shows the STATUS text too (never colour alone). */
export function statusTone(status) {
  return TONE[status] ?? "neutral";
}

/** The vets an owner can ask, from the pet's Sharing list: "Dr. David Cohen · Haifa Vet Center". */
export function vetChoices(accessList) {
  return accessList
    .filter((a) => a.role === "VETERINARIAN")
    .map((a) => ({ id: a.user_id, label: a.clinic_name ? `${a.person_name} · ${a.clinic_name}` : a.person_name }));
}

/** Replies are possible until the owner closes the thread, and while its vet can still read it. */
export function canReply(thread) {
  return thread.status !== "CLOSED" && thread.vet_id != null && thread.vet_has_access;
}

/** Why the reply box is gone, in words (the owner can act on most of these). */
export function replyBlockedReason(thread, viewerIsOwner) {
  if (thread.status === "CLOSED") {
    return viewerIsOwner ? "This consultation is closed. Reopen it to reply." : "This consultation was closed by the owner.";
  }
  if (thread.vet_id == null) return "The vet's account no longer exists, so no more replies can be sent.";
  return `${thread.vet_name} no longer has access to ${thread.pet_name}. Share ${thread.pet_name} again in Sharing to continue.`;
}

/** The request body for a message: trimmed text plus the chosen document ids. */
export function messageBody(text, documentIds) {
  return { body: text.trim(), documents: [...documentIds] };
}

/** Threads waiting on me first, then the newest activity (a new array). */
export function sortInbox(threads) {
  return [...threads].sort(
    (a, b) => Number(b.waiting_on_me) - Number(a.waiting_on_me) || b.last_message_at.localeCompare(a.last_message_at),
  );
}

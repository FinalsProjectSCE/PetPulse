// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { POLL_MS, STATUS, canReply, messageBody, replyBlockedReason, sortInbox, statusTone, vetChoices } from "../lib/consultations.js";

test("statuses read as who is waiting, with a tone that is never the only signal", () => {
  assert.deepEqual(STATUS, { OPEN: "Waiting for the vet", ANSWERED: "Answered", CLOSED: "Closed" });
  assert.equal(statusTone("OPEN"), "soon");
  assert.equal(statusTone("ANSWERED"), "ok");
  assert.equal(statusTone("CLOSED"), "neutral");
  assert.equal(POLL_MS, 30000);
});

test("vet choices come from the pet's Sharing list, vets only", () => {
  const access = [
    { user_id: 7, role: "VETERINARIAN", person_name: "Dr. David Cohen", clinic_name: "Haifa Vet Center" },
    { user_id: 8, role: "PET_OWNER", person_name: "Dana Levi", clinic_name: "" },
    { user_id: 9, role: "VETERINARIAN", person_name: "Dr. Ron Levi", clinic_name: "" },
  ];
  assert.deepEqual(vetChoices(access), [
    { id: 7, label: "Dr. David Cohen · Haifa Vet Center" },
    { id: 9, label: "Dr. Ron Levi" },
  ]);
});

test("replies are possible while the thread is open and its vet still exists", () => {
  assert.equal(canReply({ status: "OPEN", vet_id: 7, vet_has_access: true }), true);
  assert.equal(canReply({ status: "ANSWERED", vet_id: 7, vet_has_access: true }), true);
  assert.equal(canReply({ status: "CLOSED", vet_id: 7, vet_has_access: true }), false);
  assert.equal(canReply({ status: "OPEN", vet_id: null, vet_has_access: false }), false); // the vet deleted their account
  assert.equal(canReply({ status: "OPEN", vet_id: 7, vet_has_access: false }), false); // access revoked or deactivated
});

test("a thread that can't take replies says why", () => {
  assert.equal(replyBlockedReason({ status: "CLOSED" }, true), "This consultation is closed. Reopen it to reply.");
  assert.equal(replyBlockedReason({ status: "CLOSED" }, false), "This consultation was closed by the owner.");
  assert.equal(replyBlockedReason({ status: "OPEN", vet_id: null }, true), "The vet's account no longer exists, so no more replies can be sent.");
  assert.equal(
    replyBlockedReason({ status: "OPEN", vet_id: 7, vet_has_access: false, vet_name: "Dr. David Cohen", pet_name: "Rex" }, true),
    "Dr. David Cohen no longer has access to Rex. Share Rex again in Sharing to continue.",
  );
});

test("a message body is trimmed and carries the chosen document ids", () => {
  assert.deepEqual(messageBody("  Rest him.  ", [3, 5]), { body: "Rest him.", documents: [3, 5] });
  assert.deepEqual(messageBody("Hi", []), { body: "Hi", documents: [] });
});

test("the inbox shows threads waiting on me first, then the newest", () => {
  const threads = [
    { id: 1, waiting_on_me: false, last_message_at: "2026-12-05T10:00:00Z" },
    { id: 2, waiting_on_me: true, last_message_at: "2026-12-01T10:00:00Z" },
    { id: 3, waiting_on_me: false, last_message_at: "2026-12-06T10:00:00Z" },
  ];
  assert.deepEqual(sortInbox(threads).map((t) => t.id), [2, 3, 1]);
  assert.deepEqual(threads.map((t) => t.id), [1, 2, 3]); // not sorted in place
});

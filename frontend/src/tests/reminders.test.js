// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultDueAt, doneBody, fixableInDoneDialog, reminderStatus } from "../lib/reminders.js";

test("default alert time is tomorrow at 09:00", () => {
  assert.equal(defaultDueAt(new Date(2026, 10, 26, 22, 15)), "2026-11-27T09:00");
});

test("default alert time rolls over the month and year", () => {
  assert.equal(defaultDueAt(new Date(2026, 10, 30, 8, 0)), "2026-12-01T09:00");
  assert.equal(defaultDueAt(new Date(2026, 11, 31, 8, 0)), "2027-01-01T09:00");
});

test("each reminder is Pending, Overdue or Done", () => {
  assert.equal(reminderStatus({ done_at: null, is_due: false }), "PENDING");
  assert.equal(reminderStatus({ done_at: null, is_due: true }), "OVERDUE");
  assert.equal(reminderStatus({ done_at: "2026-12-04T07:14:00Z", is_due: false }), "DONE");
});

test("mark done sends the local time as UTC and a trimmed note", () => {
  assert.deepEqual(doneBody({ done_at: "2026-12-04T09:14", note: "  Gave it with food " }), {
    done_at: new Date("2026-12-04T09:14").toISOString(),
    note: "Gave it with food",
  });
});

test("only errors the user can fix in the Mark done dialog keep it open", () => {
  assert.equal(fixableInDoneDialog({ done_at: ["The time it was done can't be in the future."] }), true);
  assert.equal(fixableInDoneDialog({ note: ["Ensure this field has no more than 300 characters."] }), true);
  assert.equal(fixableInDoneDialog({ detail: "Dana already marked this done on 04/12/2026 at 09:14." }), false);
  assert.equal(fixableInDoneDialog({ detail: "Not found." }), false);
  assert.equal(fixableInDoneDialog(undefined), false); // a network error has no fields
});

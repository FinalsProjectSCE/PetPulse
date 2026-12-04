# Implementation Plan: Tracking Done Treatments (PET-18) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Progress is ticked in `todo.md`.

**Goal:** Mark done records the real time, who and a note; cards show Pending / Overdue / Done; the History tab shows it all; "already done" names who and when.

**Architecture:** Extend the existing `reminders` app: one field (`done_notes`), a small `MarkDoneSerializer` for the done body, `Reminder.mark_done(user, done_at, note)`. Frontend: a dialog in `RemindersPanel` and two pure helpers in `reminders.js`.

**Tech Stack:** Django 5.2 + DRF, React 18, `node --test`. One migration, no new dependencies.

**Spec:** `docs/PET-18-treatment-tracking/spec.md` (approved 2026-12-04). Tasks: `todo.md`.

## Global Constraints

- `done_at`: optional ISO date-time, must be ≤ now + 5 minutes; message "The time it was done can't be in the future."
- `note`: optional, trimmed, ≤ 300 characters → `done_notes`.
- Already done → `{"detail": "<first name or username> already marked this done on dd/mm/yyyy at HH:MM."}` in local time (`Asia/Jerusalem`); a deleted user → "A deleted account" (ruling: same label as the cards).
- `done_at` not before the pet's birth date (added after the final review).
- Repeats still come from `due_at`; the row lock and the "not due yet" rule stay.
- Python here: `.venv/Scripts/python`. Commits: none by Claude.

## Architecture Decisions

- **No log table.** Each repeat is already a new `Reminder` row with its own `done_at` / `done_by`; adding `done_notes` makes each done row a complete history entry.
- **`MarkDoneSerializer` (plain `Serializer`)** validates the body; the view keeps the lock and the due-day check, then calls `mark_done(user, done_at, note)`.
- **`done_notes` read-only in `ReminderSerializer`**, so create/edit can't set it.
- **Badges from one pure function** (`reminderStatus`), so the label and the style can't disagree.

## Review Focus

1. Browser clock a minute ahead of the server: default "now" must not be refused (5-minute slack). Test in Task 1 (`done_at` = now + 2 min → 200).
2. Marking done at an earlier time than `due_at` for a repeating reminder: next stays one step after `due_at`. Test in Task 1.
3. "Already done" message time in local time, not UTC (e.g. 23:30 UTC → next day 01:30). Test in Task 1.
4. The dialog's "now" default goes stale if the dialog stays open: it's reset each time the dialog opens. Handled in Task 3.
5. Old clients posting an empty body still work. Test in Task 1.

## Task 1: Backend — done time, note, and who-did-it message

**Files:** `backend/reminders/models.py`, `serializers.py`, `views.py`, `tests.py`; new migration.

- [ ] **Step 1: Tests** in `US18TreatmentTrackingTests` (reuse the module's helpers and `done_url`):
  - `test_ac2_ac4_note_and_earlier_time_are_saved` — POST `{"done_at": <1h ago ISO>, "note": " Gave with food "}` → 200; DB `done_at` == that time, `done_notes == "Gave with food"`, `done_by == owner`; response `done.done_notes`.
  - `test_empty_body_keeps_pet5_behaviour` — POST `{}` → 200, `done_at` within a few seconds of now, `done_notes == ""`.
  - `test_small_clock_slack_is_allowed_but_future_is_refused` — now+2 min → 200; (new reminder) now+1 h → 400 `done_at`, reminder still open.
  - `test_note_over_300_is_refused` — 301 chars → 400 `note`, still open.
  - `test_repeat_still_follows_due_at` — monthly reminder, `done_at` = due_at − 1 day → `next.due_at` == due_at + 1 month.
  - `test_ac7_already_done_names_who_and_when` — mark done at 23:30 UTC by user with first name "Noa"; second POST → 400, detail == "Noa already marked this done on <next local day> at 01:30." (Asia/Jerusalem winter offset +2).
  - `test_done_notes_cannot_be_set_on_create_or_edit` — POST create with `done_notes` → saved `""`; PATCH open reminder with `done_notes` → unchanged.
- [ ] **Step 2: Run** `.venv/Scripts/python backend/manage.py test reminders` → new tests fail.
- [ ] **Step 3: Implement** `done_notes` field + `makemigrations reminders -n reminder_done_notes`; `mark_done(self, user, done_at=None, note="")`; `MarkDoneSerializer`; view reads/validates body, builds the who/when message with `timezone.localtime`; `done_notes` in `ReminderSerializer.fields` and `read_only_fields`.
- [ ] **Step 4: Run** `test reminders` → PASS; full backend suite → PASS.

## Task 2: `reminders.js` helpers

**Files:** `frontend/src/reminders.js`, `frontend/src/reminders.test.js`.

**Produces:** `reminderStatus(r) -> "PENDING" | "OVERDUE" | "DONE"` (done_at set → DONE; else is_due → OVERDUE; else PENDING); `doneBody(form) -> { done_at: string (UTC ISO), note: string }` from `{ done_at: "YYYY-MM-DDTHH:MM" local, note }`.

- [ ] Tests first (three statuses; `doneBody` equals `new Date(local).toISOString()` and trims the note), see them fail, implement, `npm test` → PASS.

## Task 3: Mark done dialog, badges, History tab

**Files:** `frontend/src/components/RemindersPanel.jsx`, `frontend/src/styles.css`.

- [ ] Mark done opens a `<dialog>` (form state reset to `{ done_at: localDateTime(), note: "" }` on each open; `max` = now); submit posts `doneBody(form)`; keeps the existing notice/next handling; errors in the dialog; on any error the list reloads.
- [ ] Badge per card from `reminderStatus` (Pending / Overdue / Done) with text; History tab label; done card line "Done … by …" + `done_notes`.
- [ ] `npm test && npm run build` → PASS.

## Task 4: Finish

- [ ] Full backend suite, `manage.py check`, `makemigrations --check --dry-run` (only the new migration exists), `npm test`, `npm run build`.
- [ ] `CLAUDE.md`: PET-18 done, reminders entries updated. Tick `todo.md`; spec status → implemented. Changes uncommitted.

# Spec: Tracking Done Treatments (PET-18) — V1

Status: implemented (2026-12-04)
Jira: PET-18 (US-18, FR17), Milestone 2 (PET-25)
Branch: `PET-18-US-18-מעקב-אחר-ביצוע-טיפולים-שוטפים`
Builds on: PET-5 (reminders: "Mark done" with `done_at` / `done_by`, Upcoming / Done tabs, repeats).

## Objective

Reminders (PET-5) answer *"what needs to happen, and when?"*. This story answers *"what was actually done, when, and by whom?"*: when a planned treatment is marked done, the app keeps the real time it was given, who gave it and a note, shows a clear history, and makes "already done" obvious to everyone caring for the pet, so nobody gives it twice.

A "planned treatment" is a reminder of the pet (any type: vaccination, treatment, medication, vet visit). Every repeat of a reminder is its own row, so the done reminders already are the history; no separate log table is needed.

User story (US-18): As a pet owner, I want to track the planned treatments of my pet, so I know which were done, when, and who did them.

## What PET-5 already gives, and what this story adds

| AC | Acceptance criterion | Already in PET-5 | New in PET-18 |
|----|---------------------|------------------|---------------|
| AC1 | Mark a planned treatment as done | "Mark done" on a reminder from its due day | Mark done opens a short dialog (time + note) |
| AC2 | Save the date and time it was done | `done_at` = the moment of the click | **"When was it done?"** — default now, can be earlier, never in the future |
| AC3 | Save who did it | `done_by` = the signed-in user | — |
| AC4 | Add a note about doing it | — (reminder `notes` describe the plan) | **`done_notes`**, up to 300 characters, optional |
| AC5 | View the history of done treatments | "Done" tab, latest first | Tab renamed **History**; each card: "Done 04/12/2026 09:14 by Noa" + note |
| AC6 | Clearly show done vs pending | Done cards greyed; Overdue style | **Text badges** on every card: Pending / Overdue / Done (not by colour alone, NFR07) |
| AC7 | Several caregivers see it's done, to avoid doing it twice | Marking twice is refused (row lock) | The refusal says **who and when**: "Dana already marked this done on 04/12/2026 at 09:14." Caregivers get access in PET-21 |

## Data

`Reminder` gains one field (migration `reminders/0002_reminder_done_notes`):

| Field | Type | Notes |
|-------|------|-------|
| `done_notes` | Char(300), blank | set only by Mark done; read-only in the edit form (done reminders are locked) |

## API

`POST /api/pets/<pet_id>/reminders/<id>/done/` (unchanged URL and auth; body was empty, now optional fields):

| Field | Rule | Default |
|-------|------|---------|
| `done_at` | ISO date-time; not more than 5 minutes in the future (browser clock slack); not before the pet's birth date (catches typos like year 0026) | now |
| `note` | trimmed; ≤ 300 characters | `""` |

- Success: 200 `{ "done": <reminder>, "next": <reminder> | null }` (unchanged shape). The reminder JSON gains `done_notes`.
- Errors (400): `{"done_at": ["The time it was done can't be in the future."]}`; `{"done_at": ["The time it was done can't be before <pet> was born."]}`; `{"note": ["Ensure this field has no more than 300 characters."]}`; already done → `{"detail": "<name> already marked this done on dd/mm/yyyy at HH:MM."}` (local time); not due yet → unchanged message.
- The repeat is still computed from `due_at`, not from `done_at`.

## Frontend

- **Mark done dialog** (`RemindersPanel`): title "Mark “<title>” done", "When was it done?" (`datetime-local`, default now, `max` now), "Note (optional)" (≤300), Mark done / Cancel. A wrong time or note shows in the dialog to fix; anything else ("already done by …", deleted, offline) closes the dialog, shows above the reloaded list (so the card shows who did it) and keeps focus in the section.
- **Badges** on every card: Pending (open, not yet due), Overdue (open, due), Done.
- **History tab** (was "Done"): "Done dd/mm/yyyy HH:MM by <name>" and the note.
- `reminders.js` (pure, tested): `reminderStatus(reminder)` → `"PENDING" | "OVERDUE" | "DONE"`; `doneBody(form)` → `{ done_at: <ISO UTC>, note: <trimmed> }`.

## Project Structure

```
backend/reminders/models.py        done_notes; mark_done(user, done_at, note)
backend/reminders/migrations/0002_reminder_done_notes.py
backend/reminders/serializers.py   done_notes (read-only); MarkDoneSerializer
backend/reminders/views.py         mark_done reads the body; "already done" names who and when
backend/reminders/tests.py         US18TreatmentTrackingTests
frontend/src/reminders.js          reminderStatus, doneBody (+ reminders.test.js)
frontend/src/components/RemindersPanel.jsx   dialog, badges, History tab
frontend/src/styles.css            badge tones if needed
```

## Testing Strategy

`US18TreatmentTrackingTests` in `backend/reminders/tests.py`:
- Mark done with a note and an earlier time → both saved, `done_by` = caller; reminder JSON shows `done_notes` (AC2–AC4).
- No body → `done_at` ≈ now, note `""` (PET-5 behaviour kept).
- `done_at` 1 hour ahead → 400; note of 301 characters → 400; nothing saved.
- Repeating reminder marked done at an earlier time → next one still from `due_at` (AC7 of PET-5 unchanged).
- Second mark done → 400 whose message names the first user and the local time (AC7).
- `done_notes` can't be set through create or edit.

`reminders.test.js`: `reminderStatus` for open/not due, open/due, done; `doneBody` converts local time to UTC ISO and trims the note.

By hand: mark done with a note and an earlier time; History shows it; marking the same reminder in a second tab shows who already did it.

## Boundaries

- **Always:** run backend tests and the frontend build before calling a task done; reference PET-18 in commit messages.
- **Ask first:** new dependencies; changing repeat rules.
- **Never:** commit or push (the user commits); trust `done_by` from the request.

## Success Criteria

1. Mark done asks when (default now) and for an optional note; both are saved with who did it.
2. A future time or an over-long note is refused with a clear message and nothing is saved.
3. Every reminder card shows Pending, Overdue or Done as text.
4. The History tab lists done treatments newest first with time, person and note.
5. Marking an already-done reminder says who did it and when.
6. Repeats still come back on schedule.
7. All backend and frontend tests pass, the build passes; the one new migration is committed with the model change.

## Out of Scope (Deferred)

- **Undoing a "done".**
- **Adding a done treatment to Vaccinations & treatments** (linking reminders and care records, option C).
- **Editing the note after marking done.**
- **Caregivers** marking treatments done: they get access in PET-21; the rules here already apply to them.

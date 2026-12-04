# Tasks: Tracking Done Treatments (PET-18) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/bin/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights --verbosity=1`
Frontend: `cd frontend && npm test && npm run build`
Commits: none by Claude; the user reviews and commits (`PET-18: …`), with the migration in the same commit as the model change.

## Task 1: Backend — done time, note, who-did-it message, with tests

**Acceptance criteria:**
- [x] Mark done saves an optional earlier time and a note, with who did it
- [x] A future time (beyond 5 minutes) or a note over 300 characters gives 400 and saves nothing
- [x] An empty body still works as in PET-5; repeats still follow `due_at`
- [x] Marking an already-done reminder says who did it and when (local time)
- [x] `done_notes` can't be set through create or edit

**Verification:**
- [x] `test reminders` and the full backend suite pass; one new migration

**Files:** `backend/reminders/{models,serializers,views,tests}.py`, `backend/reminders/migrations/0002_reminder_done_notes.py`

## Task 2: `reminders.js` helpers, with tests

**Acceptance criteria:**
- [x] `reminderStatus` gives Pending / Overdue / Done; `doneBody` sends UTC time and a trimmed note

**Verification:**
- [x] `npm test` passes

**Files:** `frontend/src/reminders.js`, `frontend/src/reminders.test.js`

## Task 3: Mark done dialog, badges, History tab

**Acceptance criteria:**
- [x] Mark done asks when (default now, not later than now) and for an optional note
- [x] Every card shows Pending, Overdue or Done as text
- [x] The History tab shows "Done … by …" and the note
- [x] Errors (including "already done by …") show in the dialog and the list reloads

**Verification:**
- [x] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser (left to the user)

**Files:** `frontend/src/components/RemindersPanel.jsx`, `frontend/src/styles.css`

## Task 4: Finish

- [x] All tests, check, build and `makemigrations --check` pass
- [x] `CLAUDE.md` updated (PET-18 done)
- [x] spec.md Success Criteria 1–7 checked; changes left uncommitted

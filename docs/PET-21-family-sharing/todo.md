# Tasks: Family & Caregiver Sharing (PET-21) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/bin/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing --verbosity=1`
Frontend: `cd frontend && npm test && npm run build`
Commits: none by Claude; the user reviews and commits (`PET-21: …`), with the migration in the same commit as the model change.

## Task 1: Backend — RECORD level, care actions, find any person, `mine`

**Acceptance criteria:**
- [x] Lookup finds any active account by exact email with name and role; own email and unknown/inactive accounts get clear errors
- [x] Owner shares at VIEW, RECORD or EDIT
- [x] RECORD: marks doses (and undoes own) and reminders done; every other write 403
- [x] VIEW can't record care; caregivers never manage the pet or its sharing
- [x] Caregiver's pet list, due reminders and due doses include shared pets; revoke removes them on the next request
- [x] `mine` on medicines and reminders; PET-16 tests updated

**Verification:**
- [x] Full backend suite and `manage.py check` pass; one new migration

**Files:** `backend/sharing/*`, `backend/pets/{access,permissions}.py`, `backend/medications/*`, `backend/reminders/*`

## Task 2: `sharing.js`

- [x] Labels, roles and access helpers with tests; `vetAccess.js` removed; `npm test` passes

**Files:** `frontend/src/sharing.js`, `frontend/src/sharing.test.js`

## Task 3: Sharing panel, pet page, dashboard

**Acceptance criteria:**
- [x] One Sharing section (owner only) with role tags and three levels
- [x] Non-owners see "Shared by … · level" instead of Edit/Delete/Sharing
- [x] Dashboard: My pets + Shared with me

**Verification:**
- [x] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser (left to the user)

**Files:** `SharingPanel.jsx`, `ShareForm.jsx`, `PetProfile.jsx`, `OwnerDashboard.jsx`, `PetList.jsx`, `SharedPatients.jsx`, `styles.css`

## Task 4: Record panels follow the level

**Acceptance criteria:**
- [x] Add/Edit/Delete/Record next dose only with edit access (and owner-or-author where it applies)
- [x] Mark given / Mark done only with record-care access or more

**Verification:**
- [x] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser (left to the user)

**Files:** `CarePanel.jsx`, `MedicationsPanel.jsx`, `SymptomsPanel.jsx`, `WeightPanel.jsx`, `RemindersPanel.jsx`

## Task 5: Finish

- [x] All tests, check, build and `makemigrations --check` pass
- [x] `CLAUDE.md` updated (PET-21 done)
- [x] spec.md Success Criteria 1–7 checked; changes left uncommitted

## Final review fixes

- [x] A repeating reminder's next occurrence keeps its planner as `created_by` (marking done no longer hands over the series)
- [x] Find never offers admin (staff) accounts
- [x] Guard tests: RECORD refused on reminder edit/delete, symptom resolve, symptom file add/remove
- [x] Undo only shows while you can still record care
- [x] Level change in the Sharing list needs a Save click (keyboard focus kept, one request)
- [x] "My pets" heading when there is also a "Shared with me" group

# Tasks: Vet Access to the Medical File (PET-10) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/bin/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing summary --verbosity=1`
Frontend: `cd frontend && npm test && npm run build`
Commits: none by Claude; the user reviews and commits (`PET-10: …`).

## Task 1: `summary` app

**Acceptance criteria:**
- [ ] Active medicines, care overdue or due within 30 days (not replaced), open symptoms, newest 5 events
- [ ] Owner and vets with access 200; no access / revoked 404; signed out 401; read-only
- [ ] `summary` in INSTALLED_APPS, CI test list and CLAUDE.md commands

**Verification:**
- [ ] `test summary` and the full backend suite pass

**Files:** `backend/summary/*`, `backend/petpulse_core/{settings,urls}.py`, `.github/workflows/CICD.yml`, `CLAUDE.md`

## Task 2: `glance.js`

- [ ] `medLine`, `careLine`, `symptomLine` with tests; `npm test` passes

**Files:** `frontend/src/glance.js`, `frontend/src/glance.test.js`

## Task 3: Patient page in the vet portal

**Acceptance criteria:**
- [ ] Shared patients cards open the patient; Back to patients returns
- [ ] At a glance: four blocks with headings, text empty states, overdue in words, reloads after changes
- [ ] The owner's sections below, buttons by level

**Verification:**
- [ ] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser (left to the user)

**Files:** `AtAGlance.jsx`, `PetProfile.jsx`, `SharedPatients.jsx`, `VetDashboard.jsx`, `styles.css`

## Task 4: Finish

- [ ] All tests, check, build and `makemigrations --check` pass
- [ ] `CLAUDE.md` updated (PET-10 done)
- [ ] spec.md Success Criteria 1–5 checked; changes left uncommitted

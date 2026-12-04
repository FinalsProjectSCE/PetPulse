# Tasks: Vet Access (PET-16) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/bin/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing --verbosity=1`
Frontend: `cd frontend && npm test && npm run build`
Commits: none by Claude; the user reviews and commits (`PET-16: …`), with the migration in the same commit as the model.

## Task 1: `sharing` app — model, access rule, access endpoints

**Acceptance criteria:**
- [x] Owner finds a vet by exact email (trimmed, any case) and sees name + clinic; owner accounts and unknown emails get the same error
- [x] Owner grants VIEW or EDIT, lists, changes the level and revokes; several vets per pet, no duplicates (race included)
- [x] Access endpoints: vet with access 403, no access 404, signed out 401; lookup + grant throttled 100/hour
- [x] `accessible_pets` adds shared pets once each, with `my_access`; `can_edit` follows it
- [x] `sharing` added to INSTALLED_APPS, CI test list and CLAUDE.md commands

**Verification:**
- [x] `test sharing` and the full backend suite pass; one new migration

**Files:** `backend/sharing/*`, `backend/pets/access.py`, `backend/petpulse_core/{settings,urls}.py`, `.github/workflows/CICD.yml`, `CLAUDE.md`

## Task 2: Enforce access on every pet endpoint

**Acceptance criteria:**
- [x] VIEW vet reads every record type; any write (incl. dose mark, reminder done, file upload) → 403
- [x] EDIT vet adds records as their author; author rule unchanged
- [x] Vet without access → 404; vets never edit/delete/create pets or see owner-only lists
- [x] Revoke and downgrade apply on the next request
- [x] `/api/pets/` gives vets their shared pets with `my_access` and `owner_name`
- [x] Old "vets 403" tests updated; "PET-21" comments in tests → PET-16

**Verification:**
- [x] Full backend suite and `manage.py check` pass

**Files:** `backend/pets/{permissions,views,serializers}.py`, views + tests of `care`, `medications`, `symptoms`, `reminders`, `weights`, `medical_file`, `pets`; `backend/sharing/tests.py`

## Task 3: `vetAccess.js` helpers

- [x] `LEVELS`, `levelLabel`, `vetLabel` with tests; `npm test` passes

**Files:** `frontend/src/vetAccess.js`, `frontend/src/vetAccess.test.js`

## Task 4: Owner's Vet access panel

**Acceptance criteria:**
- [x] Shown only to the owner; empty state
- [x] Find → confirm name/clinic → level → Give access; field errors; success message
- [x] Change level from the list; Remove with a confirm dialog

**Verification:**
- [x] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser (left to the user)

**Files:** `frontend/src/components/VetAccessPanel.jsx`, `PetProfile.jsx`, `styles.css`

## Task 5: Vet portal Shared patients

**Acceptance criteria:**
- [x] Vet home lists shared pets with owner name and a text level badge; loading/error/empty states

**Verification:**
- [x] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser (left to the user)

**Files:** `frontend/src/components/SharedPatients.jsx`, `VetDashboard.jsx`

## Task 6: Finish

- [x] All tests, coverage, check, build and `makemigrations --check` pass
- [x] "PET-21" → "PET-16" for vet access in code, old specs and CLAUDE.md; CLAUDE.md updated (sharing app, new files, PET-16 done)
- [x] spec.md Success Criteria 1–8 checked; changes left uncommitted

## Final review fixes

- [x] Symptom files sent with `Cache-Control: private, no-cache` (revoked access never served from the browser cache)
- [x] A blank email never matches a vet
- [x] Medicines and reminders: owner or author can change/delete (ruling A); VIEW vets get 403 on PATCH/DELETE
- [x] Deferred minors: grant saved inside `transaction.atomic()`; email field's `aria-describedby` only points at a shown hint; Remove access and the level select disabled while saving; spec sketch matches the confirmation wording

# Tasks: View and Update Account Details (PET-20) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/bin/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights --verbosity=1`
Frontend: `cd frontend && npm test && npm run build`
Commits: none by Claude; the user reviews and commits (`PET-20: …`).

## Task 1: `PATCH /api/auth/me/` with validation, with tests

**Acceptance criteria:**
- [x] Owners update name and phone; vets also license and clinic; the response shows the saved values
- [x] Bad email, email used by another account (any letter case), bad phone, over-long name and a vet's empty license each give 400 on that field and save nothing
- [x] Changing the email needs the correct current password; afterwards sign-in works with the new email
- [x] `role`, `username`, `id` (and vet fields for owners) are ignored; signed out → 401

**Verification:**
- [x] `test accounts` passes; full backend suite passes; no migration

**Files:** `backend/accounts/serializers.py`, `backend/accounts/views.py`, `backend/accounts/tests.py`

## Task 2: `account.js` form helpers, with tests

**Acceptance criteria:**
- [x] Owner vs vet editable fields; only changed, trimmed fields are sent; password needed only when the email differs

**Verification:**
- [x] `npm test` passes

**Files:** `frontend/src/account.js`, `frontend/src/account.test.js`

## Task 3: Account details card in both dashboards

**Acceptance criteria:**
- [x] Owners and vets see their details in Account settings and can edit them
- [x] Field errors under each input; "Details saved." after success
- [x] Greeting, profile menu and vet home show the new values right after saving
- [x] Labels linked to inputs; works at 390 px (layout reuses the responsive card/pill styles; not checked in a browser by Claude)

**Verification:**
- [x] `npm test` and `npm run build` pass
- [ ] Checked by hand in the browser as owner and vet (left to the user)

**Files:** `frontend/src/components/AccountDetailsCard.jsx` (new), `OwnerDashboard.jsx`, `VetDashboard.jsx`, `App.jsx`, `styles.css`

## Task 4: Finish

- [x] All tests, check, build and `makemigrations --check` pass
- [x] `CLAUDE.md` updated (PET-20 done, new files)
- [x] spec.md Success Criteria 1–8 checked; changes left uncommitted

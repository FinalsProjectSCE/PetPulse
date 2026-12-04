# Implementation Plan: View and Update Account Details (PET-20) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax; progress is ticked in `todo.md`.

**Goal:** Owners and vets view and edit their own account details (email only with the current password) through `PATCH /api/auth/me/` and a shared Account details card.

**Architecture:** One new serializer (`ProfileUpdateSerializer`) and a `patch` method on the existing `CurrentUserView`, so the endpoint always acts on `request.user`. The frontend gets one shared card, pure form helpers in `account.js`, and an `onUserChanged` callback from `App` so the whole UI shows the saved values.

**Tech Stack:** Django 5.2 + DRF 3.18, React 18 + Vite 6, `node --test`. No new dependencies, no migration.

**Spec:** `docs/PET-20-profile-update/spec.md` (approved 2026-12-04). Tasks: `todo.md`.

## Global Constraints

- Editable: `first_name`, `last_name` (≤150, trimmed), `email` (≤254, unique ignoring case, needs `current_password` to change), `phone_number` (optional; regex `^[0-9+\-() ]{7,20}$` after trimming), vets only: `license_number` (≤64, not empty), `clinic_name` (≤150).
- Read-only always: `id`, `username`, `role`, `dashboard_route`. Owners: `license_number`, `clinic_name` read-only too.
- Messages exactly as in the spec's API section.
- Response = `UserSerializer` shape (same as GET).
- Python on this machine: `.venv/Scripts/python`. Commits: none by Claude.

## Architecture Decisions

- **`PATCH` on `/api/auth/me/`, not `/users/<id>/`.** No id in the URL means no way to target another account (AC5) and no extra ownership check.
- **A separate `ProfileUpdateSerializer`, response through `UserSerializer`.** Input rules (password for email, vet-only fields) stay apart from the read shape the whole app already uses.
- **Vet-only fields made read-only for owners in `__init__`** (from `instance.role`), so DRF ignores them, like it ignores `role`.
- **`current_password` checked in `validate()`** only when `email` differs from the stored value (exact string compare after trim).
- **Frontend sends only changed fields** (`changedFields`), so a vet saving their phone doesn't re-send the email and trip the password rule.

## Review Focus

1. Email changed only in letter case (`Noa@x.com` → `noa@x.com`) → counts as a change, needs the password, and must not fail the "used by another account" check against the user's own row. Test in Task 1.
2. A vet editing only the phone → no password asked, license untouched. Test in Task 1 (`test_vet_updates_clinic_without_password`) and Task 2 (`changedFields`).
3. Blank strings vs missing: PATCH `{"phone_number": ""}` clears the phone (allowed); `{"license_number": ""}` for a vet → 400. Test in Task 1.
4. After an email change, sign-in by the new email works (login looks up `email__iexact`). Test in Task 1.
5. Cancel in the card throws away edits and the password field; reopening Edit starts from the saved user. Handled in Task 3 (form state reset from `user` on Edit).

## Task 1: `PATCH /api/auth/me/` with validation and tests (AC2, AC3, AC5)

**Files:** Modify `backend/accounts/serializers.py`, `backend/accounts/views.py`, `backend/accounts/tests.py`.

**Interfaces — Produces:** `ProfileUpdateSerializer(instance=user, data=..., partial=True)`; `CurrentUserView.patch(request) -> Response(UserSerializer(user).data)`.

- [ ] **Step 1: Tests** in `US20ProfileUpdateTests(TestCase)` (owner `noa`, vet `dr_levi` with license `VET-123`, other user `dana@example.com`; `APIClient.force_authenticate`):
  - `test_ac1_view_details` — GET 200 with `email`, `phone_number`.
  - `test_ac2_ac4_owner_updates_name_and_phone` — PATCH `{"first_name": " Noa ", "phone_number": "+972 50-123-4567"}` → 200, body `first_name == "Noa"`, DB saved.
  - `test_ac3_invalid_fields_rejected_and_nothing_saved` — subTests, each 400 with the field key: email `"not-an-email"`, email `"DANA@example.com"` (with correct password), phone `"abc"`, phone `"123"`, `first_name` 151 chars; user unchanged.
  - `test_clearing_phone_is_allowed` — `{"phone_number": ""}` → 200, `""`.
  - `test_email_change_needs_current_password` — none → 400 `current_password`; wrong → 400 `current_password`; right → 200; then `POST /api/auth/login/` with the new email + password → 200.
  - `test_same_email_needs_no_password_but_case_change_does` — same email → 200; `NOA@example.com` without password → 400 `current_password`; with password → 200 (not "already used").
  - `test_vet_updates_clinic_without_password_and_cannot_blank_license` — `{"clinic_name": "Haifa Vet"}` → 200; `{"license_number": ""}` → 400 `license_number`.
  - `test_ac5_role_username_and_vet_fields_are_read_only` — owner sends `role=VETERINARIAN`, `username="hacker"`, `license_number="X"`, `id=999` → 200 and none changed.
  - `test_ac5_signed_out_gets_401` — PATCH without auth → 401.
- [ ] **Step 2: Run** `.venv/Scripts/python backend/manage.py test accounts` → new tests fail (PATCH 405).
- [ ] **Step 3: Implement** `ProfileUpdateSerializer` (ModelSerializer on `User`, fields = editable + `current_password` write-only `required=False`; `validate_<field>` methods for trim/phone/email; `validate()` for vet license and the password rule using `check_password`) and `CurrentUserView.patch`.
- [ ] **Step 4: Run** `test accounts` → PASS; full backend suite → PASS; `makemigrations --check --dry-run` → no changes.

## Task 2: `account.js` form helpers (AC2)

**Files:** Create `frontend/src/account.js`, `frontend/src/account.test.js`.

**Interfaces — Produces:**
- `editableFields(user) -> string[]` — `["first_name","last_name","email","phone_number"]` plus `["license_number","clinic_name"]` for `role === "VETERINARIAN"`.
- `formFrom(user) -> object` — those fields from the user (`null` → `""`).
- `changedFields(user, form) -> object` — trimmed values that differ from the user's.
- `needsPassword(user, form) -> boolean` — trimmed email differs from `user.email`.

- [ ] **Step 1: Tests** — owner vs vet field lists; `changedFields` returns only edited, trimmed fields (`" Noa "` unchanged when the user is `"Noa"`); `needsPassword` false for same email, true for case change.
- [ ] **Step 2:** `cd frontend && npm test` → FAIL. **Step 3:** implement. **Step 4:** `npm test` → PASS.

## Task 3: Account details card in both dashboards (AC1, AC4)

**Files:** Create `frontend/src/components/AccountDetailsCard.jsx`. Modify `OwnerDashboard.jsx` (replace the read-only "Your details" card), `VetDashboard.jsx` (settings tab: card above `ChangePasswordCard`), `App.jsx` (`onUserChanged={setUser}` on both dashboards), `styles.css` (only if needed).

**Interfaces — Consumes:** Task 2 helpers; `apiFetch("/auth/me/", { method: "PATCH", body })`; `err.fields` from `api.js`. **Props:** `AccountDetailsCard({ user, onUserChanged })`.

- [ ] **Step 1:** implement: view pills + "Edit details"; edit form from `formFrom(user)`; password input shown when `needsPassword`; submit `changedFields` (+ `current_password` when needed); nothing changed → back to view without a request; field errors from `err.fields[field]` under each input (`aria-describedby`); success → `onUserChanged(saved)`, view mode, "Details saved."
- [ ] **Step 2:** `npm test && npm run build` → PASS.
- [ ] **Step 3:** By hand: owner and vet edit details; greeting/profile menu update; field errors; 390 px.

## Task 4: Finish

- [ ] Full backend suite, `manage.py check`, `makemigrations --check --dry-run`, `npm test`, `npm run build` all pass.
- [ ] `CLAUDE.md`: PET-20 in completed work / roadmap, `CurrentUserView` PATCH, new files in the structure list.
- [ ] Tick `todo.md`; changes left uncommitted.

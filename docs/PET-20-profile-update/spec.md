# Spec: View and Update Account Details (PET-20) — V1

Status: implemented (2026-12-04)
Jira: PET-20 (US-20, FR19), Milestone 1 (PET-24)
Branch: `PET-20-US-20-עדכון-פרטי-המשתמש`
Builds on: PET-15 (registration, `/api/auth/me/`), PET-23 (roles), PET-22 (reset link goes to the account's email).

## Objective

A signed-in user (pet owner or veterinarian) can see their account details and correct the ones that may change, so the account stays accurate. Email can change too, but only with the current password, because the password-reset link is sent to that address.

User story (US-20): As a registered user, I want to view and update my personal details, so the information in my account stays correct and up to date.

| AC | Acceptance criterion | How V1 meets it |
|----|---------------------|-----------------|
| AC1 | The user can view their account details | "Your details" card in Account settings, for owners and (new) vets, from `GET /api/auth/me/` |
| AC2 | The user can update the editable details | Edit → form → Save: first/last name, email, phone; vets also license number and clinic. `PATCH /api/auth/me/` |
| AC3 | The system validates before saving | Server rules below; field-level messages under each input |
| AC4 | After a successful save the updated details are shown | The card returns to view mode with the saved values and "Details saved."; the greeting, profile menu and vet home update at once |
| AC5 | A user can update only their own account | The endpoint has no user id: it always changes the signed-in user. Signed out → 401 |

## Fields

| Field | Who can edit | Rules |
|-------|-------------|-------|
| `first_name`, `last_name` | everyone | trimmed; ≤ 150 characters; may be empty (as at registration) |
| `email` | everyone | valid email; ≤ 254; not used by another account (letter case ignored, like sign-in); stored as typed (trimmed). **Changing it needs `current_password`** |
| `phone_number` | everyone | optional; if given, 7–20 characters of digits, spaces, `+ - ( )`, with at least 7 digits |
| `license_number` | vets only | trimmed; ≤ 64; can't be empty (registration requires it for vets) |
| `clinic_name` | vets only | trimmed; ≤ 150; may be empty |
| `username`, `role`, `id` | nobody | read-only; sent values are ignored |

- For pet owners, `license_number` and `clinic_name` are read-only (ignored if sent).
- `current_password` is write-only and checked only when the email actually changes (same email in another letter case counts as a change; the exact same value does not).

## API

| Method | Path | Auth | Body | Success | Errors |
|--------|------|------|------|---------|--------|
| GET | `/api/auth/me/` | JWT | — | 200 user (unchanged) | 401 |
| PATCH | `/api/auth/me/` | JWT | any editable fields; `current_password` when changing email | 200 user, same shape as GET | 400 `{field: [message]}`; 401 |

Messages:
- Email taken: "Another account already uses this email."
- Password missing: "Enter your current password to change your email."
- Password wrong: "Current password is incorrect."
- Phone: "Enter a valid phone number: at least 7 digits; spaces and + - ( ) are allowed."
- Vet license empty: "Veterinarians must provide a license number."

## Frontend

- `AccountDetailsCard` (new, shared by both dashboards):
  - View mode: the details as info pills (owners: name, username, email, phone; vets also license and clinic) and an **Edit details** button.
  - Edit mode: labelled inputs (`htmlFor`/`id`), Save / Cancel. A "Current password" field appears only while the email differs from the saved one.
  - Field errors under each input; a general error above the form; "Details saved." after success, back in view mode.
- `OwnerDashboard`: the card replaces the read-only "Your details" card in Account settings.
- `VetDashboard`: Account settings shows the card above `ChangePasswordCard` (until now it showed only the password card).
- `App.jsx` passes `onUserChanged` to both dashboards; it sets the user state, so every place showing the name or email updates.
- `frontend/src/account.js` (pure, tested): `editableFields(user)`, `changedFields(user, form)`, `needsPassword(user, form)`.

## Project Structure

```
backend/accounts/serializers.py   ProfileUpdateSerializer
backend/accounts/views.py         CurrentUserView.patch
backend/accounts/tests.py         US20ProfileUpdateTests
frontend/src/account.js           pure form helpers (+ account.test.js)
frontend/src/components/AccountDetailsCard.jsx   new
frontend/src/components/OwnerDashboard.jsx       uses the card
frontend/src/components/VetDashboard.jsx         uses the card
frontend/src/App.jsx              onUserChanged
frontend/src/styles.css           only what the card needs
```

## Testing Strategy

`US20ProfileUpdateTests` in `backend/accounts/tests.py`:
- View: GET returns the details (AC1).
- Update name and phone: 200, saved, response shows the new values (AC2, AC4).
- Each validation error is a 400 on its field and nothing is saved: bad email, email used by another account (other letter case too), bad phone, vet with empty license, name over 150 (AC3).
- Email: no password → 400; wrong password → 400; right password → 200 and sign-in works with the new email; same email without password → 200.
- `role`, `username` and `id` sent → ignored; an owner sending `license_number` → ignored (AC5 and role safety).
- Signed out → 401 (AC5).

`account.test.js`: changed fields only, owner vs vet fields, password needed only when email differs.

By hand: owner and vet each edit their details; the name in the greeting/profile menu changes after save; field errors appear; 390 px width works.

## Boundaries

- **Always:** run backend tests and the frontend build before calling a task done; reference PET-20 in commit messages.
- **Ask first:** new dependencies; a database migration; changing registration or login behavior.
- **Never:** commit or push (the user commits); let a user change `role` or another user's account; return the password hash.

## Success Criteria

1. Owners and vets see their details in Account settings.
2. Editing name, phone (and vet license/clinic) saves and shows the new values at once, also in the greeting and profile menu.
3. Invalid input shows a message under the field and saves nothing.
4. Changing the email asks for the current password; with it, sign-in works with the new email.
5. Role and username can't be changed through the API; an owner can't set vet fields.
6. Signed-out requests get 401; there is no way to address another user's account.
7. All backend and frontend tests pass, the build passes, and no migration is created.
8. Registration, sign-in, password change/reset and role routing still work.

## Out of Scope (Deferred)

- **Changing the username.** It is the account's handle; sign-in also works by email.
- **Email verification** (confirm link to the new address). Needs real email delivery; the current-password check covers the takeover risk.
- **Profile photo.**
- **Phone validation at registration.** Registration (PET-15) still accepts any phone text; aligning it changes US-15 behavior.
- **Signing out other sessions after an email change.**

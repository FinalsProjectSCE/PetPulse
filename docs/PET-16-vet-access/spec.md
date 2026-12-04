# Spec: Vet Access to a Pet's Medical File (PET-16) — V1

Status: implemented (2026-12-04)
Jira: PET-16 (US-16, FR16), Milestone 3 (PET-26)
Branch: `PET-16-US-16-ניהול-הרשאות-וגישה-לתיק-הרפואי`
Builds on: `pets.access.accessible_pets` (the one access rule every pet app already uses).
Unblocks: PET-10 (vet views the medical file), PET-11, PET-14; PET-21 (caregivers) reuses the same table.

## Objective

Owners decide which vets or clinic staff can reach a pet's medical data. Access is given **per pet**, to **one vet account at a time**, at one of two levels, and can be changed or taken back at any moment. Taking it back works on the very next request. Every read and write of a pet's records checks the caller's access on the server (NFR01).

User story (US-16): As a pet owner, I want to control which veterinary professionals can access my pet's medical file, so that the medical information is available only to users with the right permission.

"Clinic staff" are VETERINARIAN accounts; a clinic is the `clinic_name` on that account, not a separate entity. Granting "to a clinic" means granting to a staff member's account.

## Acceptance Criteria

| AC | Acceptance criterion | How |
|----|---------------------|-----|
| AC1 | The owner can grant access to a vet or clinic staff | Pet page → **Vet access** → type the vet's email → **Find** shows "Dr. First Last · Clinic" → choose level → **Give access** |
| AC2 | A professional can view the file only after being granted access | `accessible_pets(user)` = own pets + pets shared with the user. Without a grant the pet answers 404 everywhere |
| AC3 | The owner can revoke access | **Remove** on the vet's row (confirm dialog) deletes the grant |
| AC4 | After revoking, the professional can't reach the file any more | Access is read from the database on every request; no tokens or caches carry it. Next request → 404 |
| AC5 | The system checks permission before viewing or updating medical info | One DRF permission on every record endpoint: any access → read; writing needs **edit** access |
| AC6 | A user can't view or change a pet they have no access to | No access → 404 (the pet's existence isn't revealed); view-only trying to write → 403 |

## Decisions (from the design discussion)

- **Per pet.** One grant = one pet + one vet. Sharing Rex says nothing about the owner's other pets.
- **Several vets per pet**, each with their own level. The same vet can't be added twice to one pet.
- **Two levels:** `VIEW` ("Can view") and `EDIT` ("Can view and edit"); the owner can change the level later.
- **Find by exact email, with a confirmation.** No name search, no vet directory: names aren't unique (wrong vet = data leak) and a search would expose every vet's details. The owner sees the vet's name and clinic before granting.
- **Revoke deletes the row** (no access history; not asked for).
- **Owner-only:** editing/deleting the pet profile, adding pets, managing access, the all-pets bell / due doses / Reminders tab.
- **Author rule unchanged** for care, symptoms and weights: a vet with edit access adds records and edits/deletes their own; nobody edits another person's record.
- **Medicines and reminders: owner or author** (decided after the final review). They had no author rule; now the owner can change or delete any of them and anyone else only what they added. Not plain author-only, because a repeating reminder's next copy is recorded under whoever marked it done, which would lock the owner out of their own schedule.

## Data

New app `sharing`, model `PetAccess` (migration `sharing/0001_initial`):

| Field | Type | Notes |
|-------|------|-------|
| `pet` | FK Pet, CASCADE, `related_name="access_grants"` | deleting the pet deletes its grants |
| `user` | FK User, CASCADE, `related_name="pet_access"` | the vet (named `user` so PET-21 caregivers fit) |
| `level` | Char(10), choices `VIEW` / `EDIT` | |
| `granted_by` | FK User, SET_NULL, null | the owner who granted it |
| `granted_at` | DateTime, auto_now_add | |

`UniqueConstraint(pet, user)`. Ordering: `granted_at`.

## Access rule (`pets/access.py`)

- `accessible_pets(user)` → own pets **plus** pets with a grant to `user`, each annotated with `weight_kg` (as today) and **`my_access`**: `"OWNER"`, `"EDIT"` or `"VIEW"`. No duplicate rows when a pet has several grants.
- `can_edit(pet) -> bool` → `pet.my_access in ("OWNER", "EDIT")` (the pet must come from `accessible_pets`).

## Permissions

| Caller | Pet records (care, medications + doses, symptoms + files, reminders + done, weights, medical file) | Pet profile `/api/pets/<id>/` | `/api/pets/` | Access endpoints | Bell / due doses / all reminders |
|---|---|---|---|---|---|
| Owner | read + write | read, edit, delete | list own, create | all | yes |
| Vet, EDIT | read + write (author rule applies) | read | list shared | 403 | 403 |
| Vet, VIEW | read; writes 403 | read | list shared | 403 | 403 |
| No access (other owner or vet) | 404 | 404 | — | 404 | — |
| Vet creating a pet | — | — | 403 | — | — |
| Signed out | 401 | 401 | 401 | 401 | 401 |

## API

### Access (owner of the pet only)

`GET /api/pets/<pet_id>/access/` → list, oldest first:
```json
[{ "id": 3, "vet_name": "Dr. David Cohen", "vet_email": "d.cohen@vet.co.il",
   "clinic_name": "Haifa Vet Center", "level": "EDIT", "granted_at": "2026-12-04T10:00:00Z" }]
```

`GET /api/pets/<pet_id>/access/lookup/?email=<email>` → `200 {"vet_name", "vet_email", "clinic_name"}` for a VETERINARIAN account (email trimmed, case-insensitive). Otherwise `400 {"email": ["No veterinarian account uses this email."]}` (same message for owner accounts and unknown emails).

`POST /api/pets/<pet_id>/access/` `{"email", "level"}` → `201` with the row above. Errors (400):
- `{"email": ["No veterinarian account uses this email."]}`
- `{"email": ["Dr. David Cohen already has access to Rex. Change their level in the list."]}` (also when two requests race: the unique constraint is caught)
- `{"level": [...]}` for a missing or unknown level

`PATCH /api/pets/<pet_id>/access/<id>/` `{"level"}` → 200. Only `level` changes; `email` is ignored.
`DELETE /api/pets/<pet_id>/access/<id>/` → 204.

Lookup and grant share a throttle scope `vet_lookup`, **100/hour per user** (both reveal whether an email is a vet; high enough for demos and rehearsals, low enough to stop a script guessing emails). Throttled → 429 "Too many lookups. Try again in an hour."

### Pets

`PetSerializer` gains read-only `my_access` and `owner_name` (owner's first + last name, else username). `GET /api/pets/` for a vet lists the pets shared with them.

## Frontend

- **`VetAccessPanel.jsx`**, a `RecordSection` ("Vet access") on the pet page, shown only when `pet.my_access === "OWNER"`:
  ```
  Vet access
    Dr. David Cohen · Haifa Vet Center    [Can view and edit ▾]  [Remove]
    Dr. Maya Levi · Carmel Animal Clinic  [Can view ▾]           [Remove]
    [+ Give a vet access]
      Vet's email [ ............ ] [Find]
      ✓ Dr. David Cohen · Haifa Vet Center
      Access: (•) Can view  ( ) Can view and edit
      [Give access] [Cancel]
  ```
  Empty state: "Only you can see <pet>'s records. Give a vet access to share them." Field errors under the email; success/error messages (NFR03). Remove asks "Remove Dr. Cohen's access to Rex? They won't be able to open Rex's records any more."
- **`SharedPatients.jsx`** in the vet portal's home tab: cards with pet name, species, owner name, a **Can view** / **Can view and edit** badge (text, NFR07). Empty: "No patients yet. Owners share a pet with you from its page." Not clickable yet (PET-10).
- **`vetAccess.js`** (pure, tested): `LEVELS` labels, `vetLabel(row)` → "Dr. David Cohen · Haifa Vet Center" (no clinic → just the name).

## Project Structure

```
backend/sharing/                 new app: models, serializers, views, urls, admin, tests, migrations/0001_initial.py
backend/pets/access.py           accessible_pets (+ shared, my_access), can_edit
backend/pets/permissions.py      CanUsePetRecords (records), PetProfilePermission (profile); IsPetOwner kept for owner-only lists
backend/pets/serializers.py      my_access, owner_name
backend/{care,medications,symptoms,reminders,weights,medical_file}/views.py   permission swap
backend/*/tests.py               "vets 403" tests become "vets without access 404"
backend/petpulse_core/settings.py, urls.py     INSTALLED_APPS, throttle rate, route
.github/workflows/CICD.yml, CLAUDE.md          test list + docs
frontend/src/vetAccess.js (+ test), components/VetAccessPanel.jsx, SharedPatients.jsx, PetProfile.jsx, VetDashboard.jsx
```

## Testing Strategy

- `sharing/tests.py`: grant/list/change/revoke; lookup; errors (not a vet, owner account, duplicate, bad level); owner-only (vet with access 403, others 404); throttle; grants deleted with the pet.
- `sharing/tests.py` access matrix, one test per row of the Permissions table, run against real endpoints (care list/create, medication dose mark, symptom file download, reminder done, medical file, weights, pet profile).
- Revocation: vet reads → owner revokes → same vet's next request 404 (AC4).
- `accessible_pets` returns each pet once when it has several grants.
- `vetAccess.test.js`: labels and `vetLabel`.

## Boundaries

- **Always:** every pet lookup through `accessible_pets`; run backend tests and the frontend build before calling a task done; reference PET-16 in commit messages.
- **Ask first:** new dependencies; changing the author rule.
- **Never:** commit or push (the user commits); trust a pet id or level without the server check; list vets to owners.

## Success Criteria

1. An owner grants a vet access to one pet by email after seeing the vet's name; other pets stay hidden from that vet.
2. A pet can have several vets with different levels; a duplicate is refused clearly.
3. A VIEW vet reads all the pet's records and gets 403 on any write; an EDIT vet can add records.
4. Changing the level or revoking applies on the next request; a revoked vet gets 404.
5. Vets can't edit/delete the pet, manage access, or see owner-only all-pets lists.
6. The vet portal lists shared patients with their level.
7. All backend and frontend tests pass, the build passes; the migration is committed with the model.
8. "PET-21" references to vet access in code, tests, docs and CLAUDE.md say PET-16.

## Out of Scope (Deferred)

- **The vet's view of the medical file and records** (PET-10). PET-16 only opens the API and lists patients.
- **Caregivers / family** (PET-21, same `PetAccess` table).
- **Access history / audit log**, expiring access, telling the vet by email.
- **Owner editing or deleting a record a vet wrote** (author rule unchanged).
- **A shared throttle cache** (e.g. Redis): counts live in Django's default in-memory cache, per server process and reset on restart. Fine locally; a multi-process deployment would need a shared cache.

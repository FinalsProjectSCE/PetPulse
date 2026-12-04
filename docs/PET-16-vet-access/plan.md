# Implementation Plan: Vet Access (PET-16) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Progress is ticked in `todo.md`.

**Goal:** Owners grant, change and revoke per-pet VIEW/EDIT access for vet accounts; every pet endpoint enforces it; vets see their shared patients.

**Architecture:** A new `sharing` app holds `PetAccess`. `pets/access.py` stays the one access rule: `accessible_pets` adds shared pets and annotates `my_access`; `can_edit(pet)` reads it. Two small DRF permissions in `pets/permissions.py` replace `IsPetOwner` on the per-pet endpoints. Frontend: one panel on the pet page, one card in the vet portal, one pure helper module.

**Tech Stack:** Django 5.2 + DRF, React 18, `node --test`. One migration, no new dependencies.

**Spec:** `docs/PET-16-vet-access/spec.md` (approved 2026-12-04). Tasks: `todo.md`.

## Global Constraints

- Levels: `VIEW` "Can view", `EDIT` "Can view and edit". `my_access` values: `"OWNER" | "EDIT" | "VIEW"`.
- No access → 404; VIEW writing → 403; vet on access endpoints with access → 403; vet creating a pet → 403.
- Messages: "No veterinarian account uses this email." · "<vet name> already has access to <pet>. Change their level in the list." · throttled: "Too many lookups. Try again in an hour."
- Vet name: "Dr. " + first + last, else "Dr. " + username. Owner name: first + last, else username.
- Throttle scope `vet_lookup` = `100/hour`, on lookup and create only. Tests `cache.clear()` in `setUp`.
- Python here: `.venv/Scripts/python`. Commits: none by Claude.

## Architecture Decisions

- **`my_access` is an annotation**, computed in the same query that loads the pet: `Case(When(owner=user → "OWNER"), default=Subquery(grant level for user))`. Permissions then need no extra query and can't disagree with the queryset.
- **Shared pets via `pk__in` subquery, not a join** (`Q(owner=user) | Q(pk__in=PetAccess…values("pet"))`), so a pet with three grants still appears once.
- **`CanUsePetRecords.has_permission`**: safe method → True; otherwise `can_edit(view.get_pet())`. `get_pet()` raises 404 first when there is no access, so 404 wins over 403. Every record viewset already has `get_pet()`; `MedicalFileView` gets one.
- **`PetProfilePermission`**: `create` → role PET_OWNER; safe → True; object writes → `obj.my_access == "OWNER"`.
- **`IsPetOwner` stays** on `AllRemindersView` and `DueDosesView` (owner-only all-pets lists).
- **Access endpoints check ownership through `accessible_pets`** (`my_access != "OWNER"` → 403), not by role, so PET-21 caregivers get 403 too without changes.
- **Duplicate grant race**: `IntegrityError` on save is turned into the same 400 as the serializer's duplicate check.

## Review Focus

1. A pet with 2+ grants listed twice to its owner (join duplication). Test in Task 1: owner lists pets → each once; vet sees the pet once.
2. A VIEW vet using a custom POST action (dose mark, reminder done, symptom file upload) slips past a per-method check. Tests in Task 2 hit those actions → 403.
3. A revoked vet still served from something cached on the view or in the token. Test in Task 2: GET 200 → delete grant → GET 404, same client.
4. Two quick "Give access" clicks → IntegrityError 500. Test in Task 1: patch the serializer's `save` to raise `IntegrityError` → 400 with the duplicate message.
5. Email typed with spaces / capitals (" D.Cohen@Vet.co.il ") not found. Test in Task 1 → found.

---

## Task 1: `sharing` app — model, access rule, access endpoints

**Files:**
- Create: `backend/sharing/{__init__,apps,models,serializers,views,urls,admin,tests}.py`, `backend/sharing/migrations/0001_initial.py`
- Modify: `backend/pets/access.py`, `backend/petpulse_core/settings.py` (INSTALLED_APPS, `vet_lookup` rate), `backend/petpulse_core/urls.py` (`api/pets/<int:pet_id>/access/` before `api/pets/`), `.github/workflows/CICD.yml` + `CLAUDE.md` commands (add `sharing`)

**Interfaces:**
- Produces: `sharing.models.PetAccess` (`Level.VIEW/EDIT`); `pets.access.accessible_pets(user) -> QuerySet[Pet]` with `.my_access`, `.weight_kg`; `pets.access.can_edit(pet) -> bool`; `pets.access.OWNER = "OWNER"`.

- [ ] **Step 1: Tests** (`sharing/tests.py`, class `US16AccessApiTests`, helpers `make_user`, `make_pet`, `access_url(pet_id)`, `access_detail_url(pet_id, id)`, `lookup_url(pet_id, email)`):
  - `test_ac1_owner_finds_vet_by_email` — lookup `" D.Cohen@Vet.co.il "` → 200 `{"vet_name": "Dr. David Cohen", "vet_email": "d.cohen@vet.co.il", "clinic_name": "Haifa Vet Center"}`.
  - `test_lookup_refuses_owner_accounts_and_unknown_emails` — both → 400, same `email` message.
  - `test_ac1_owner_grants_access_and_lists_it` — POST `{"email", "level": "VIEW"}` → 201 row shape; DB `granted_by == owner`; GET list → that row.
  - `test_several_vets_per_pet_and_no_duplicates` — two vets → 2 rows; same vet again → 400 duplicate message naming vet and pet.
  - `test_duplicate_race_is_a_400_not_a_500` — patch `serializer.save` to raise `IntegrityError` → 400 duplicate message.
  - `test_grant_validation` — missing/unknown level → 400 `level`; not a vet → 400 `email`.
  - `test_owner_changes_level_and_revokes` — PATCH `{"level": "EDIT", "email": "x@y"}` → 200, level EDIT, vet unchanged; DELETE → 204, row gone.
  - `test_access_endpoints_are_owner_only` — vet with access → 403 on list/lookup/POST/PATCH/DELETE; other owner and vet without access → 404; signed out → 401.
  - `test_lookup_and_grant_are_throttled` — 100 lookups OK, 101st → 429 with the message.
  - `test_grants_are_deleted_with_the_pet`.
  - Class `US16AccessRuleTests`: `test_shared_pet_listed_once_with_my_access` — pet with 2 grants: `accessible_pets(owner)` has it once with `my_access == "OWNER"`; `accessible_pets(vet1)` once with `"VIEW"`; `can_edit` True/False accordingly; a vet with no grant gets none.
- [ ] **Step 2: Run** `.venv/Scripts/python backend/manage.py test sharing` → fails (no app).
- [ ] **Step 3: Implement** the app (`makemigrations sharing`), `accessible_pets` / `can_edit`, `AccessSerializer` (write `email`, `level`; read `vet_name`, `vet_email`, `clinic_name`, `granted_at`; `validate_email` → vet `User` or the error; duplicate check in `validate` using the pet from context), `AccessViewSet` (`get_pet` via `accessible_pets`, then 403 unless OWNER; a `lookup` action; `get_throttles()` returns `ScopedRateThrottle` only for `create` and `lookup`, `throttle_scope = "vet_lookup"`, `throttled()` gives the friendly message; `perform_create` catches `IntegrityError`).
- [ ] **Step 4: Run** `test sharing` → PASS; full backend suite → PASS (nothing else changed behaviour yet; owners see the same pets).

## Task 2: Enforce access on every pet endpoint

**Files:** `backend/pets/permissions.py`, `backend/pets/views.py`, `backend/pets/serializers.py`, the views of `care`, `medications`, `symptoms`, `reminders`, `weights`, `medical_file`; their `tests.py`; `backend/sharing/tests.py`.

**Interfaces:**
- Consumes: `accessible_pets`, `can_edit`, `OWNER` (Task 1).
- Produces: `pets.permissions.CanUsePetRecords`, `pets.permissions.PetProfilePermission`; `PetSerializer` fields `my_access`, `owner_name` (read-only).

- [ ] **Step 1: Tests** in `sharing/tests.py`, class `US16EnforcementTests` (owner, `view_vet` with VIEW, `edit_vet` with EDIT, `stranger_vet`, one pet with a care record, a daily medication, a symptom with a photo, a due reminder):
  - `test_ac2_view_vet_reads_every_record_type` — 200 on pet detail, care, medications, symptoms, symptom file, reminders, weights, medical file.
  - `test_ac5_view_vet_cannot_write` — 403 on care POST, medication dose mark, symptom file upload, reminder done, weight POST.
  - `test_ac5_edit_vet_writes_records_as_author` — care POST 201 with `created_by == edit_vet`; PATCH the owner's record → 403 (author rule).
  - `test_ac6_vet_without_access_gets_404` — `stranger_vet` 404 on pet detail and a record list and a POST.
  - `test_vets_never_manage_the_pet` — `edit_vet` PATCH/DELETE pet → 403; vet POST `/api/pets/` → 403; vet `/api/reminders/` and due doses → 403.
  - `test_vet_lists_shared_pets_with_level_and_owner` — vet GET `/api/pets/` → only the shared pet, `my_access == "VIEW"`, `owner_name`.
  - `test_ac4_revoked_vet_loses_access_on_next_request` — GET care 200 → owner DELETEs grant → same client GET care 404.
  - `test_ac4_downgraded_vet_loses_write_on_next_request` — EDIT → PATCH to VIEW → care POST 403.
- [ ] **Step 2: Update the old "vets get 403" tests** in `pets`, `care`, `medications`, `symptoms`, `reminders`, `weights`, `medical_file`: a vet **without access** now gets 404 on per-pet endpoints and `[]` on `GET /api/pets/`; `/api/pets/` POST, `/api/reminders/` and due doses stay 403. Replace "PET-21" comments with "PET-16". Run → new tests fail, edited ones fail.
- [ ] **Step 3: Implement** the two permissions; `PetViewSet` uses `PetProfilePermission`; each record viewset and `MedicalFileView` (add `get_pet`) uses `CanUsePetRecords`; serializer fields (`owner_name` via `select_related("owner")` in `accessible_pets`).
- [ ] **Step 4: Run** full backend suite → PASS; `manage.py check`.

## Task 3: `vetAccess.js` helpers

**Files:** `frontend/src/vetAccess.js`, `frontend/src/vetAccess.test.js`.

**Produces:** `LEVELS = [{ value: "VIEW", label: "Can view" }, { value: "EDIT", label: "Can view and edit" }]`; `levelLabel(value) -> string`; `vetLabel({ vet_name, clinic_name }) -> string` ("Dr. David Cohen · Haifa Vet Center", or the name alone).

- [ ] Tests first (both labels, unknown level → the value itself, with/without clinic), see them fail, implement, `npm test` → PASS.

## Task 4: Owner's Vet access panel

**Files:** `frontend/src/components/VetAccessPanel.jsx` (new), `frontend/src/components/PetProfile.jsx`, `frontend/src/styles.css` (only if existing classes don't cover it).

- [ ] `RecordSection id="vet-access" title="Vet access"` rendered only when `pet.my_access === "OWNER"`. List rows: `vetLabel`, level `<select>` (PATCH on change, success message), **Remove** → confirm `<dialog>` → DELETE → reload. Empty state text from the spec.
- [ ] "Give a vet access" form: email + **Find** (lookup; error under the field) → confirmation line + level radios (default VIEW) → **Give access** (POST; field errors shown; success message; form closes, list reloads). Changing the email clears the confirmation.
- [ ] `npm test && npm run build` → PASS.

## Task 5: Vet portal Shared patients

**Files:** `frontend/src/components/SharedPatients.jsx` (new), `frontend/src/components/VetDashboard.jsx`.

- [ ] On the home tab, under the welcome card: loads `/api/pets/`; loading, error and empty states; one card per pet with `PetAvatar`, name, species label, "Owner: <owner_name>", level badge from `levelLabel`. Replace the "Patient files … arrive in a later release" sentence with one that fits.
- [ ] `npm test && npm run build` → PASS.

## Task 6: Finish

- [ ] Full backend suite, coverage, `manage.py check`, `makemigrations --check --dry-run`, `npm test`, `npm run build`.
- [ ] "PET-21" → "PET-16" for vet access in `pets/access.py`, older specs (PET-2/3/4/5/6/18/19) and `CLAUDE.md`; `CLAUDE.md` gains the `sharing` app, new frontend files and PET-16 in completed work.
- [ ] Tick `todo.md`; spec status → implemented. Changes left uncommitted.

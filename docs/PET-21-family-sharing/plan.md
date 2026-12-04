# Implementation Plan: Family & Caregiver Sharing (PET-21) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Progress is ticked in `todo.md`.

**Goal:** Owners share a pet with any account at VIEW / RECORD / EDIT; RECORD can only record care; caregivers see shared pets in their dashboard; the UI shows only allowed buttons.

**Architecture:** Extend PET-16. One new level on `PetAccess`; `CanUsePetRecords` reads a `care_actions` tuple from each viewset; `find_person` replaces `find_vet`. Frontend: `sharing.js` holds every label and access rule, used by a renamed Sharing panel, the pet page, the record panels and the dashboard.

**Tech Stack:** Django 5.2 + DRF, React 18, `node --test`. One migration (choices), no new dependencies.

**Spec:** `docs/PET-21-family-sharing/spec.md` (approved 2026-12-04). Tasks: `todo.md`.

## Global Constraints

- Levels: `VIEW` "Can view", `RECORD` "Can view and record care", `EDIT` "Can view and edit". `my_access`: `"OWNER" | "EDIT" | "RECORD" | "VIEW"`.
- Care actions: medications `mark_dose`, `undo_dose`; reminders `mark_done`. Nothing else.
- Messages: "No PetPulse account uses this email." · "That's your own account." · "<name> already has access to <pet>. Change their level in the list."
- Role labels: `VETERINARIAN` → "Vet", `PET_OWNER` → "Family & caregivers". `person_name`: vet "Dr. " + full name/username; others full name, else username.
- Python here: `.venv/Scripts/python`. Commits: none by Claude.

## Architecture Decisions

- **`care_actions` on the viewset** keeps the list next to the actions it names; the permission stays one class. Default `()` on viewsets that don't define it (`getattr(view, "care_actions", ())`).
- **Rename `vet_*` → `person_*`** in the API rather than keep vet names for non-vets; the only consumers are the PET-16 components being replaced in this story.
- **`mine` on medicines and reminders** mirrors care/symptoms/weights; Edit/Delete show when `isOwner(pet) || item.mine` (owner-or-author) and `canEdit(pet)`.
- **Access rules in one pure module (`sharing.js`)** so panels don't each re-implement level checks.

## Review Focus

1. RECORD user reaching a write through a non-care action on the same viewset (e.g. PATCH a medication, `reminders` create). Test in Task 1 → 403.
2. RECORD user undoing someone else's dose → still 403 (existing author rule). Test in Task 1.
3. A caregiver's bell/due-doses after revoke still listing the pet. Test in Task 1: `/api/reminders/?due=1` and due doses drop it.
4. A caregiver who is also an owner of other pets: dashboard groups must not mix (own pets stay in My pets). Task 3 via `my_access`; checked in `sharing.test.js` helpers and by hand.
5. Lookup of an inactive account → same "No PetPulse account" message. Test in Task 1.

---

## Task 1: Backend — RECORD level, care actions, find any person, `mine`

**Files:** `backend/sharing/{models,serializers,views,tests}.py`, new migration; `backend/pets/{access,permissions}.py`; `backend/medications/{views,serializers}.py`; `backend/reminders/{views,serializers}.py`; tests that assert old messages/fields.

**Produces:** `PetAccess.Level.RECORD`; `pets.access.can_record_care(pet) -> bool`; API fields `person_name`, `person_email`, `role`, `clinic_name`; `mine` on medication and reminder JSON.

- [ ] **Step 1: Tests** — class `US21CaregiverTests(SharingTestCase)` in `sharing/tests.py` (caregiver `dana` PET_OWNER, first/last "Dana Levi"; med, due reminder, care record on the pet):
  - `test_ac1_lookup_finds_any_account_with_role` — dana → `{"person_name": "Dana Levi", "person_email": "dana@example.com", "role": "PET_OWNER", "clinic_name": ""}`; vet → "Dr. David Cohen", role `VETERINARIAN`.
  - `test_lookup_refuses_own_unknown_and_inactive_accounts` — own email → "That's your own account."; unknown and inactive → "No PetPulse account uses this email."; POST own email → same error, nothing saved.
  - `test_ac1_owner_shares_at_record_level` — POST `{"email": "dana@…", "level": "RECORD"}` → 201, level RECORD.
  - `test_ac3_record_caregiver_records_care_only` — dose mark 201, own undo 204, reminder done 200 with `done.done_by` caregiver (AC4); care POST, care "record next" POST, medication PATCH, reminder POST, symptom POST, weight POST → 403.
  - `test_record_caregiver_cannot_undo_someone_elses_dose` → 403.
  - `test_view_level_cannot_record_care` — dose mark and reminder done → 403.
  - `test_caregiver_never_manages_pet_or_sharing` — pet PATCH/DELETE 403, access list 403.
  - `test_ac2_caregiver_sees_shared_pet_and_its_due_items` — `/api/pets/` includes it with `my_access` RECORD and `owner_name`; `/api/reminders/?due=1` and `/api/medications/due-doses/` include its items.
  - `test_ac6_revoked_caregiver_loses_everything_next_request` — after DELETE: pet 404, `/api/pets/` without it, due lists without it.
  - `test_mine_on_medicines_and_reminders` — owner sees `mine: true` on own; caregiver sees `false`.
- [ ] **Step 2: Update PET-16 tests** to `person_*` fields and the new not-found message. Run `test sharing` → new and edited tests fail.
- [ ] **Step 3: Implement** RECORD + `makemigrations sharing -n petaccess_record_level`; `can_record_care`; permission rule; `care_actions` on both viewsets; `find_person(email, owner)`; serializers' `person_*`/`role`; `mine`.
- [ ] **Step 4: Run** full backend suite → PASS; `manage.py check`.

## Task 2: `sharing.js`

**Files:** `frontend/src/sharing.js`, `frontend/src/sharing.test.js`; delete `vetAccess.js` and its test.

**Produces:** `LEVELS`, `levelLabel(v)`, `personLabel({person_name, clinic_name})`, `roleLabel(role)`, `isOwner(pet)`, `canEdit(pet)`, `canRecordCare(pet)`, `sharedBy(pet) -> "Shared by <owner_name>"`.

- [ ] Tests first (three labels in order; unknown level shown as is; person with/without clinic; both roles; `isOwner/canEdit/canRecordCare` for OWNER, EDIT, RECORD, VIEW; `sharedBy`), see them fail, implement, `npm test` → PASS.

## Task 3: Sharing panel, pet page, dashboard

**Files:** `SharingPanel.jsx`, `ShareForm.jsx` (new; delete `VetAccessPanel.jsx`, `VetAccessForm.jsx`), `PetProfile.jsx`, `OwnerDashboard.jsx`, `PetList.jsx`, `SharedPatients.jsx`, `styles.css`.

- [ ] Sharing panel/form: PET-16 behaviour with `person_*`, role tag, three levels, texts from the spec; `id="sharing"`.
- [ ] Pet page: Edit/Delete and SharingPanel only when `isOwner(pet)`; otherwise a line `sharedBy(pet) · levelLabel(pet.my_access)`.
- [ ] Dashboard: split `pets` by `isOwner`; own pets in the existing grid/empty state; if any shared, heading "Shared with me" + grid; cards of shared pets show `sharedBy(pet)`.
- [ ] SharedPatients imports from `sharing.js`.
- [ ] `npm test && npm run build` → PASS.

## Task 4: Record panels follow the level

**Files:** `CarePanel.jsx`, `MedicationsPanel.jsx`, `SymptomsPanel.jsx`, `WeightPanel.jsx`, `RemindersPanel.jsx`.

- [ ] Add / Record next dose: `canEdit(pet)`. Edit/Delete: `canEdit(pet)` and (`item.mine`, or for medicines/reminders `isOwner(pet) || item.mine`). Mark given / Mark done: `canRecordCare(pet)`. Undo: unchanged (`dose.mine`).
- [ ] `npm test && npm run build` → PASS.

## Task 5: Finish

- [ ] Full backend suite, `manage.py check`, `makemigrations --check --dry-run`, `npm test`, `npm run build`.
- [ ] `CLAUDE.md`: sharing entries (three levels, find_person), new/renamed frontend files, PET-21 done, PET-26 line. Tick `todo.md`; spec status → implemented. Changes left uncommitted.

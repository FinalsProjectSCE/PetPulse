# Spec: Sharing a Pet with Family or a Caregiver (PET-21) — V1

Status: implemented (2026-12-04)
Jira: PET-21 (US-21, FR20), Milestone 3 (PET-26)
Branch: `PET-21-US-21-שיתוף-חיית-המחמד-עם-בן-משפחה-או-מטפל-נוסף`
Builds on: PET-16 (`sharing` app, `PetAccess`, `accessible_pets` with `my_access`, `CanUsePetRecords`, owner-or-author on medicines and reminders), PET-18 (who and when on done reminders).

## Objective

Owners look after a pet together with family or a sitter. The owner shares one pet with another PetPulse account at one of three levels. The caregiver sees the pet in their own dashboard, gets its reminders, and, if allowed, records doses and treatments as done. Every action keeps who did it and when. The owner can take access back at any time; it ends on the next request.

User story (US-21): As a pet owner, I want to share my pet's profile with a family member or another caregiver, so we can manage its care together and follow what was done.

## Acceptance Criteria

| AC | Acceptance criterion | How |
|----|---------------------|-----|
| AC1 | The owner can grant access to another user | Pet page → **Sharing** → **Share <pet>** → exact email → **Find** shows who it is → level → **Share** |
| AC2 | The other user sees the pet's information according to their permission | `accessible_pets` already includes shared pets; the caregiver's dashboard lists them under **Shared with me**; the pet page shows only the buttons their level allows |
| AC3 | The owner can allow the other user to record medicines and treatments as done | New level **Can view and record care**: mark doses given, undo their own mark, mark reminders done; nothing else |
| AC4 | The system keeps who did each action and when | Already stored: `DoseLog.given_by/given_at`, `Reminder.done_by/done_at` (+ "already done by … at …"), `created_by` on every record. Caregivers' names show like anyone's |
| AC5 | The owner can revoke access at any time | **Remove** in the Sharing list (confirm dialog) |
| AC6 | After revoking, the other user can't reach the pet's information | Access read from the DB on every request (PET-16); next request → 404 and the pet leaves their dashboard |

## Decisions (from the design discussion)

- **Three levels, for vets and caregivers alike:**

  | Level | Reads | Marks doses / reminders done | Adds and edits records |
  |---|---|---|---|
  | `VIEW` "Can view" | ✓ | | |
  | `RECORD` "Can view and record care" (new) | ✓ | ✓ | |
  | `EDIT` "Can view and edit" | ✓ | ✓ | ✓ |

  "Record next dose" on a vaccination creates a care record, so it needs EDIT.
- **One Sharing section** replaces PET-16's Vet access section: one list (with a role tag), one form.
- **Find any account by exact email.** This reveals that an email belongs to some PetPulse account, which sharing with family needs; the PET-16 throttle (100/hour per user) still applies.
- **Owner-only stays owner-only:** pet edit/delete, Sharing. Checked through `my_access`, so a caregiver (a PET_OWNER account) gets 403 there.
- **A repeating reminder's next occurrence stays with whoever planned it** (decided after the final review): marking it done records `done_by` on the done one but doesn't make the series yours, so owner-or-author keeps protecting it.
- **Admin (staff) accounts are never offered** by Find.
- **Changing a level in the Sharing list takes a Save click**, so arrowing through the dropdown doesn't save every step.
- **Caregivers get the shared pets' reminders and due doses** in the Today strip, the bell and the Reminders tab (already true through `accessible_pets`).

## Data

`PetAccess.Level` gains `RECORD = "RECORD", "Can view and record care"` (migration `sharing/0002_…`, choices only). Existing grants keep their level.

## Permissions

`CanUsePetRecords.has_permission`:
- safe method → allowed (with access);
- `view.action in view.care_actions` → allowed for OWNER, EDIT, RECORD;
- any other write → OWNER or EDIT.

`care_actions`: `MedicationViewSet = ("mark_dose", "undo_dose")`, `ReminderViewSet = ("mark_done",)`; other viewsets `()`. Undo stays limited to your own mark (existing rule).

New helper `pets.access.can_record_care(pet) -> bool` (OWNER, EDIT, RECORD).

## API changes

`GET /api/pets/<id>/access/lookup/?email=` and access rows now return:
```json
{ "person_name": "Dana Levi", "person_email": "dana@gmail.com", "role": "PET_OWNER", "clinic_name": "" }
```
`person_name`: vets "Dr. " + full name (else username); others full name, else username. Access rows keep `id`, `level`, `granted_at`. The `vet_name` / `vet_email` fields are renamed (PET-16 UI updated with them).

Errors (400, field `email`): unknown or inactive → "No PetPulse account uses this email."; own email → "That's your own account."; duplicate → "<name> already has access to <pet>. Change their level in the list."

`MedicationSerializer` and `ReminderSerializer` gain read-only `mine` (`created_by == request.user`), so the UI can show Edit/Delete on them per the owner-or-author rule.

## Frontend

- **`sharing.js`** (replaces `vetAccess.js`, tested): `LEVELS` (three), `levelLabel`, `personLabel(row)` ("Dr. David Cohen · Haifa Vet Center", "Dana Levi"), `roleLabel(role)` ("Vet" / "Family & caregivers"), `isOwner(pet)`, `canEdit(pet)`, `canRecordCare(pet)`, `sharedBy(pet)` ("Shared by Noa").
- **`SharingPanel.jsx` / `ShareForm.jsx`** replace `VetAccessPanel` / `VetAccessForm`:
  ```
  Sharing
    Dr. David Cohen · Haifa Vet Center   Vet     [Can view and edit ▾]       [Remove]
    Dana Levi                            Family  [Can view and record care ▾] [Remove]
    [+ Share Rex]
      Email [ dana@gmail.com ] [Find]
      ✓ Dana Levi · Family & caregivers
      Access: (•) Can view  ( ) Can view and record care  ( ) Can view and edit
      [Share] [Cancel]
  ```
  Empty: "Only you can see Rex's records. Share them with your vet or family."
- **Pet page** (`PetProfile`): Edit / Delete / Sharing only for the owner; a "Shared by Noa · Can view and record care" line for others.
- **Panels** (Care, Medications, Symptoms, Weight, Reminders): Add / Edit / Delete / Record next dose only when `canEdit(pet)` (Edit/Delete still also need `mine` where it exists, or owner for medicines and reminders); Mark given / Mark done only when `canRecordCare(pet)`; Undo only for your own mark (existing).
- **Owner dashboard:** "My pets" grid as today, then a **Shared with me** heading with the shared pets' cards (each showing "Shared by Noa"). The Add-pet empty state only counts own pets.
- **Vet portal Shared patients:** uses `sharing.js` (three-level badge).

## Project Structure

```
backend/sharing/models.py, migrations/0002_*.py        RECORD level
backend/sharing/serializers.py, views.py, tests.py      find_person, person_* fields, role; PET-21 tests
backend/pets/access.py                                   can_record_care
backend/pets/permissions.py                              care_actions rule
backend/medications/{views,serializers}.py               care_actions, mine
backend/reminders/{views,serializers}.py                 care_actions, mine
frontend/src/sharing.js (+ test)                         replaces vetAccess.js (+ test)
frontend/src/components/SharingPanel.jsx, ShareForm.jsx  replace VetAccessPanel/Form
frontend/src/components/{PetProfile,OwnerDashboard,PetList,CarePanel,MedicationsPanel,SymptomsPanel,WeightPanel,RemindersPanel,SharedPatients}.jsx
CLAUDE.md                                                PET-21 done, files
```

## Testing Strategy

- `sharing/tests.py`, class `US21CaregiverTests`: lookup finds an owner account (role PET_OWNER, no "Dr."); own email refused; grant RECORD; RECORD caregiver: reads 200, marks a dose 201 and undoes it 204, marks a reminder done 200 with `done_by` = caregiver; adding/editing records, care "record next", weights, symptoms → 403; pet edit and Sharing → 403; caregiver's `/api/pets/`, `/api/reminders/?due=1` and due doses include the shared pet; after revoke all of these drop it / 404.
- PET-16 tests updated for `person_*` fields and the new messages; `mine` on medicines and reminders.
- `sharing.test.js`: three labels, `personLabel`, `roleLabel`, `canEdit` / `canRecordCare` / `isOwner` per level, `sharedBy`.

## Boundaries

- **Always:** every pet lookup through `accessible_pets`; run backend tests and the frontend build before calling a task done; reference PET-21 in commit messages.
- **Ask first:** new dependencies; changing which actions count as recording care.
- **Never:** commit or push (the user commits); rely on hidden buttons for security (the server checks every action).

## Success Criteria

1. An owner shares a pet with a family account by email after seeing who it is, at any of the three levels.
2. A "record care" caregiver marks doses and reminders done, and can't add or change records; their name and time appear on what they did.
3. A view-only person can't mark anything; an edit person can do everything except manage the pet and its sharing.
4. The caregiver sees shared pets under "Shared with me", with their reminders and due doses in the Today strip, bell and Reminders tab.
5. Revoking or downgrading applies on the next request.
6. The pet page shows each person only the buttons their level allows.
7. All backend and frontend tests pass, the build passes; the migration is committed with the model change.

## Out of Scope (Deferred)

- **Invites for people without an account** (email invite links).
- **Access that expires**, notifying the person they were given access.
- **A caregiver leaving a shared pet themselves** (only the owner removes access).
- **An activity feed**; who/when is shown on each record and in the medical file.

# Spec: Vet Access to the Medical File (PET-10) — V1

Status: implemented (2026-12-04)
Jira: PET-10 (US-10, FR11), Milestone 4 (PET-27)
Branch: `PET-10-US-10-גישה-לתיק-הרפואי-עבור-וטרינר-צוות-מרפאה`
Builds on: PET-16/PET-21 (sharing, levels, `accessible_pets`, pet page buttons by level), PET-2/19 (timeline), PET-3 (due status), PET-4 (active medicines), PET-6 (symptoms).

## Objective

A vet or clinic staff member opens the medical file of a pet whose owner shared it with them, sees what matters at a glance (active medicines, vaccinations needing attention, open symptoms, latest events) and then the full sections, so they can treat the pet based on its history. Without access they get nothing.

User story (US-10): As a vet or clinic staff member, I want access to a pet's medical file according to my permissions, so I can see the relevant information and give care based on its medical history.

## Acceptance Criteria

| AC | Acceptance criterion | How |
|----|---------------------|-----|
| AC1 | Vets reach only files they were given access to | Every endpoint, including the new summary, loads the pet through `accessible_pets` (PET-16) |
| AC2 | They can see the pet's details, history, vaccinations, medicines, treatments, symptoms and documents | Patient page: hero (details, owner, level) + **At a glance** + the same sections as the owner's page (medical file timeline, weight, vaccinations & treatments, medicines, symptoms, reminders). **Documents arrive with PET-7** and join the timeline then |
| AC3 | Medical information is shown in an organised, accessible way | At a glance groups the four things a vet checks first; each block has a heading and a text empty state; overdue is written, not only coloured (NFR07); desktop-first two-column layout that stacks on narrow screens (NFR05) |
| AC4 | A professional without the right permission can't reach the file | No access → 404 on the summary and every section; buttons follow the level (PET-21) and the server checks every action |
| AC5 | The owner controls access through the permission mechanism | PET-16/21 Sharing; removing access → the next request answers 404 and the patient leaves Shared patients |

## Decisions (from the design discussion)

- **B: a clinical summary on top, then the existing sections.**
- **A summary endpoint on the server** (`build_summary(pet, today)`), one request, rules tested in one place, reusable by PET-9 (summary + PDF).
- **Vets only** for now; owners keep the Today strip and pet cards.
- **Reuse the owner's pet page**: `PetProfile` gains a `backLabel` and renders its `children` (the At a glance card) between the hero and the sections. For a vet it already hides Edit/Delete/Sharing and shows "Shared by … · level" (PET-21). No separate patient page component.
- Pet details come from the pet the Shared patients list already loaded; the summary holds only the four lists.

## API

`GET /api/pets/<pet_id>/summary/` — read-only; anyone with access to the pet (owner too); no access → 404, signed out → 401.

```json
{
  "active_medications": [{ "id": 4, "name": "Carprofen", "dosage": "1 tablet", "frequency": "DAILY", "dose_times": ["08:00"], "end_date": "2026-12-20" }],
  "care_attention": [{ "id": 9, "name": "Rabies", "category": "VACCINE", "next_due": "2026-11-30", "due_status": "OVERDUE" }],
  "open_symptoms": [{ "id": 2, "description": "Limping", "severity": "MODERATE", "occurred_at": "2026-12-01T10:00:00Z" }],
  "recent_events": [ /* the newest 5 timeline events, same shape as /medical-file/ */ ]
}
```

Rules:
- **active_medications**: `Medication.is_active_on(today)` (started, not ended), by name.
- **care_attention**: `due_status` OVERDUE or DUE_SOON, not replaced by a later dose (`care/status.py`); overdue first, then soonest `next_due`.
- **open_symptoms**: status ONGOING, newest first.
- **recent_events**: `build_timeline(pet, today)[:5]`.

## Frontend

- **`AtAGlance.jsx`**: a card titled "At a glance" with four blocks: Active medicines · Vaccinations & treatments due · Open symptoms · Latest in the file. Empty texts: "No active medicines." · "Nothing overdue or due in the next 30 days." · "No open symptoms." · "Nothing recorded yet." Loading and error states. Each item can jump to its section (`#<section>-section`, existing RecordSection links).
- **`glance.js`** (pure, tested): `careLine(item)` → "Rabies · overdue since 30/11/2026" / "Rabies · due 12/12/2026"; `medLine(med)` → "Carprofen · 1 tablet · daily at 08:00" / "… · as needed"; `symptomLine(s)` → "Limping · moderate · since 01/12/2026".
- **`SharedPatients.jsx`**: cards become buttons (`onOpen(pet)`).
- **`VetDashboard.jsx`**: home tab shows the list or the patient (`PetProfile` with `backLabel="Back to patients"`, `<AtAGlance pet={pet} />` inside); `onPetChanged` keeps the hero in step after a weight change.
- **`PetProfile.jsx`**: `backLabel` (default "Back to my pets") and `children`.

## Project Structure

```
backend/summary/                 new app: summary.py (build_summary), views.py, urls.py, tests.py, apps.py
backend/petpulse_core/{settings,urls}.py, .github/workflows/CICD.yml, CLAUDE.md   app registration + test lists
frontend/src/glance.js (+ test)
frontend/src/components/AtAGlance.jsx (new), PetProfile.jsx, SharedPatients.jsx, VetDashboard.jsx, styles.css
```

## Testing Strategy

- `summary/tests.py`: `build_summary` with a fixed `today` — ended and future medicines excluded; replaced and up-to-date care excluded, overdue before due-soon; resolved symptoms excluded; at most 5 events, newest first. API: owner 200, vet with VIEW 200, vet without access 404, after revoke 404, signed out 401, write methods 405.
- `glance.test.js`: each line helper, including as-needed medicines and missing optional fields.

## Boundaries

- **Always:** load the pet through `accessible_pets`; run backend tests and the frontend build before calling a task done; reference PET-10 in commit messages.
- **Ask first:** new dependencies; showing the summary to owners.
- **Never:** commit or push (the user commits); duplicate the care/medicine/timeline rules instead of reusing them.

## Success Criteria

1. A vet clicks a shared patient and sees At a glance plus every section, with buttons matching their level.
2. The summary lists only active medicines, care overdue or due within 30 days, open symptoms and the newest 5 events.
3. A vet without access, or after access is removed, gets 404 and the patient disappears from Shared patients.
4. Every block has a heading and a text empty state; overdue is written in words.
5. All backend and frontend tests pass, the build passes; the new app is in INSTALLED_APPS, CI and the CLAUDE.md commands.

## Out of Scope (Deferred)

- **Medical documents** (PET-7), **vet visit notes / prescriptions** (PET-11), **PDF/export** (PET-9).
- **A summary for owners.**
- **Searching or filtering patients** in the vet portal.

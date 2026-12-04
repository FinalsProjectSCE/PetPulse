# Implementation Plan: Vet Access to the Medical File (PET-10) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Progress is ticked in `todo.md`.

**Goal:** Vets open a shared patient from the portal and see an At a glance summary plus the full pet sections.

**Architecture:** New read-only `summary` app: a pure `build_summary(pet, today)` that reuses the medicine, care-status and timeline rules, behind `GET /api/pets/<id>/summary/`. Frontend reuses `PetProfile` (new `backLabel` + `children`) with an `AtAGlance` card inside, opened from clickable Shared patients cards.

**Tech Stack:** Django 5.2 + DRF, React 18, `node --test`. No migration, no new dependencies.

**Spec:** `docs/PET-10-vet-medical-file/spec.md` (approved 2026-12-04). Tasks: `todo.md`.

## Global Constraints

- Summary keys: `active_medications`, `care_attention`, `open_symptoms`, `recent_events`; at most 5 events.
- Medicine fields: `id, name, dosage, frequency, dose_times, end_date`. Care: `id, name, category, next_due, due_status`. Symptom: `id, description, severity, occurred_at`.
- Empty texts: "No active medicines." · "Nothing overdue or due in the next 30 days." · "No open symptoms." · "Nothing recorded yet."
- Dates shown dd/mm/yyyy via `showDate`. Python here: `.venv/Scripts/python`. Commits: none by Claude.

## Architecture Decisions

- **`build_summary` is a plain function** (no serializer classes for four small lists); the view only loads the pet and returns it.
- **Care attention computes `replaced_ids` over all the pet's records** (same as `CareViewSet`), so a newer dose hides the older overdue one.
- **No pet block in the summary**: the vet portal already holds the pet object from `/api/pets/`.
- **`PetProfile` gets two props** instead of a new page, so the vet sees exactly the owner's sections and PET-21's level rules.

## Review Focus

1. A medicine that starts tomorrow or ended yesterday appearing as active. Test in Task 1.
2. An overdue vaccination already renewed by a later dose still listed. Test in Task 1.
3. A vet with VIEW seeing action buttons in the reused sections. Covered by PET-21 helpers; checked by hand in Task 3.
4. The summary not refreshing after a vet with EDIT adds a record. Task 3: AtAGlance reloads on `onRecordsChanged(pet.id)`.
5. Time zones: "today" must be the local date (`timezone.localdate()`), not UTC. Task 1 passes `today` explicitly in tests.

---

## Task 1: `summary` app

**Files:** create `backend/summary/{__init__,apps,summary,views,urls,tests}.py`; modify `backend/petpulse_core/{settings,urls}.py`, `.github/workflows/CICD.yml`, `CLAUDE.md` commands.

**Produces:** `summary.summary.build_summary(pet, today: date) -> dict`; `GET /api/pets/<pet_id>/summary/`.

- [ ] **Step 1: Tests** (`US10SummaryTests` with a fixed `today`, `US10SummaryAccessTests`):
  - `test_active_medicines_only` — running, ended yesterday, starting tomorrow, no end date → only running + no end date, by name.
  - `test_care_needing_attention_only` — overdue, due in 10 days, due in 60 days, overdue but replaced by a later dose, no next_due → overdue then due-soon.
  - `test_open_symptoms_only_newest_first` — ongoing ×2, resolved → the two ongoing, newest first.
  - `test_recent_events_are_the_newest_five` — 7 records → 5, equal to `build_timeline(pet, today)[:5]`.
  - `test_empty_pet` — all four lists empty.
  - `test_access` — owner 200; VIEW vet 200; vet without access 404; after deleting the grant 404; signed out 401; POST 405.
- [ ] **Step 2: Run** `test summary` → fails (no app).
- [ ] **Step 3: Implement** app, `build_summary`, `SummaryView(APIView)` with `IsAuthenticated` + `get_object_or_404(accessible_pets(user), pk=pet_id)`; route `api/pets/<int:pet_id>/summary/`; add `summary` to INSTALLED_APPS, CI test list, CLAUDE.md commands.
- [ ] **Step 4: Run** full backend suite → PASS; `manage.py check`.

## Task 2: `glance.js`

**Files:** `frontend/src/glance.js`, `frontend/src/glance.test.js`.

**Produces:** `medLine(med) -> string`, `careLine(item) -> string`, `symptomLine(symptom) -> string`.

- [ ] Tests first: `medLine` daily with two times ("Carprofen · 1 tablet · daily at 08:00, 20:00"), as needed ("… · as needed"), weekly/other frequency label; `careLine` overdue ("Rabies · overdue since 30/11/2026") and due soon ("Rabies · due 12/12/2026"); `symptomLine` ("Limping · moderate · since 01/12/2026", local date). See them fail, implement, `npm test` → PASS.

## Task 3: Patient page in the vet portal

**Files:** `AtAGlance.jsx` (new), `PetProfile.jsx`, `SharedPatients.jsx`, `VetDashboard.jsx`, `styles.css`.

- [ ] `PetProfile`: `backLabel = "Back to my pets"`, render `children` after the hero.
- [ ] `AtAGlance`: loads `/pets/<id>/summary/`, reloads on `onRecordsChanged(pet.id)`; four blocks with headings, lines from `glance.js`, empty texts, loading/error; event rows show date + title; items link to `#<section>-section`.
- [ ] `SharedPatients`: card → `<button>` calling `onOpen(pet)`; VetDashboard keeps `openPet` state; patient view = `PetProfile` (`backLabel="Back to patients"`, `onBack`, `onPetChanged`) with `<AtAGlance>`; tabs reset to the list.
- [ ] Two-column grid for the four blocks ≥ 900 px, one column below.
- [ ] `npm test && npm run build` → PASS.

## Task 4: Finish

- [ ] Full backend suite, `manage.py check`, `makemigrations --check --dry-run`, `npm test`, `npm run build`.
- [ ] `CLAUDE.md`: summary app, new frontend files, PET-10 done, PET-27 line. Tick `todo.md`; spec status → implemented. Changes left uncommitted.

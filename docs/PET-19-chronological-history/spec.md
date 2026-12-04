# Spec: Chronological Medical History (PET-19) — V1

Status: approved (2026-12-01)
Jira: PET-19 (US-19), Milestone 2 (PET-25)
Branch: `PET-19-US-19-צפייה-בהיסטוריה-רפואית-כרונולוגית`
Builds on: PET-2 (medical file timeline, `/api/pets/<id>/medical-file/`), PET-3, PET-4, PET-6 (the record endpoints).
Related: vet visits (own story) and PET-7 (documents) add event sources; PET-16 (sharing) opens the history to vets.

## Objective

PET-2 already shows every medical event of a pet on one timeline. US-19 makes that timeline a history you can read: open any event to see all of its details in a dialog, read it oldest-first or newest-first, filter it by every event type, and see it update the moment a record changes.

User story (US-19): As a pet owner or an authorised vet, I want to see the pet's medical events in chronological order, so I can quickly understand its medical history.

| AC | Acceptance criterion | How V1 meets it |
|----|---------------------|-----------------|
| AC1 | Show medical events by date | Done in PET-2 (by month, by date and time). **New:** "Newest first" / "Oldest first" dropdown |
| AC2 | Can include vaccinations, treatments, medications, visits, symptoms and documents | Vaccinations, treatments, medications, symptoms (PET-2). **Visits** come with their own story and **documents** with PET-7: each adds one source to `medical_file/timeline.py` |
| AC3 | Each event shows basic info: type, date, description | Done in PET-2: type badge, date (and time), title and one detail line |
| AC4 | Open an event to see more details | **New:** clicking an event (card or its arrow) opens a details dialog with all its details (below), plus a link to edit it in its section |
| AC5 | The history updates when new medical information is added | **New:** saving, deleting or resolving a record in any section reloads the open file at once |
| AC6 | Access follows the user's permissions | Every request loads the pet through `accessible_pets(user)`. **Vets: PET-16**; until then vets get 403 |

## Event details (AC4)

The details come from the record's existing endpoint (no new backend code, no second copy of the rules):

| Event type | Endpoint | Shown |
|-----------|----------|-------|
| Vaccine / Treatment | `GET /api/pets/<id>/care/<record_id>/` | type, date given, next due + status, given by, notes, written by |
| Medication | `GET /api/pets/<id>/medications/<record_id>/` | dosage, schedule, start – end (or ongoing), notes |
| Symptom | `GET /api/pets/<id>/symptoms/<record_id>/` | date and time, severity, status, notes, photos and video, written by |

- The dialog is titled "<Type> details", shows the type badge, the status and the name, then the rows; symptom files appear under "Attachments" (photos open full size, videos play).
- Close button or Esc closes it; focus returns to the event.
- The details are fetched when the event opens (not for the whole list), so the file stays one light request.
- A record deleted since the file loaded answers 404: the details say "This record was deleted" and the file reloads.
- "Edit in Vaccinations & treatments" (or Medications / Symptoms) links to the section, as the whole event did in PET-2.

## Order (AC1)

A "Newest first" / "Oldest first" dropdown at the end of the filter row. Default newest first. The order is reversed on screen; month headings follow the order.

## Filters and page layout

- Filters: All, Vaccines, Treatments, Medications, Vet visits, Symptoms, Documents (default All; the chosen one is dark green with light text). Vet visits and Documents show an empty message until their stories add those sources (types `VET_VISIT`, `DOCUMENT`; badge tones already defined).
- Badge tones (soft): treatment green, vaccine cobalt tint, medication amber, symptom pink-red, vet visit lilac, document light blue.
- The pet page drops the jump-link bar and the "Coming soon" line; the Medical file accordion sits right under the pet card, followed by the Vaccinations & treatments, Medications, Symptoms and Reminders accordions.

## Live updates (AC5)

`frontend/src/recordsChanged.js`: `notifyRecordsChanged(petId)` sends a browser event; `onRecordsChanged(petId, callback)` listens to it. The care, medications and symptoms sections notify after a save, a delete or a status change; the medical file listens while it is open and reloads. Marking a daily dose does not notify (doses are not in the file).

## API

No backend changes. The record endpoints already answer 404 for a pet the user can't access, 403 for vets and 401 when signed out.

## Project Structure

```
frontend/src/recordsChanged.js               notify / listen (tested in recordsChanged.test.js)
frontend/src/components/MedicalFilePanel.jsx  filters, order dropdown, details dialog, live reload
frontend/src/components/FileEventDetails.jsx  fetch one record and show its details
frontend/src/components/{Care,Medications,Symptoms}Panel.jsx  notify after changes
frontend/src/components/PetProfile.jsx       jump links and "Coming soon" removed
frontend/src/styles.css                      dialog, dropdown and badge styles
```

## Testing Strategy

- `node --test`: `recordsChanged` (only the same pet's listeners fire, unsubscribe works); month grouping in oldest-first order.
- Backend: the existing medical-file and record tests (access 404 / 403 / 401) still pass; no new backend code.
- By hand: open each event type, symptom photos show, order toggle, add / edit / delete in a section while the file is open, desktop and 390 px, keyboard.

## Boundaries

- **Always:** run backend tests and the build before calling a task done; PET-19 in commit messages.
- **Ask first:** backend changes; new dependencies.
- **Never:** commit or push without being asked.

## Success Criteria

1. Clicking any event opens a dialog with all of its details; Close or Esc closes it.
2. Symptom details show the record's photos and video.
3. The order dropdown switches newest-first and oldest-first, month headings included.
4. Adding, editing, deleting or resolving a record in a section updates the open file without reopening it.
5. Vets still get 403, other owners 404 (unchanged).
6. All tests pass and the build passes.

## Out of Scope (Deferred)

- **Vet visits and documents** as events: their own story and PET-7.
- **Vet access** (AC6): PET-16.
- **Search or date-range filter.**
- **Editing inside the file:** editing stays in each section.

## Resolved Questions

1. Details: first expanded in place, then (owner request, 2026-12-04) a dialog; fetched from the record's own endpoint.
2. Order: newest-first / oldest-first dropdown.
3. Updates: live, through a browser event between sections.
4. Vet access: PET-16.

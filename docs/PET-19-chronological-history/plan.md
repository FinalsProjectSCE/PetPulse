# Implementation Plan: Chronological Medical History (PET-19) — V1

Source spec: `spec.md`
Task list: `todo.md`. Jira tracks the story as a whole (PET-19).

## Overview

Frontend-only story on top of PET-2's medical file: expandable event details (fetched from each record's endpoint), a newest/oldest toggle, and live reload when any section changes a record.

## Dependency Graph

```
recordsChanged.js  (notify / listen, per pet)
  ├── Care / Medications / Symptoms panels  → notify after save, delete, resolve
  └── MedicalFilePanel                       → listens while open, reloads
        └── FileEventDetails                 → GET the record's own endpoint
```

## Architecture Decisions

- **No backend change.** The record endpoints already return every detail and already enforce access; a details endpoint in `medical_file` would copy their serializers.
- **Details fetched per event, on open.** Keeps the timeline response small; one request when the user asks for more.
- **A browser `CustomEvent` for live updates.** The sections don't know about the file and the file doesn't know about the sections; a tiny module in between, easy to test, no shared React state or context.
- **Order reversed on screen.** The server keeps one order (newest first); reversing a list is a display choice.

## Task List

### Phase 1
- [x] Task 1: `recordsChanged.js` + test; the three panels notify after changes
- [x] Task 2: `FileEventDetails.jsx` (care, medication, symptom details; deleted record)
- [x] Task 3: `MedicalFilePanel`: one open event, order toggle, live reload; styles

### Checkpoint
- [x] `npm test`, build, backend tests pass
- [x] By hand: every event type opens; order dropdown; live update; desktop and 390 px; keyboard

### Phase 2: Finish
- [x] Task 4: CLAUDE.md structure + completed work, todo ticked

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| A section forgets to notify | Med | One helper per panel, called from the same place as its own reload |
| The details show a deleted record | Low | 404 → "This record was deleted" and the file reloads |
| Several reloads in a row (e.g. a symptom with 3 file uploads) | Low | Only one notify, after the whole save |

## Open Questions

None. Resolved in spec.md.

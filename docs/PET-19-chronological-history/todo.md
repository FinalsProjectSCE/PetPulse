# Todo: Chronological Medical History (PET-19)

Spec: `spec.md` · Plan: `plan.md`

## Phase 1
- [x] `recordsChanged.js`: `notifyRecordsChanged(petId)`, `onRecordsChanged(petId, cb)` + `recordsChanged.test.js`
- [x] Care, Medications, Symptoms panels notify after save, delete and resolve / reopen
- [x] `FileEventDetails.jsx`: care, medication and symptom details (with photos/video); 404 → "deleted" (`api.js` errors now carry `status`)
- [x] `MedicalFilePanel.jsx`: events open in place (one at a time), "Edit in …" link, newest/oldest toggle, live reload while open
- [x] Styles: open event, details list, 390 px
- [x] Owner layout request: details in a dialog, order dropdown, Vet visits + Documents filters, new badge tones, jump links and "Coming soon" removed
- [x] Checkpoint: `npm test` ✓ (30), build ✓, backend tests ✓ (138), manual run ✓ (owner, 2026-12-04)

## Phase 2: Finish
- [x] CLAUDE.md: repository structure + completed work
- [x] All success criteria checked; left for the user to commit (`PET-19: …`)

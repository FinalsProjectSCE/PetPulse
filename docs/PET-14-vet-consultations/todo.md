# Tasks: Consultations with a Vet (PET-14) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/Scripts/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing summary visits documents consultations --verbosity=1`
Frontend: `npm --prefix frontend test && npm --prefix frontend run build`
Commits: none by Claude; the user reviews and commits (`PET-14: …`).

## Task 1: Start and read threads

- [x] Owner starts a thread with a vet the pet is shared with: subject + first message (+ up to 5 of the pet's documents) saved together
- [x] Wrong vet, another pet's document, too many documents, blank subject/question refused with the spec's messages; nothing saved
- [x] Only the owner starts (family with edit access 403)
- [x] Sharing list returns `user_id`
- [x] `consultations` in INSTALLED_APPS, URLs, CI test list and CLAUDE.md commands; migration added

## Task 2: Replies and status

- [x] Vet reply → Answered, owner reply → Waiting for the vet; empty reply refused
- [x] Owner closes / reopens; replies refused while closed; vet can't close
- [x] Deleted vet account and deleted documents handled

## Task 3: Privacy and inbox

- [x] Only the owner and that thread's vet see it (others 404); revoked vet loses it at once
- [x] `/api/consultations/` inbox, waiting first, `?waiting=1`
- [x] Nothing in the medical file timeline or At a glance

## Task 4: Frontend helpers

- [x] `lib/consultations.js` + tests; `hooks/usePolling.js`

## Task 5: Consultations tab

- [x] Tab for owner and vets only; thread list, new consultation form, thread view with replies, document chips, close/reopen
- [x] Refreshes every 30 s

## Task 6: Vet inbox

- [x] Consultations in the vet portal sidebar with waiting count; inbox with thread view and "Open patient"

## Task 7: Docs and final checks

- [x] CLAUDE.md updated; spec status implemented
- [x] Full backend suite, npm test, build, check pass
- [x] Final review done; deferred minors listed below
- [x] Review fix: no replies to a vet who can no longer read the thread (access revoked or account deactivated); deactivated vets can't be chosen; `vet_has_access` in the API and a reason line in the thread

## Deferred minors

- The pet's thread list prefetches every message, though the list doesn't show them (extra work on each 30 s poll).
- "Open {pet}'s chart" does nothing for a pet shared after the vet's dashboard loaded (the patients list loads once).
- An open thread keeps polling while the owner is on another tab of the pet page.
- The pet's Consultations list shows nothing while loading (no "Loading…").
- Focus isn't moved to the thread heading on open, or back to the card on return.
- The sidebar waiting count's `aria-label` sits on a `<span>`; screen readers may read only the number.
- A slow poll can briefly overwrite a just-sent reply until the next poll.
- The documents error in the new-consultation form isn't linked to the picker with `aria-describedby`.
- The vet inbox reuses the `.ppp-consult-*` card styles from `pet-profile.css`, a shared `ui/` card across page prefixes.

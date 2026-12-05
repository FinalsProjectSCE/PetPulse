# Spec: Consultations with a Vet (PET-14) — V1

Status: implemented (2026-12-05), browser check by the user pending
Jira: PET-14 (US-14, FR15), Milestone 4 (PET-27)
Branch: `PET-14-US-14-ייעוץ-ותקשורת-עם-וטרינר-צוות-מרפאה`
Builds on: PET-16 (vet access per pet, `accessible_pets`), PET-7 (documents to attach), PET-10 (vet patient page), PET-11 (vet visits, the shared outcome of advice).

## Objective

An owner asks a vet a question about one of their pets inside PetPulse and gets a professional answer, kept with the pet's records. Each question is its own private thread between the owner and the chosen vet, with a status that shows who is waiting for whom.

User story (US-14): As a pet owner, I want to get advice from a vet or clinic staff through the system, so I get a professional answer about my pet and keep the relevant information in one place.

## Acceptance Criteria

| AC | Acceptance criterion | How |
|----|---------------------|-----|
| AC1 | The owner can contact a vet or clinic staff through the system | "New consultation" in the pet's Consultations tab; the owner picks a vet from the pet's care team (vet accounts the pet is shared with) |
| AC2 | The user can send a message describing the request | A subject and a first message (the description); both sides then reply in the thread |
| AC3 | Information or documents about the pet can be attached when needed | Any message can link up to 5 of the pet's existing documents (PET-7); nothing is uploaded twice |
| AC4 | The vet or clinic staff can view the request and reply | Vet portal "Consultations" inbox (waiting-for-reply first) + the thread on the patient's page; the vet replies there |
| AC5 | The correspondence belongs to the owner and the relevant pet | `Consultation.pet` (the owner is the pet's owner) + `Consultation.vet` |
| AC6 | Only authorized users can view the correspondence | Only the pet's owner and that thread's vet, and the vet only while the pet is still shared with them; everyone else gets 404 |

## Decisions (from the design discussion)

- **Only vets the pet is already shared with** (option A): the owner chooses from the pet's care team. No vet yet → the form says so and links to Sharing. Rejected: any vet by email (would grant access as a side effect of a question, bypassing PET-16's confirmed sharing).
- **Private to the two participants.** Other people the pet is shared with (family, caregivers, other vets) don't see consultations. What matters medically is recorded as a Vet visit (PET-11), which the whole care team sees. Consultations never appear in the medical file timeline or At a glance.
- **A: a new `consultations` app with threads and messages**, polled every 30 s. Rejected: B one running chat per pet and vet (no subject or status per question); C real-time WebSockets (new dependencies and deployment for no real gain at consultation pace).
- **Only the owner starts a consultation** (the story is the owner's). Any vet in the thread replies regardless of their access level: replying is not editing records.
- **Status per thread:** Waiting for the vet (`OPEN`, the owner wrote last) · Answered (`ANSWERED`, the vet wrote last) · Closed (`CLOSED`, the owner marked it resolved; read-only until the owner reopens it).
- **Messages are a record:** they can't be edited or deleted in V1.

## Data Model (`consultations` app)

`Consultation`:

| Field | Type | Rule |
|-------|------|------|
| `pet` | FK `pets.Pet`, CASCADE, related name `consultations` | the owner is `pet.owner` |
| `vet` | FK User, SET_NULL, null, related name `consultations` | must be a VETERINARIAN with access to the pet when the thread starts |
| `subject` | Char 120 | required, trimmed |
| `status` | Char 10, choices `OPEN` / `ANSWERED` / `CLOSED` | set by the server |
| `created_at` | DateTime auto_now_add | |
| `last_message_at` | DateTime | updated with each message; orders lists |
| `closed_at` | DateTime, null | |

`ConsultationMessage`:

| Field | Type | Rule |
|-------|------|------|
| `consultation` | FK, CASCADE, related name `messages` | |
| `author` | FK User, SET_NULL, null | |
| `body` | Text 4000 | required, trimmed |
| `documents` | M2M `documents.Document`, blank | at most 5; each must belong to the thread's pet. A deleted document simply disappears from the message |
| `created_at` | DateTime auto_now_add | ordering `created_at`, `id` |

A message and the thread's status / `last_message_at` change are saved in one transaction (NFR04).

## Access Rule

`visible_consultations(user, pet)`: the pet must come from `accessible_pets(user)` (no access → 404), and then
- the pet's owner sees all of the pet's consultations;
- a vet sees only those where `vet == user`;
- anyone else sees none (a thread id they guess → 404).

Revoking a vet's access hides their threads from them at once (the pet is no longer in `accessible_pets`). The owner keeps the history.

## API

Pet threads — `/api/pets/<pet_id>/consultations/`:
- `GET` — the threads the caller may see, newest activity first; each with `id, subject, status, status_label, vet_id, vet_name, owner_name, pet_id, pet_name, created_at, last_message_at, closed_at, message_count, waiting_on_me, vet_has_access` (`vet_id` is null once the vet's account is gone; `vet_has_access` is false once the vet's access is revoked or their account deactivated).
- `POST` (owner only; others with access 403) — `{"vet": <user id>, "subject": "…", "body": "…", "documents": [ids]}` → creates the thread and its first message together, status `OPEN`. Errors:
  - vet not a vet the pet is shared with → `{"vet": ["Choose a vet {pet} is shared with."]}`
  - blank subject → "Give the consultation a subject." · blank body → "Write your question."
  - document not this pet's → `{"documents": ["Attach only {pet}'s documents."]}` · more than 5 → "Attach at most 5 documents."
- `GET /<id>/` — the thread with all its messages: `{…thread fields, "messages": [{id, author_name, mine, body, created_at, documents: [{id, name, doc_type_label, kind}]}]}`.
- `POST /<id>/messages/` — `{"body": "…", "documents": [ids]}`, owner or the thread's vet. Owner writes → `OPEN`; vet writes → `ANSWERED`. On a closed thread → 400 "This consultation is closed. Reopen it to reply." Thread whose vet account was deleted → 400 "The vet's account no longer exists." Vet whose access was revoked or whose account is deactivated → 400 "{vet} no longer has access to {pet}. Share {pet} again to continue." (nobody would read the reply; the vet must also be active to be chosen when starting).
- `POST /<id>/close/` and `POST /<id>/reopen/` — owner only (the vet 403). Reopen sets `OPEN` if the owner wrote last, else `ANSWERED`.
- No PATCH/PUT/DELETE (405).

Vet inbox — `GET /api/consultations/` (vets; owners get their own across pets too): every thread the caller may see across pets they can still access; `?waiting=1` keeps those waiting on the caller. Ordered waiting-on-me first, then newest activity.

`waiting_on_me`: for the vet, status `OPEN`; for the owner, status `ANSWERED`.

Names: the shared `author_line` style — vets as "Dr. Name · Clinic", the owner as "Name (owner)"; deleted account "A deleted account".

## Frontend

Follows MASTER.md and the modular split (components = state/API, `ui/` = presentation, `lib/` = pure logic, `hooks/` = hooks).

- **`lib/consultations.js`** (pure, tested): `STATUS` labels ("Waiting for the vet", "Answered", "Closed"), `statusTone`, `vetChoices(accessList)` (vet accounts from the pet's Sharing list, which now returns `user_id`), `canReply(thread)` (not closed, `vet_id` present and `vet_has_access`), `replyBlockedReason(thread, viewerIsOwner)` (why the reply box is gone, in words), `messageBody(text, docIds)`, `sortInbox(threads)`.
- **`hooks/usePolling.js`**: runs a load function now and every 30 s while `enabled` and the browser tab is visible (lists poll only while their tab is open). **`hooks/usePetDocuments.js`**: the pet's documents for the pickers.
- **`ui/ConsultationCards.jsx`**: `ThreadCard` (subject, status pill with text, other party, last activity, "Your reply needed" when waiting on me), `MessageBubble` (author, time, text, attached document chips that open via `useDocumentFile`), `ConsultationStatusPill`, `DocumentPicker` (checkboxes, max 5).
- **`components/ConsultationsPanel.jsx`** (`RecordSection id="consults"`, title "Consultations"): the pet's threads; "New consultation" for the owner; opens a thread in place. Shown to the owner and to vets; hidden for family/caregivers (`PetProfileNav` gets a `vetOrOwner` flag next to `ownerOnly`).
- **`components/ConsultationForm.jsx`**: vet select (from `vetChoices`, or the "Share {pet} with a vet first" note with a link to Sharing), subject, question, document picker (checkbox list of the pet's documents, max 5); field errors; sending state.
- **`components/ConsultationThread.jsx`**: messages oldest first, reply box with document picker, Close / Reopen for the owner, read-only note when closed; polls every 30 s.
- **Vet portal**: a "Consultations" sidebar item (and mobile tab) with a waiting count, listing the inbox (`VetConsultations.jsx`, filters "Waiting for me" / "All"). A thread opens inside the inbox, like email; "Open <pet>'s chart" goes to the patient's page on its Consultations tab. `hooks/useConsultationInbox.js` polls once for both the list and the count.
- **Styles:** `.ppp-consult-*` in `pet-profile.css`; `.ppv-consult-*` in `vet-dashboard.css`. Owner bubbles terracotta-tinted, vet bubbles teal-tinted (with the author's name, never colour alone).

## Project Structure

```
backend/consultations/            new app: models, access, serializers, views, urls, admin, tests, migrations
backend/petpulse_core/{settings,urls}.py, .github/workflows/CICD.yml, CLAUDE.md
frontend/src/lib/consultations.js, src/tests/consultations.test.js, src/hooks/usePolling.js
frontend/src/ui/ConsultationCards.jsx, ui/PetProfileNav.jsx
frontend/src/components/ConsultationsPanel.jsx, ConsultationForm.jsx, ConsultationThread.jsx, VetConsultations.jsx (new); PetProfile, VetDashboard
frontend/src/styles/pet-profile.css, styles/vet-dashboard.css
```

## Testing Strategy

- `consultations/tests.py`: start with a shared vet (thread + first message, `OPEN`); vet not shared / not a vet / another pet's document / more than 5 documents → 400 and nothing saved; only the owner starts (EDIT family 403); vet replies → `ANSWERED`, owner replies → `OPEN`; close / reopen owner only; reply on closed 400; privacy: a second vet and an EDIT family member see neither the list entry nor the thread (404); revoked vet 404 at once while the owner still reads; no access 404, signed out 401; inbox waiting-first and `?waiting=1`; consultations not in the medical file timeline or summary; deleted vet account → replies refused, history kept.
- `consultations.test.js`: the pure helpers.

## Boundaries

- **Always:** load the pet through `accessible_pets`, then the participant check; save a message and its thread change together; run backend tests, `npm test` and the build before calling a task done; reference PET-14 in commit messages.
- **Ask first:** new dependencies (none needed); showing consultations to anyone beyond the two participants.
- **Never:** put consultation content in the medical file, At a glance or any list other participants of the pet can see; commit or push (the user commits).

## Success Criteria

1. The owner shares Rex with Dr. Cohen, starts "Limping after a walk" with a photo document attached; Dr. Cohen sees it first in their Consultations inbox, opens the X-ray, replies; the owner sees "Answered".
2. The owner's partner (EDIT) and a second vet can't see the thread anywhere.
3. Revoking Dr. Cohen's access hides the thread from them immediately; the owner still has it.
4. A closed thread can't be replied to until the owner reopens it.
5. All tests and the build pass; `consultations` is in INSTALLED_APPS, CI and the CLAUDE.md commands.

## Out of Scope (Deferred)

- A per-thread "Visible to the care team" switch (considered in design; private by default for V1).
- "Record as a vet visit" from a thread; unread markers / bell notifications for new replies; uploading new files inside a message (attach existing documents instead); family members starting consultations; editing or deleting messages; real-time delivery.

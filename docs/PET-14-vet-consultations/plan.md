# Implementation Plan: Consultations with a Vet (PET-14) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Progress is ticked in `todo.md`.

**Goal:** An owner starts a private consultation thread about a pet with a vet the pet is shared with; both sides reply (attaching the pet's documents); the vet works from a Consultations inbox.

**Architecture:** New `consultations` app: `Consultation` (pet, vet, subject, status, last_message_at, closed_at) + `ConsultationMessage` (author, body, M2M `documents.Document`). `access.visible_consultations(user, pet)` = owner sees all of the pet's threads, the thread's vet only theirs, others none — on top of `accessible_pets`. Nested viewset under `/api/pets/<pet_id>/consultations/` (create, list, detail, `messages/`, `close/`, `reopen/`) and `/api/consultations/` inbox. Each message saves with its thread status in one transaction. Frontend: `ConsultationsPanel` / `ConsultationForm` / `ConsultationThread` (state/API), `ui/ConsultationCards.jsx` (presentation), `lib/consultations.js` (pure), `hooks/usePolling.js` (30 s), `VetConsultations.jsx` in the vet portal.

**Tech Stack:** Django 5.2 + DRF, React 18, `node --test`. One migration (consultations 0001), no new dependencies.

**Spec:** `docs/PET-14-vet-consultations/spec.md` (approved 2026-12-05). Tasks: `todo.md`.

## Global Constraints

- Messages (exact): "Choose a vet {pet} is shared with." · "Give the consultation a subject." · "Write your question." (first message) · "Write a message." (reply) · "Attach only {pet}'s documents." · "Attach at most 5 documents." · "This consultation is closed. Reopen it to reply." · "The vet's account no longer exists." · "Only {pet}'s owner can start a consultation." · "Only the owner can close or reopen a consultation."
- Limits: subject ≤ 120, body ≤ 4000, ≤ 5 documents per message. Poll every 30 000 ms.
- Status values: `OPEN` "Waiting for the vet" · `ANSWERED` "Answered" · `CLOSED` "Closed". Owner writes → `OPEN`; vet writes → `ANSWERED`; reopen → `OPEN` if the owner wrote last else `ANSWERED`.
- Section id `consults`, title "Consultations". Consultations never appear in `build_timeline` or `build_summary`.
- Python here: `.venv/Scripts/python`. Commits: none by Claude; the user commits (`PET-14: …`).

## Architecture Decisions

- **Two-step access:** `get_pet()` via `accessible_pets` (404), then `visible_consultations(user, pet)` for querysets — a thread outside it is 404, never 403, so its existence doesn't leak.
- **Vet id for the form:** `sharing.AccessSerializer` gains read-only `user_id`, so `vetChoices` can offer the vets from the owner's existing Sharing list (owner-only endpoint) — no new endpoint.
- **`select_for_update` on the thread** when adding a message / closing, so two near-simultaneous writes can't leave the status from the earlier one.
- **Vet reads threads inside the inbox** (email-like), with "Open patient" going to the pet page; the pet's Consultations tab lists the same threads. Ruling vs the spec's "opens the patient's page on the tab": avoids threading a thread id through `PetProfile`.
- **Names** use `sharing.serializers.author_line(user, pet)` ("Dr. … · Clinic", "Name (owner)", "A deleted account").

## Review Focus

1. A thread id guessed by a non-participant (second vet, EDIT family member) or used under another pet's URL → 404 on detail, `messages/`, `close/`. Test in Task 3.
2. A vet whose access is revoked mid-thread posts a reply → 404 and nothing saved; the owner still reads it. Test in Task 3.
3. A document attached to a message is later deleted → the thread still loads, the message just lists one document fewer. Test in Task 2.
4. The vet deletes their account → the owner still reads the thread, replies refused with "The vet's account no longer exists.", the list shows "A deleted account". Test in Task 2.
5. A reply with only whitespace, or only attachments and no text → "Write a message."; nothing saved, status unchanged. Test in Task 2.

---

### Task 1: `consultations` app — models, access rule, start + read threads

**Files:** Create `backend/consultations/{__init__,apps,models,access,serializers,views,urls,admin,tests}.py`, `migrations/0001_initial.py`; Modify `backend/sharing/serializers.py` (`AccessSerializer.user_id`), `backend/sharing/tests.py` (assert `user_id`), `backend/petpulse_core/{settings,urls}.py`, `.github/workflows/CICD.yml`, `CLAUDE.md` (commands).

**Interfaces:**
- Produces: models per spec (`Consultation.Status` TextChoices; `ConsultationMessage.documents` M2M to `documents.Document`, related name `+`).
- `consultations.access.visible_consultations(user, pet) -> QuerySet[Consultation]`.
- `ConsultationListSerializer` (thread fields: `id, subject, status, status_label, vet_name, owner_name, pet_id, pet_name, last_message_at, message_count, waiting_on_me`), `ConsultationDetailSerializer` (+ `messages`), `StartConsultationSerializer` (`vet`, `subject`, `body`, `documents`).
- `ConsultationViewSet` at `/api/pets/<pet_id>/consultations/` (GET list/detail, POST; `http_method_names` without put/patch/delete).

- [ ] Step 1 — failing tests `StartConsultationTests` / `ReadConsultationTests`: owner starts with a VIEW-shared vet + one of the pet's documents → 201, thread `OPEN`, one message with that document, `vet_name` "Dr. David Cohen · Haifa Vet Center"; vet not shared / a shared family member / an unknown id → 400 `vet` exact message; another pet's document → 400; 6 documents → 400; blank subject / blank body → exact messages; any 400 leaves zero threads and zero messages; EDIT family member POST → 403 with the owner-only message; the vet lists and opens the thread (`waiting_on_me` true), the owner sees `waiting_on_me` false; access-list answer has `user_id`.
- [ ] Step 2 — `.venv/Scripts/python backend/manage.py test consultations sharing` → fails.
- [ ] Step 3 — implement models + migration, `visible_consultations`, serializers (validate the vet with `PetAccess.objects.filter(pet=pet, user=vet, user__role=VETERINARIAN)`; create thread + first message in `transaction.atomic`), viewset (`get_pet`, `get_queryset` = `visible_consultations(...).select_related(...).annotate(message_count=Count("messages"))`, `perform_create` checks `pet.my_access == OWNER` else `PermissionDenied`), registration.
- [ ] Step 4 — same command → pass; full backend suite → pass.

### Task 2: Replies, status, close / reopen

**Files:** Modify `backend/consultations/serializers.py` (`MessageSerializer`), `views.py` (`messages`, `close`, `reopen` actions), `models.py` (`Consultation.add_message(author, body, documents) -> ConsultationMessage`, `close()`, `reopen()`), `tests.py`.

**Interfaces:** Produces `POST …/<id>/messages/` → 201 message; `POST …/<id>/close/`, `…/reopen/` → 200 thread.

- [ ] Step 1 — failing tests `ReplyTests`: vet reply → `ANSWERED`, owner reply → `OPEN`, `last_message_at` moves; reply with documents; whitespace-only or documents-only reply → "Write a message.", status unchanged; close by owner → `CLOSED`, reply on closed → 400 exact message, reopen → back to `ANSWERED` (vet wrote last) / `OPEN`; vet close/reopen → 403; deleted vet account → owner reply 400 "The vet's account no longer exists.", detail still 200 with "A deleted account"; a deleted attached document → detail 200, message lists one fewer.
- [ ] Step 2 — run `test consultations` → fails.
- [ ] Step 3 — implement (model methods run inside `transaction.atomic` with `select_for_update`).
- [ ] Step 4 — run → pass.

### Task 3: Privacy, inbox, not in the shared file

**Files:** Modify `backend/consultations/views.py` (`ConsultationInboxView`), `backend/petpulse_core/urls.py` (`api/consultations/`), `backend/consultations/tests.py`, `backend/sharing/tests.py` (`reads()` gets `/consultations/`).

**Interfaces:** Produces `GET /api/consultations/` (`?waiting=1`), ordered `waiting_on_me` first then `-last_message_at`; only pets in `accessible_pets(user)`.

- [ ] Step 1 — failing tests `PrivacyTests` / `InboxTests`: a second vet with access and an EDIT family member get `[]` from the list and 404 on detail / `messages/` / `close/`; the thread id under another pet's URL → 404; revoke the vet → list/detail/reply 404 and nothing saved, owner still 200; stranger 404, signed out 401; inbox: vet with threads on two pets gets both, waiting ones first, `?waiting=1` filters; owner's inbox lists their threads; `build_timeline(pet)` and `build_summary(pet, today)` contain nothing from consultations (no `consult` section, keys unchanged).
- [ ] Step 2 — run `test consultations sharing` → fails (inbox route).
- [ ] Step 3 — implement the inbox (`Consultation.objects.filter(pet__in=accessible_pets(user)).filter(Q(pet__owner=user) | Q(vet=user))`).
- [ ] Step 4 — run → pass; full backend suite → pass.

### Task 4: Frontend helpers and polling hook

**Files:** Create `frontend/src/lib/consultations.js`, `frontend/src/tests/consultations.test.js`, `frontend/src/hooks/usePolling.js`.

**Interfaces:** `STATUS` (`{OPEN: "Waiting for the vet", ANSWERED: "Answered", CLOSED: "Closed"}`), `statusTone(status) -> "soon" | "ok" | "neutral"`, `vetChoices(accessList) -> [{id: user_id, label: "Dr. … · Clinic"}]` (role VETERINARIAN only), `canReply(thread) -> boolean` (not CLOSED and has a vet), `messageBody(text, docIds) -> {body, documents}` (trimmed), `sortInbox(threads)` (waiting_on_me first, then newest), `POLL_MS = 30000`; `usePolling(load, ms = POLL_MS)` (load now, then every `ms` while `document.visibilityState === "visible"`, cleared on unmount).

- [ ] Step 1 — failing tests for each pure helper with the values above.
- [ ] Step 2 — `npm --prefix frontend test` → fails.
- [ ] Step 3 — implement.
- [ ] Step 4 — `npm --prefix frontend test` → pass.

### Task 5: Consultations tab on the pet page

**Files:** Create `frontend/src/ui/ConsultationCards.jsx`, `frontend/src/components/ConsultationsPanel.jsx`, `ConsultationForm.jsx`, `ConsultationThread.jsx`; Modify `frontend/src/ui/Icons.jsx` (`IconChat`, `IconSend`), `frontend/src/ui/PetProfileNav.jsx` (section `consults` after `documents`, `vetOrOwner: true`; prop `showConsults`), `frontend/src/components/PetProfile.jsx` (prop `viewerIsVet`, `showConsults = owner || viewerIsVet`, render the panel only then), `frontend/src/components/VetDashboard.jsx` (pass `viewerIsVet`), `frontend/src/styles/pet-profile.css` (`.ppp-consult-*`).

**Interfaces:** Consumes Task 4 + `useDocumentFile` (document chips open the file), `apiFetch`. Produces `ThreadCard({thread, onOpen})`, `MessageBubble({message, onOpenDocument})`, `ConsultationStatusPill({status})`; `ConsultationThread({petId, threadId, viewerIsOwner, onBack})` reused by Task 6.

- [ ] Step 1 — read `design-system/petpulse/MASTER.md`; owner bubbles terracotta-soft, vet bubbles teal-soft, each with the author's name; status pill always with its text.
- [ ] Step 2 — build: list (+ empty state) → open a thread in place; "New consultation" (owner) → `ConsultationForm` (vet select from `GET /pets/<id>/access/` via `vetChoices`, or a "Share {pet} with a vet first" note that opens the Sharing tab; subject; question; document checkboxes from `GET /pets/<id>/documents/`, max 5); thread: messages oldest first, reply box (+ documents), Close / Reopen for the owner, closed note; `usePolling` refreshes list and open thread. No static inline styles.
- [ ] Step 3 — `npm --prefix frontend test` and build → pass.

### Task 6: Vet portal inbox

**Files:** Create `frontend/src/components/VetConsultations.jsx`; Modify `frontend/src/components/VetDashboard.jsx` (sidebar + mobile item "Consultations" with the waiting count, tab `consults`), `frontend/src/styles/vet-dashboard.css` (`.ppv-consult-*`).

**Interfaces:** Consumes `GET /api/consultations/`, `sortInbox`, `ThreadCard`, `ConsultationThread`; "Open patient" calls the dashboard's existing patient-open handler with the pet from the patients list.

- [ ] Step 1 — build: inbox list (waiting first, filter "Waiting for me" / "All"), open a thread inline, "Open patient"; sidebar count = threads waiting on the vet (polled with `usePolling`).
- [ ] Step 2 — `npm --prefix frontend test` and build → pass.

### Task 7: Docs and final checks

**Files:** `CLAUDE.md` (app, files, completed work, roadmap), `docs/PET-14-vet-consultations/todo.md`, spec Status.

- [ ] Full backend suite (with `consultations`), `npm --prefix frontend test`, build, `manage.py check`, `makemigrations --check` → all pass.
- [ ] One fresh final reviewer over the branch; fix Critical/Important; list deferred minors in `todo.md`.
- [ ] Hand over uncommitted, browser check left to the user.

# Implementation Plan: Medical Documents (PET-7) — V1

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Progress is ticked in `todo.md`.

**Goal:** Owners and edit-level people upload PDFs and photos of the pet's medical papers; everyone with access views and downloads them in a Documents section, on the medical file timeline (by document date) and in the vet's At a glance.

**Architecture:** New `documents` app (`Document` with the file bytes in a `BinaryField`, nested viewset via `accessible_pets`, owner-or-author changes). `documents/files.py` recognises the file by content (PDF magic bytes, else `process_photo` at 2400 px / 10 MB). A protected `file/` action streams the bytes. A `document_events` timeline source and a `recent_documents` summary block. Frontend: `DocumentsPanel` + `DocumentForm` (state/API), `ui/DocumentCards.jsx` (presentation), `lib/documents.js` (pure helpers), `.ppp-doc-*` styles in `pet-profile.css`.

**Tech Stack:** Django 5.2 + DRF, Pillow (already used), React 18, `node --test`. One migration (documents 0001), no new dependencies.

**Spec:** `docs/PET-7-medical-documents/spec.md` (approved 2026-12-05). Tasks: `todo.md`.

## Global Constraints

- Messages (exact): "Choose a PDF or a photo of the document." · "The file must be 10 MB or smaller." · "Upload a PDF, or a JPEG, PNG or WebP photo." · "The document date can't be in the future." · "The document date can't be before {pet} was born." · "To change the file, delete this document and upload it again." · "Only the pet's owner or the person who uploaded this document can change it."
- Limits: file ≤ 10 MB (`MAX_DOCUMENT_BYTES = 10 * 1024 * 1024`); photos re-encoded to ≤ 2400 × 2400 JPEG; name ≤ 120; notes ≤ 1000. Pet photos stay at 5 MB.
- Types (value → label): `LAB` Lab result · `IMAGING` Imaging · `REPORT` Vet report · `PRESCRIPTION` Prescription · `VACCINE_CERT` Vaccination certificate · `INSURANCE` Insurance · `OTHER` Other.
- List/detail answers never contain the bytes. Fields: `id, name, doc_type, doc_type_label, document_date, notes, kind, size, uploaded_at, uploaded_by, mine`.
- Section id `documents`, title "Documents"; timeline event `event("documents", id, "DOCUMENT", "ADDED", document_date, name, doc_type label)`; summary key `recent_documents` (newest 3).
- Python here: `.venv/Scripts/python`. Commits: none by Claude; the user commits (`PET-7: …`).

## Architecture Decisions

- **Reuse, don't copy:** `process_photo` gains `max_bytes`; the uploader line reuses PET-11's `author_line` logic, generalised to `sharing.serializers.author_line(user, pet)` and called from both visits and documents; the permission check reuses `pets.access.owner_or_author` (which reads `record.created_by_id`, so `Document` names its uploader field `created_by` in the model and exposes it as `uploaded_by` in the API).
- **One request saves details + file:** the serializer has a write-only `file` field validated by `read_document`; `create` stores kind/content_type/data/size. A bad file or bad detail → 400, nothing saved.
- **List queryset defers `data`** (`.defer("data")`) so listing 50 documents never loads their bytes.
- **Filename** for `Content-Disposition` via `django.utils.http.content_disposition_header(as_attachment, filename)` (handles Hebrew and quotes with `filename*`).

## Review Focus

1. A file whose name lies (`scan.pdf` that's really a PNG, `notes.pdf` that's text): recognised by content → stored as IMAGE / refused. Tests in Task 1.
2. A Hebrew or quote-filled name (`בדיקת דם "כליות"/2026`) on download: 200 and a valid `Content-Disposition` with `filename*`. Test in Task 3.
3. A document id from another pet used under this pet's URL: 404 on detail and file. Test in Task 3.
4. PATCH moving `document_date` into the future or before birth: refused like create. Test in Task 2.
5. The uploader deletes their account: the document stays ("A deleted account") and the owner can still delete it. Test in Task 2.

---

### Task 1: File checks — `read_document` and `process_photo(max_bytes)`

**Files:** Modify `backend/pets/serializers.py` (`process_photo`); Create `backend/documents/__init__.py`, `apps.py`, `files.py`, `tests.py` (file tests only for now).

**Interfaces:**
- Produces: `process_photo(upload, size=PHOTO_SIZE, max_bytes=MAX_UPLOAD_BYTES) -> bytes` (size message: "Photo must be {n} MB or smaller." stays for the 5 MB default; callers with their own message check size first).
- Produces: `documents.files.read_document(upload) -> tuple[str, str, bytes]` returning `("PDF", "application/pdf", data)` or `("IMAGE", "image/jpeg", data)`; raises `serializers.ValidationError` with the Global messages. `MAX_DOCUMENT_BYTES`, `DOCUMENT_PHOTO_SIZE = (2400, 2400)`.

- [ ] Step 1 — failing tests `ReadDocumentTests`: PDF bytes (`b"%PDF-1.7\n…"`) → `("PDF", "application/pdf", same bytes)`; PNG named `scan.pdf` → `"IMAGE"`, JPEG output, ≤ 2400 px, no EXIF; text named `.pdf` → "Upload a PDF, or a JPEG, PNG or WebP photo."; 10 MB + 1 byte → "The file must be 10 MB or smaller."; a plain string → "Choose a PDF or a photo of the document."; a 6 MB valid PNG is accepted (proves `max_bytes`). Plus in `pets/tests.py`: a pet photo over 5 MB is still refused.
- [ ] Step 2 — run `.venv/Scripts/python backend/manage.py test documents pets` → fails (module missing).
- [ ] Step 3 — add `max_bytes` to `process_photo`; write `read_document` (check `read`, size, `upload.read(5) == b"%PDF-"` then `seek(0)`, else `process_photo(..., size=DOCUMENT_PHOTO_SIZE, max_bytes=MAX_DOCUMENT_BYTES)` re-raising with the document message).
- [ ] Step 4 — same command → pass.

### Task 2: `documents` app — model, CRUD, permissions

**Files:** Create `backend/documents/models.py`, `serializers.py`, `views.py`, `urls.py`, `admin.py`, `migrations/0001_initial.py`; Modify `backend/sharing/serializers.py` (`author_line`), `backend/visits/serializers.py` (use it), `backend/petpulse_core/settings.py` (INSTALLED_APPS), `backend/petpulse_core/urls.py` (`api/pets/<int:pet_id>/documents/`), `.github/workflows/CICD.yml` and `CLAUDE.md` (test lists + repo structure).

**Interfaces:**
- Consumes: `read_document` (Task 1), `accessible_pets`, `CanUsePetRecords`, `owner_or_author`.
- Produces: `Document` (spec Data Model; uploader field `created_by`, related name `documents`, `DocType` TextChoices, `Kind` PDF/IMAGE, ordering `-document_date, -id`); `sharing.serializers.author_line(user, pet) -> str`; `DocumentSerializer` (answer fields per Global Constraints; write-only `file`); `DocumentViewSet` at `/api/pets/<pet_id>/documents/`, `?type=` filter, `get_pet()` like `VisitViewSet`.

- [ ] Step 1 — failing tests `DocumentApiTests`:
  - owner POSTs multipart (name, `doc_type=LAB`, `document_date`, file PDF) → 201, answer has no `data`, `uploaded_by` = "Name (owner)", `mine` true, `kind` PDF, `size`.
  - missing file → 400 `file`; bad file + good details → 400 and `Document.objects.count() == 0`; blank name → 400.
  - future date / before birth → exact messages; same on PATCH.
  - list newest `document_date` first; `?type=LAB` keeps only labs.
  - PATCH name/type/date/notes → 200; PATCH with `file` → 400 "To change the file, …".
  - EDIT vet uploads → `uploaded_by` "Dr. … · Clinic"; EDIT vet can't PATCH/DELETE the owner's document (403, message above) but can delete their own; owner deletes the vet's document.
  - VIEW and RECORD: list/detail 200, POST/PATCH/DELETE 403; no access 404; signed out 401.
  - uploader account deleted → `uploaded_by` "A deleted account", owner DELETE → 204.
  - `visits` tests still pass with the shared `author_line`.
- [ ] Step 2 — run `test documents visits` → fails.
- [ ] Step 3 — model + migration (`makemigrations documents`), serializer (date rules copied from visits' wording, `validate` refuses `file` on update, `create` pops `file` → `read_document`), viewset (`.defer("data")`, `select_related("created_by", "pet")`, `perform_update/destroy` raise `PermissionDenied` unless `owner_or_author`), admin, registration in settings/urls/CICD/CLAUDE.md.
- [ ] Step 4 — `test documents visits` → pass; full backend suite → pass.

### Task 3: Protected file download

**Files:** Modify `backend/documents/views.py` (`file` action), `backend/documents/tests.py`.

**Interfaces:** Produces `GET /api/pets/<pet_id>/documents/<id>/file/` (`?download=1` → attachment). Filename = name + `.pdf` / `.jpg`.

- [ ] Step 1 — failing tests `DocumentFileTests`: owner GET → 200, body equals stored bytes, `Content-Type` application/pdf, `X-Content-Type-Options: nosniff`, `Content-Disposition` starts `inline`; `?download=1` → starts `attachment`; name `בדיקת דם "כליות"/2026` → 200 and header contains `filename*=`; VIEW → 200; no access 404; another pet's document id under this pet → 404 (detail and file); after revoking access → 404.
- [ ] Step 2 — run → fails (404 route).
- [ ] Step 3 — `@action(detail=True, methods=["get"], url_path="file")` returning `HttpResponse(bytes(doc.data), content_type=doc.content_type, headers={...})`; `get_object()` here must not defer `data` (fetch with `self.get_pet().documents.get(pk=…)` or `undefer`).
- [ ] Step 4 — run → pass.

### Task 4: Medical file, At a glance, sharing enforcement

**Files:** Modify `backend/medical_file/timeline.py`, `backend/medical_file/tests.py`, `backend/summary/summary.py`, `backend/summary/tests.py`, `backend/sharing/tests.py` (`reads()`/`writes()` + setUp document).

**Interfaces:** Produces `document_events(pet) -> list[dict]` (in `build_timeline`); summary key `recent_documents: [{id, name, doc_type, doc_type_label, document_date, kind}]` (newest 3).

- [ ] Step 1 — failing tests: a document dated 2026-03-14 → one event `{"type": "DOCUMENT", "event": "ADDED", "date": "2026-03-14", "title": name, "detail": "Lab result", "section": "documents"}`; summary with 4 documents → newest 3 by document date; sharing `reads()` includes `/documents/` and `/documents/<id>/file/`, `writes()` includes a documents PATCH (VIEW vet 403 on it).
- [ ] Step 2 — run `test medical_file summary sharing` → fails.
- [ ] Step 3 — implement (`pet.documents.defer("data")`).
- [ ] Step 4 — run → pass; full backend suite → pass.

### Task 5: Frontend pure helpers

**Files:** Create `frontend/src/lib/documents.js`, `frontend/src/tests/documents.test.js`; Modify `frontend/src/lib/glance.js`, `frontend/src/tests/glance.test.js`.

**Interfaces:** Produces `DOC_TYPES` (array of `{value, label}` in spec order), `docTypeLabel(value) -> string`, `fileSizeLabel(bytes) -> string`, `checkFile(file) -> string | null` (null when OK; same messages as the server, by MIME `application/pdf`, `image/jpeg|png|webp` and size), `documentBody(form, file) -> FormData` (trims name/notes; omits `file` when none), `filterByType(docs, type) -> docs` (`"ALL"` keeps all); `glance.documentLine(doc) -> "Blood test · Lab result · 14/03/2026"`.

- [ ] Step 1 — failing tests: `fileSizeLabel(900)` "900 B", `(248113)` "242 KB", `(1258291)` "1.2 MB"; `checkFile` with `{type: "text/plain", size: 10}` → "Upload a PDF, or a JPEG, PNG or WebP photo.", PDF of 10 MB + 1 → "The file must be 10 MB or smaller.", PNG 1 MB → null; `docTypeLabel("VACCINE_CERT")` "Vaccination certificate", unknown → "Other"; `filterByType`; `documentBody` keys and trimming; `documentLine`.
- [ ] Step 2 — `npm --prefix frontend test` → fails.
- [ ] Step 3 — implement.
- [ ] Step 4 — `npm --prefix frontend test` → pass.

### Task 6: Documents section UI

**Files:** Create `frontend/src/ui/DocumentCards.jsx`, `frontend/src/components/DocumentsPanel.jsx`, `frontend/src/components/DocumentForm.jsx`; Modify `frontend/src/ui/Icons.jsx` (`IconDocument`, `IconDownload`, `IconPdf`), `frontend/src/ui/PetProfileNav.jsx` (section `documents` after `visits`: label "Documents", short "Docs", description "Lab results, X-rays, reports and certificates"), `frontend/src/components/PetProfile.jsx` (render after `VisitsPanel`), `frontend/src/styles/pet-profile.css` (`.ppp-doc-*`).

**Interfaces:** Consumes Task 5 helpers, `canEdit`/`canChange` from `lib/sharing.js`, `apiFetch`/`apiBlob`, `notifyRecordsChanged`, `AttachmentView` blob pattern for photo thumbnails. Produces `DocumentCard({doc, thumb, actions})`, `DocumentsEmptyState({canAdd, onAdd})`.

- [ ] Step 1 — read `design-system/petpulse/MASTER.md`; follow the panel layout of `VisitsPanel` / `CarePanel` (2-column cards, date leaf via `PetRecordCards.DateLeaf`, type filter pills like Care's category filter).
- [ ] Step 2 — build: list + filter + empty state; Add (when `canEdit(pet)`) opens `DocumentForm`; Edit/Delete (confirm dialog) when `canChange(pet, doc)`; View opens `URL.createObjectURL(await apiBlob(file url))` in a new tab (revoke after a minute); Download uses an `<a download>` with the blob of `?download=1`; Save shows a loading state; `checkFile` runs on pick and shows the error under the field; server field errors under their fields. No static inline styles; icons from `Icons.jsx`; status text, not colour alone.
- [ ] Step 3 — `npm --prefix frontend test` and `npm --prefix frontend run build` → pass.

### Task 7: Documents in the medical file and At a glance

**Files:** Modify `frontend/src/components/FileEventDetails.jsx` (`ENDPOINT.documents = "documents"`, `documentRows`: Name, Type, Document date, Uploaded, Uploaded by, Notes; View/Download buttons), `frontend/src/components/MedicalFilePanel.jsx` (`SECTION_NAME.documents = "Documents"`; `ADDED` label exists), `frontend/src/components/AtAGlance.jsx` (+ `ui/AtAGlanceCards.jsx` row) — a "Recent documents" quadrant using `documentLine`, linking to the `documents` section.

- [ ] Step 1 — implement; reuse the View/Download logic from Task 6 by moving it into a small hook `frontend/src/hooks/useDocumentFile.js` (`{view(doc), download(doc), busy, error}`) used by both places.
- [ ] Step 2 — `npm --prefix frontend test` and build → pass.

### Task 8: Docs and final checks

**Files:** `CLAUDE.md` (documents app, frontend files, completed_work, roadmap PET-28/PET-7 moved), `docs/PET-7-medical-documents/todo.md`, spec Status → implemented.

- [ ] Full backend suite (with `documents`), `npm --prefix frontend test`, `npm --prefix frontend run build`, `manage.py check` → all pass.
- [ ] One fresh final reviewer over the branch; fix Critical/Important; list deferred minors in `todo.md`.
- [ ] Hand over uncommitted, with the browser check left to the user.

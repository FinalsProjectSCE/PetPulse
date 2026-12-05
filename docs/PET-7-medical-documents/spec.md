# Spec: Medical Documents (PET-7) — V1

Status: implemented (2026-12-05), browser check by the user pending
Jira: PET-7 (US-7, FR08), Milestone 5 (PET-28) — moved earlier because PET-14 and PET-9 need it
Branch: `PET-7-US-7-העלאה-וניהול-של-מסמכים-רפואיים`
Builds on: PET-6 (files stored in the DB, checked by content), PET-16/21 (sharing levels, `accessible_pets`, owner-or-author), PET-2/19 (timeline, Documents filter already in the UI), PET-10 (At a glance).

## Objective

Owners (and people the pet is shared with at edit level) upload the pet's medical papers — lab results, X-rays, discharge letters, certificates — so everything about the pet's health is in one place. Anyone with access to the pet can view and download them; the vet sees them in the patient's file.

User story (US-7): As a pet owner, I want to upload and keep my pet's medical documents, so all of its medical information is in one place and easy to reach.

## Acceptance Criteria

| AC | Acceptance criterion | How |
|----|---------------------|-----|
| AC1 | The user can upload a medical document to the pet's file | "Add document" in the new Documents section; one request saves the details and the file together (NFR04) |
| AC2 | Common formats such as PDF and images | PDF, JPEG, PNG, WebP up to 10 MB, recognised from the file's content, not its name |
| AC3 | Each document keeps details such as name, type and upload date | `name`, `doc_type`, `uploaded_at` (automatic), plus `document_date` (the date on the paper), `notes`, `uploaded_by` |
| AC4 | The user can view documents uploaded earlier | Documents section lists them (newest document date first) with a type filter; View opens the file |
| AC5 | Download or delete according to permissions | Download: anyone with access. Delete / edit details: the owner any document, others only what they uploaded |
| AC6 | Vet or clinic staff see documents according to the access they were given | Same `accessible_pets` rule as every record: VIEW, RECORD and EDIT all read; Documents section + "Recent documents" in At a glance |
| AC7 | Documents belong to the pet and its medical file | `Document.pet` FK (CASCADE); one "Document" event per document on the medical file timeline, dated by `document_date` |

## Decisions (from the design discussion)

- **Document date** (the date on the paper, default today) is stored alongside the automatic upload date. The timeline places a document by its document date, so last March's blood test lands in March. PET-8 can later fill this date from the scan.
- **A: a new `documents` app, file bytes in the database** (`BinaryField`), like symptom attachments: one storage style, files travel with the DB, every download passes the access check. Rejected: B `FileField` on disk (second storage style, files outside backups, `media/` in OneDrive); C generalising `SymptomAttachment` (mixes two features' rules).
- **Types**: Lab result, Imaging, Vet report, Prescription, Vaccination certificate, Insurance, Other.
- **Permissions like medicines** (PET-16 ruling A): read = any access; upload = owner or EDIT; edit details / delete = owner any, others only their own (`owner_or_author`).
- **One file per document.** A multi-page paper is one PDF or several documents.
- **The file can't be replaced.** Editing changes the details only; to change the file, delete and upload again.

## Data Model

`documents.Document`:

| Field | Type | Rule |
|-------|------|------|
| `pet` | FK `pets.Pet`, CASCADE, related name `documents` | |
| `name` | Char 120 | required, trimmed |
| `doc_type` | Char 20, choices | `LAB`, `IMAGING`, `REPORT`, `PRESCRIPTION`, `VACCINE_CERT`, `INSURANCE`, `OTHER`; default `OTHER` |
| `document_date` | Date | required (form defaults to today); not in the future; not before the pet's birth date |
| `notes` | Text 1000 | optional, trimmed |
| `kind` | Char 5, choices | `PDF` or `IMAGE`, set by the server |
| `content_type` | Char 40 | `application/pdf` or `image/jpeg` |
| `data` | Binary | the file |
| `size` | PositiveInt | bytes stored |
| `created_by` | FK User, SET_NULL, null | the uploader (named like the other records so `owner_or_author` works; shown as `uploaded_by` in the API) |
| `uploaded_at` | DateTime auto_now_add | AC3 upload date |
| `updated_at` | DateTime auto_now | |

Ordering: `-document_date`, `-id`.

## File Handling (`documents/files.py`)

`read_document(upload) -> (kind, content_type, data)`:
- Not a file → "Choose a PDF or a photo of the document."
- Over 10 MB (`MAX_DOCUMENT_BYTES`) → "The file must be 10 MB or smaller."
- Starts with `%PDF-` → `PDF`, `application/pdf`, bytes stored unchanged.
- Otherwise run it through `process_photo(upload, size=(2400, 2400), max_bytes=MAX_DOCUMENT_BYTES)` → `IMAGE`, `image/jpeg` (upright, EXIF/GPS stripped, readable size).
- Anything else → "Upload a PDF, or a JPEG, PNG or WebP photo." A real photo over 40 megapixels keeps its own message ("Photo is too large. Use one under 40 megapixels.").
- Requests over 11 MB are refused with 413 before the body is read (same guard as symptoms).

`pets.serializers.process_photo` gains an optional `max_bytes` argument (default stays 5 MB), so pet photos and symptom photos keep their limits.

## API

`/api/pets/<pet_id>/documents/` — GET (list), POST (multipart) · `/<id>/` — GET, PATCH, DELETE · `/<id>/file/` — GET. Pet loaded through `accessible_pets`; no access → 404; signed out → 401.

- **Read** (list, detail, file): any access.
- **POST**: owner or EDIT (`CanUsePetRecords`); VIEW/RECORD → 403.
- **PATCH / DELETE**: owner or EDIT, and then `owner_or_author` (owner any, others their own) → else 403.
- `?type=LAB` filters the list.

POST (multipart): `name`, `doc_type`, `document_date`, `notes`, `file`. Details and file are validated together; nothing is saved if either is wrong. Errors per field (`{"file": ["…"], "name": ["…"]}`).

PATCH (JSON): `name`, `doc_type`, `document_date`, `notes`. Sending `file` → 400 "To change the file, delete this document and upload it again."

Answer (list, detail, create, update) — never the bytes:
```json
{
  "id": 4, "name": "Blood test – kidney panel", "doc_type": "LAB", "doc_type_label": "Lab result",
  "document_date": "2026-03-14", "notes": "", "kind": "PDF", "size": 248113,
  "uploaded_at": "2026-12-05T10:12:00+02:00", "uploaded_by": "Dana Levi (owner)", "mine": true
}
```
`uploaded_by` uses the PET-11 author line, now shared as `sharing.serializers.author_line(user, pet)` (vets "Dr. Name · Clinic", the owner "Name (owner)", others their name, deleted account "A deleted account").

`GET /<id>/file/` → the bytes with `Content-Type`, `X-Content-Type-Options: nosniff`, and `Content-Disposition` (`inline`, or `attachment` with `?download=1`) with a safe filename from the name + `.pdf` / `.jpg`.

## Medical File & At a Glance

- `medical_file/timeline.py`: `document_events(pet)` → `event("documents", id, "DOCUMENT", "ADDED", document_date, name, doc_type label)`; added to `build_timeline`.
- `summary/summary.py`: `recent_documents` — newest 3 by document date: `{id, name, doc_type, doc_type_label, document_date, kind}`.

## Frontend

Follows MASTER.md and the modular split (components = state/API, `ui/` = presentation, `lib/` = pure logic, styles in `pet-profile.css` with `.ppp-doc-*`).

- **`lib/documents.js`** (pure, tested): `DOC_TYPES` (value → label), `docTypeLabel`, `fileSizeLabel(bytes)` ("240 KB", "1.2 MB"), `checkFile(file)` (client-side pre-check of type and 10 MB, same messages as the server), `documentBody(form, file)` (form → `FormData`), `filterByType(docs, type)`, `downloadName(doc)`, `documentFileUrl(petId, docId, download)`, `thumbnailUrl(petId, doc, sectionOpened)`.
- **`ui/DocumentCards.jsx`**: `DocumentCard` (type badge, name, brass document date leaf, "Uploaded … by …", size, notes, preview slot, action buttons by permission) and `DocumentThumb` (photo, or a drawn sheet with a brass "PDF" stamp); the empty state reuses `PetRecordCards.EmptyState`. Icons `IconDownload` and `IconOpen` added to `ui/Icons.jsx` (`IconDocument` already existed).
- **`components/DocumentsPanel.jsx`** (`RecordSection id="documents"`, title "Documents"): loads the list, type filter pills, "Add document" when `canEdit(pet)`, Edit / Delete (confirm dialog) when `canChange(pet, doc)` (owner, or `mine` with edit access), View (opens the file from a blob URL in a new tab) and Download (`?download=1`), both through `hooks/useDocumentFile.js`. Photo thumbnails load only once the Documents tab has been opened (`thumbnailUrl`), so other tabs never download full-size scans; PDFs show a drawn sheet. Notifies `recordsChanged`.
- **`components/DocumentForm.jsx`**: name, type, document date (default today, max today), notes, file picker (add only) with the chosen file's name and size; field-level errors (NFR03); a loading state on Save while uploading (NFR02).
- **`ui/PetProfileNav.jsx`**: a "Documents" section with icon and description; **`PetProfile.jsx`** renders `DocumentsPanel`.
- **Medical file**: `FileEventDetails` gets `documents` (endpoint + rows: Name, Type, Document date, Uploaded, Uploaded by, Notes, plus View/Download); `MedicalFilePanel` adds `ADDED` label and the Documents section name. The Documents filter already exists.
- **At a glance**: a "Recent documents" block (`DocumentGlanceRow`: type chip, name, date on the paper), linking to the Documents section.

## Project Structure

```
backend/documents/                 new app: models, files, serializers, views, urls, admin, tests, migrations
backend/pets/serializers.py        process_photo(max_bytes=…)
backend/medical_file/timeline.py   document_events
backend/summary/summary.py         recent_documents
backend/sharing/tests.py           documents in the "enforced on every pet endpoint" checks
backend/petpulse_core/{settings,urls}.py, .github/workflows/CICD.yml, CLAUDE.md
frontend/src/lib/documents.js, src/tests/documents.test.js, src/hooks/useDocumentFile.js
frontend/src/ui/DocumentCards.jsx, ui/Icons.jsx, ui/PetProfileNav.jsx
frontend/src/components/DocumentsPanel.jsx, DocumentForm.jsx (new); PetProfile, FileEventDetails, MedicalFilePanel, AtAGlance
frontend/src/ui/AtAGlanceCards.jsx (DocumentGlanceRow), src/styles/pet-profile.css
```

## Testing Strategy

- `documents/tests.py`: upload PDF and PNG (stored as PDF / JPEG, EXIF stripped); text file renamed `.pdf` refused; over 10 MB refused; missing file or bad details → nothing saved; date rules; list order and `?type=`; file endpoint headers (inline / download, nosniff); PATCH details, PATCH with file 400; owner deletes anyone's, EDIT deletes only own; VIEW/RECORD read + download but 403 on write; no access 404; signed out 401.
- `pets/tests.py`: pet photos still capped at 5 MB.
- `medical_file/tests.py`: a document appears as a DOCUMENT event on its document date.
- `summary/tests.py`: newest 3 documents.
- `sharing/tests.py`: documents endpoints follow revoke at once.
- `documents.test.js`: the pure helpers.

## Boundaries

- **Always:** load the pet through `accessible_pets`; recognise files by content; never return bytes in list/detail; run backend tests, `npm test` and the build before calling a task done; reference PET-7 in commit messages.
- **Ask first:** new dependencies (no PDF library is needed); changing the sharing rules.
- **Never:** serve files from a public URL; commit or push (the user commits).

## Success Criteria

1. The owner uploads a PDF lab result dated last March and a phone photo of a certificate; both show in Documents, and the lab result sits in March on the medical file.
2. A renamed text file or an 11 MB file is refused with a clear message, and nothing is saved.
3. A vet with VIEW access sees and downloads both, but can't add, edit or delete; a vet with EDIT adds one and can delete only that one; the owner can delete any.
4. Revoking access stops downloads at once (404).
5. At a glance shows the newest documents.
6. All tests and the build pass; `documents` is in INSTALLED_APPS, CI and the CLAUDE.md commands.

## Out of Scope (Deferred)

- Reading a document's content with AI (PET-8); linking a document to a vet visit; replacing a file in place; multi-file documents; in-app PDF viewer (the browser's own viewer opens it).

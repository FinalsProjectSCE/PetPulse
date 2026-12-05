# Tasks: Medical Documents (PET-7) — V1

Spec: `spec.md` · Plan: `plan.md`
Backend tests: `.venv/Scripts/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing summary visits documents --verbosity=1`
Frontend: `npm --prefix frontend test && npm --prefix frontend run build`
Commits: none by Claude; the user reviews and commits (`PET-7: …`).

## Task 1: File checks

- [x] PDFs recognised by content and stored unchanged
- [x] Photos re-encoded upright as JPEG ≤ 2400 px, EXIF stripped, up to 10 MB
- [x] Renamed text files and files over 10 MB refused with the spec's messages
- [x] Pet photos still capped at 5 MB

## Task 2: `documents` app — CRUD and permissions

- [x] Upload saves details and file together; any error saves nothing
- [x] Document date: not in the future, not before birth (create and edit)
- [x] List newest first, `?type=` filter, bytes never in the answer
- [x] Edit details only; sending a file on edit is refused
- [x] Owner and EDIT upload; owner changes any, others only their own; VIEW/RECORD read only; no access 404
- [x] Uploader line shared with visits (`author_line`); deleted uploader → owner can still delete
- [x] `documents` in INSTALLED_APPS, URLs, CI test list and CLAUDE.md commands; migration added

## Task 3: Protected download

- [x] View (inline) and Download (attachment) with nosniff and a safe filename (Hebrew names work)
- [x] Another pet's document id → 404; revoked access → 404

## Task 4: Medical file, At a glance, sharing

- [x] Document event on its document date in the timeline
- [x] `recent_documents` (newest 3) in the summary
- [x] Documents included in the sharing enforcement tests

## Task 5: Frontend helpers

- [x] `lib/documents.js` + tests (incl. `downloadName`); `glance.documentLine` dropped (unused — At a glance rows are structured)

## Task 6: Documents section

- [x] Section in the pet profile nav and page; cards, type filter, empty state
- [x] Add / edit form with file check, field errors and a saving state
- [x] View, Download, Edit, Delete by permission

## Task 7: Medical file details and At a glance

- [x] Document event details with View / Download
- [x] "Recent documents" in At a glance

## Task 8: Docs and final checks

- [x] CLAUDE.md updated; spec status implemented
- [x] Full backend suite, npm test, build, check pass
- [x] Final review done (fresh Opus reviewer, 2026-12-05); fixed: thumbnails only after the Documents tab opens, >40 MP photo message, spec drift; deferred minors listed below

## Deferred minors

- View in a new tab: no "Opening…" text while a large PDF loads; if the browser blocks the tab, the app navigates to the file instead of showing "Allow pop-ups, or use Download".
- Build the viewed blob's type from `doc.kind` instead of the response header (defence in depth; the server only ever sends PDF/JPEG with nosniff today).
- The client file check refuses files with an empty MIME type (e.g. `.jfif`, no extension) that the server would accept by content.
- A JSON PATCH with `"file": null` gets DRF's "This field may not be null." instead of the "delete and upload again" message (API callers only).
- The View/Download error alert stays until the next View/Download.
- Thumbnails re-download when the filter pills change (cards remount); a small server thumbnail (`?thumb=1`) would fix this and the full-size downloads.

# Claude Project Instructions & Context — PetPulse

project:
  name: PetPulse
  type: Software Engineering Final Project (SCE 2026)
  description: >
    Full-stack pet health management and veterinary collaboration platform.
    Centralizes digital pet medical records, vaccinations, periodic treatments,
    medications, symptom logs, reminders, multi-owner/caregiver sharing,
    a dedicated Veterinarian Portal, AI medical document extraction (OCR),
    and a nearby clinics & dog parks map.
  requirements_doc: >
    "docs/פרוייקט גמר.docx" (Hebrew) is the source of truth for the course: background, market research
    (11Pets, VitusVet, PetDesk), user groups, US-1..US-23 with acceptance criteria, FR01–FR22, NFR01–NFR07,
    architecture and the 7 development milestones. Read the story's US and FR there before writing its spec.
  story_to_requirement: >
    PET-<n> = US-<n>. FR per story: US-1 FR02, US-2 FR03, US-3 FR04, US-4 FR05, US-5 FR06, US-6 FR07,
    US-7 FR08, US-8 FR09, US-9 FR10, US-10 FR11, US-11 FR12, US-12 FR13, US-13 FR14, US-14 FR15,
    US-15 FR01, US-16 FR16, US-17 FR21, US-18 FR17, US-19 FR18, US-20 FR19, US-21 FR20, US-22 FR22, US-23 FR01.
  non_functional: >
    NFR01 security (auth required, permission checked on every read/write, revoked access stops at once),
    NFR02 performance (loading indicator for slow work like AI/PDF; external failures never hang the app),
    NFR03 usability (clear labels, field-level errors, success/error messages), NFR04 reliability (no partial saves;
    a failing map/AI service doesn't break the rest), NFR05 responsive (owner UI mobile-first, vet portal desktop),
    NFR06 maintainability (modular, swappable external services, documented), NFR07 accessibility (contrast,
    errors not by colour alone, comfortable touch targets).
  jira:
    site: https://petpulse.atlassian.net
    project_key: PET
  figma:
    design_file: https://www.figma.com/design/NkLufMj4YqGbBicbFeb2VW/PetPulse
    figjam_flow: https://www.figma.com/board/uknTrmLpiTSjHbnctsbPa6

tech_stack:
  backend:
    framework: Django + Django REST Framework (DRF) + SimpleJWT
    python_env: .venv/bin/python
    database: DATABASE_URL wins (any PostgreSQL URL); else DB_ENGINE=sqlite (default, backend/db.sqlite3) | postgres | mssql
    static_serving: WhiteNoise + Gunicorn (serves compiled React SPA from frontend/dist)
  frontend:
    framework: React 18 + Vite 6 (frontend/)
    design_system: >
      "The Living Pet Passport" — source of truth in design-system/petpulse/MASTER.md.
      Warm oat linen (#f8f4ed), obsidian forest (#0f1814), terracotta (#b5461f for Owners),
      clinic teal (#0f766e / #5eead4 for Vets), burnished brass (#c9a44c);
      Calistoga display + Inter body + JetBrains Mono metadata.
      Shared tokens live in frontend/src/styles/tokens.css, imported by modular per-page stylesheets
      in frontend/src/styles/ (strict page class prefixes: .pp-, .ppa-, .ppo-, .ppp-, .ppr-, .ppu-, .ppv-).
      Keep CollarTag3D.jsx free-spinning physics intact.
  deployment_and_ci:
    hosting: none for now (runs locally; Render.com config was removed)
    ci_cd: .github/workflows/CICD.yml
    tracked_metrics:
      - Lead Time for Changes
      - Deployment Frequency
      - MTTR (Mean Time to Recovery)
      - Change Failure Rate
      - Build Success Rate
      - Test Coverage (coverage.xml + .coveragerc)

repository_structure:
  backend/:
    manage.py: Django CLI entry point
    petpulse_core/:
      settings.py: Core settings, JWT, CORS, WhiteNoise, DATABASE_URL, FRONTEND_DIST_DIR
      urls.py: /admin/, /api/health/, /api/metrics/, /api/auth/, nested pet apps, /api/reminders/, /api/medications/due-doses/, and SPA catch-all
      tests.py: Health, metrics, and SPA root route tests
    accounts/:
      models.py: Custom User model with roles (PET_OWNER, VETERINARIAN) & clinic/license fields
      serializers.py: Registration, login, user profile, profile update (ProfileUpdateSerializer: email change needs current password, vet-only fields), change-password, and password-reset serializers
      views.py: RegisterView, LoginView, LogoutView, ChangePasswordView, CurrentUserView (GET + PATCH own details, PET-20), PasswordResetRequestView (throttled), PasswordResetConfirmView
      urls.py: /api/auth/{register,login,logout,change-password,me,password-reset,password-reset/confirm}/
      admin.py: UserAdmin configuration
      tests.py: US-15, US-23, US-22 & US-20 registration, login, role routing, token, password-reset and profile-update tests
    pets/:
      models.py: Pet (owner FK, name, species, breed, birth_date + is_estimate, weight_kg, photo as JPEG bytes)
      serializers.py: PetSerializer validation + process_photo (JPEG/PNG/WebP ≤5 MB → upright, ≤512 px JPEG, EXIF stripped); read-only my_access + owner_name
      access.py: accessible_pets(user) — the one access rule: own pets + pets shared with the user (PET-16/21), annotated with my_access OWNER/EDIT/RECORD/VIEW; can_edit, can_record_care, owner_or_author (medicines + reminders)
      permissions.py: CanUsePetRecords (any access reads; a viewset's care_actions also allow RECORD; other writes need owner/EDIT), PetProfilePermission (only owners add; only the owner edits/deletes), IsPetOwner (owner-only all-pets lists)
      views.py: PetViewSet, queryset = accessible_pets(request.user) (pets the user can't reach → 404)
      urls.py: /api/pets/ (GET, POST) and /api/pets/<id>/ (GET, PATCH, DELETE)
      tests.py: PET-1 (US-1) create/list/edit/delete, isolation, roles, validation, photo tests
    medications/:
      models.py: Medication (pet FK, name, dosage, frequency, dose_times, start/end date, notes, optional visit FK from PET-11) + DoseLog (one given dose per scheduled slot)
      serializers.py: MedicationSerializer + DoseSerializer validation
      views.py: MedicationViewSet nested under a pet via accessible_pets; mark_dose / undo_dose actions; DueDosesView (/api/medications/due-doses/)
      due.py: due_doses(user, now) — today's daily doses whose time passed and aren't given, read live from the schedule (PET-5, US-4 AC3)
      urls.py: /api/pets/<pet_id>/medications/ (CRUD) + /<id>/doses/ (POST) + /<id>/doses/<dose_id>/ (DELETE)
      tests.py: PET-4 (US-4) medication CRUD, isolation, dose marking/undo tests + PET-5 due-dose tests
    symptoms/:
      models.py: SymptomLog (pet FK, occurred_at, description, notes, severity, status, created_by) + SymptomAttachment (photo/video bytes in the DB)
      media.py: read_attachment — photo via process_photo (1280 px) or video by header (MP4/MOV ftyp, WebM EBML, ≤10 MB)
      views.py: SymptomViewSet nested under a pet via accessible_pets; ?status= filter; author-only edit/delete; attachments upload/download/delete actions (≤3 files, ≤1 video)
      urls.py: /api/pets/<pet_id>/symptoms/ (CRUD) + /<id>/attachments/ (POST) + /<id>/attachments/<att_id>/ (GET, DELETE)
      tests.py: PET-6 (US-6) records, filter, author-only, files, limits, access tests
    care/:
      models.py: CareRecord (pet FK, category VACCINE/FLEA_TICK/DEWORMING/OTHER, name, given_on, next_due, given_by, notes, created_by)
      status.py: replaced_ids (a later dose of the same care replaces the earlier one) + due_status (OVERDUE / DUE_SOON within 30 days / UP_TO_DATE)
      views.py: CareViewSet nested under a pet via accessible_pets; ?category= filter; author-only edit/delete
      urls.py: /api/pets/<pet_id>/care/ (CRUD)
      tests.py: PET-3 (US-3) records, validation, due status, filter, author-only, access tests
    medical_file/:
      timeline.py: build_timeline(pet) — one event per care record (GIVEN), medication (STARTED, ENDED once past), symptom (NOTED, local time), weight (WEIGHED), vet visit (VISITED) and document (ADDED, on its document date); newest first. One function per source
      views.py: MedicalFileView, GET /api/pets/<pet_id>/medical-file/ (read-only, via accessible_pets)
      tests.py: PET-2 (US-2) sources, order, history, access tests
    reminders/:
      models.py: Reminder (pet FK, kind MEDICATION/VACCINATION/TREATMENT/VET_VISIT, title, due_at, repeat NONE/WEEKLY/MONTHLY/YEARLY, optional medication FK, notes, done_at/done_by/done_notes); can_be_marked_done (from its due day), mark_done(user, done_at, note) (creates the next repeat from due_at)
      recurrence.py: next_due(due_at, repeat) — pure date step in local wall-clock time, month-end clamp
      serializers.py: ReminderSerializer (medication limited to the URL's pet; done reminders locked; is_due, can_mark_done, medication_name, done_notes read-only) + MarkDoneSerializer (done_at ≤ now + 5 min, note ≤ 300)
      views.py: ReminderViewSet nested under a pet (?status=open|done; done/ action with a row lock, optional done_at + note, "already done" names who and when) + AllRemindersView (/api/reminders/, ?due=1)
      urls.py: /api/pets/<pet_id>/reminders/ (CRUD) + /<id>/done/ (POST)
      tests.py: PET-5 (US-5) CRUD, validation, ordering, done + repeat, due-day rule, medicine link, all-pets list, access tests + PET-18 done time/note/who tests
    sharing/:
      models.py: PetAccess (pet FK, user FK, level VIEW/RECORD/EDIT, granted_by, granted_at; one per pet and user) — vets, family and caregivers
      serializers.py: find_person (any active account by exact email, any case; never yourself, never a blank email), person_name (vets with "Dr."), author_line (who added a visit/document: "Dr. … · Clinic", "Name (owner)", "A deleted account"), PersonCardSerializer (lookup answer), AccessSerializer (create by email, then only level changes; person_*, role, clinic_name, user_id)
      views.py: AccessViewSet nested under a pet, owner only (others with access 403, no access 404); lookup action; create + lookup throttled ("share_lookup", 100/hour per user)
      urls.py: /api/pets/<pet_id>/access/ (GET, POST) + /<id>/ (PATCH, DELETE) + /lookup/?email= (GET)
      tests.py: PET-16 (US-16) grant/list/change/revoke, lookup, owner-only, throttle, access rule, enforcement on every pet endpoint; PET-21 (US-21) caregivers, record-care level, shared pets in due lists, revoke
    summary/:
      summary.py: build_summary(pet, today) — PET-10 "At a glance": active medicines, care overdue/due within 30 days (not replaced), open symptoms, newest 5 timeline events, newest 3 documents (PET-7); reuses care/status, Medication.is_active_on, build_timeline (PET-9 can reuse it)
      views.py: SummaryView, GET /api/pets/<pet_id>/summary/ (read-only, via accessible_pets)
      tests.py: PET-10 (US-10) each block's rule and access tests
    visits/:
      models.py: VetVisit (pet FK, visit_date, reason, diagnosis, treatment, recommendations, created_by); its prescriptions are Medication rows linked by Medication.visit (SET_NULL)
      serializers.py: VisitSerializer (date not future / not before birth, one of diagnosis/treatment/recommendations, author line, mine) + PrescriptionLineSerializer (MedicationSerializer rules + days); create saves the visit and its medicines in one transaction; prescriptions on create only
      views.py: VisitViewSet nested under a pet via accessible_pets; edit access writes; owner-or-author edit/delete (like medicines)
      urls.py: /api/pets/<pet_id>/visits/ (CRUD)
      tests.py: PET-11 (US-11) visits, rules, author line, access, prescriptions → medicines, all-or-nothing, delete keeps medicines
    documents/:
      models.py: Document (pet FK, name, doc_type LAB/IMAGING/REPORT/PRESCRIPTION/VACCINE_CERT/INSURANCE/OTHER, document_date, notes, kind PDF/IMAGE, content_type, data bytes in the DB, size, created_by = uploader, uploaded_at)
      files.py: read_document — PDF by its %PDF- header (kept as is) or a photo via process_photo (2400 px, EXIF stripped); ≤10 MB; never by file name
      serializers.py: DocumentSerializer (details + write-only file in one request, nothing saved on error; document date not future / not before birth; file can't change on edit; uploaded_by, mine; never the bytes)
      views.py: DocumentViewSet nested under a pet via accessible_pets (?type=, 11 MB request guard, owner-or-author edit/delete) + file/ action (inline, ?download=1 attachment, nosniff, safe filename)
      urls.py: /api/pets/<pet_id>/documents/ (GET, POST) + /<id>/ (GET, PATCH, DELETE) + /<id>/file/ (GET)
      tests.py: PET-7 (US-7) file checks, upload, rules, list/filter, edit, permissions by level, download headers, cross-pet 404
    consultations/:
      models.py: Consultation (pet FK, vet FK SET_NULL, subject, status OPEN/ANSWERED/CLOSED, last_message_at, closed_at; add_message / close / reopen under a row lock) + ConsultationMessage (author, body, M2M to the pet's Documents)
      access.py: visible_consultations(user, pet) — owner sees all the pet's threads, a vet only theirs, others none (on top of accessible_pets); waiting_on / is_waiting_on; inbox(user, pets)
      serializers.py: list/detail (vet_id, vet_name, vet_has_access, owner_name via author_line, waiting_on_me, messages); replies refused once the vet can no longer read the thread, StartConsultationSerializer (vet must be a vet the pet is shared with; thread + first message in one transaction), ReplySerializer; ≤5 of the pet's documents
      views.py: ConsultationViewSet nested under a pet (owner starts; messages/ reply; close/ reopen/ owner only; others 404) + ConsultationInboxView (/api/consultations/, waiting-on-me first, ?waiting=1)
      urls.py: /api/pets/<pet_id>/consultations/ (GET, POST) + /<id>/ (GET) + /<id>/messages/ /close/ /reopen/ (POST)
      tests.py: PET-14 (US-14) start rules, replies + status, close/reopen, privacy (second vet, family, cross-pet, revoke), inbox, not in timeline/summary
  frontend/:
    vite.config.js: Dev server on :5173, proxies /api and /media -> 127.0.0.1:8000
    src/App.jsx: Auth state check (/api/auth/me/) + Living Pet Passport session splash + Landing / Auth / Role Dashboard routing
    src/main.jsx: React 18 entry point
    src/styles.css: Legacy base reset + remaining CRUD sub-form styles (retire dead selectors as forms migrate into src/styles/)
    src/styles/:
      tokens.css: Single source of truth for :root design tokens (mirrors design-system/petpulse/MASTER.md) + .pp-splash
      landing.css: Landing page styles (.pp-*)
      auth.css: AuthPage, ForgotPasswordForm, ResetPasswordPage styles (.ppa-*)
      owner-dashboard.css: OwnerDashboard, PetList, TodaySummary, ReminderBell styles (.ppo-*)
      pet-profile.css: PetProfile, RecordSection folder tabs, all 8 medical panel layouts & AtAGlance triage board (.ppp-*)
      reminders-overview.css: Owner Reminders hub styles (.ppr-*)
      account.css: Role-adaptive AccountDetailsCard & ChangePasswordCard studio styles (.ppu-*)
      vet-dashboard.css: VetDashboard clinical portal & SharedPatients roster styles (.ppv-*)
    src/ui/:
      Icons.jsx: Shared inline SVG icon set + Sparkline (never embed structural emojis or ad-hoc SVGs in page components)
      useLandingScroll.js: Smooth rAF full-viewport scroll glide + direction-aware viewport spawns for LandingPage
      useAuthParticles.js: Auto-sleeping 60fps canvas particle arcs from auth inputs to the live credential card
      AuthShowcase.jsx: Live obsidian-forest credential card & passport spine for AuthPage
      PetProfileNav.jsx: Section metadata (icons + plain-English descriptions) and accessible folder tab dock
      PetRecordCards.jsx: Shared medical record UI primitives (DateLeaf, TimelineNode, PersonAvatar, EmptyState)
      AtAGlanceCards.jsx: Clinical triage status pill, semantic quadrants, and structured exam-room rows (incl. DocumentGlanceRow)
      ConsultationCards.jsx: PET-14 ThreadCard, MessageBubble (owner terracotta / vet teal, author named), ConsultationStatusPill, DocumentPicker
      DocumentCards.jsx: PET-7 DocumentCard (preview, type, name, document date leaf, uploader, actions) + DocumentThumb (photo or brass PDF sheet)
      RemindersOverviewCards.jsx: Notification pill, 3-tile bento summary, dose-due & calendar-leaf reminder cards
      AccountCards.jsx: AccountSettingsHeader, AccountIdentityBanner, PasswordInput (show/hide), PasswordRuleChecklist
      VetClinicCards.jsx: VetClinicHeader practice KPI strip, PatientRosterCard, PatientsEmptyState
    src/lib/:
      api.js: Fetch wrapper & JWT token storage helpers (sends FormData as multipart)
      recordsChanged.js: notifyRecordsChanged(petId) / onRecordsChanged(petId, cb) cross-section refresh bus
      medicalFile.js: Medical file month grouping (groupByMonth, monthLabel)
      careNames.js: Vaccine/treatment name suggestions per species and category
      petAge.js: Pet age + local-date helpers (localToday, showDate, showDateTime) from YYYY-MM-DD strings (no UTC shift)
      account.js: Account details form helpers (editableFields, formFrom, changedFields, needsPassword, clearError)
      sharing.js: Sharing labels and permission rules (LEVELS, levelLabel, personLabel, roleLabel, isOwner, canEdit, canRecordCare, canChange, sharedBy, splitPets)
      glance.js: At a glance formatting lines (medLine, careLine with overdue in words, symptomLine)
      visits.js: Vet visit helpers (blankPrescription, prescriptionBody, lineErrors, visitDetails)
      reminders.js: Reminder type/repeat labels, defaultDueAt, reminderStatus, doneBody, petpulse:due-changed event
      dueAlerts.js: Pure alert helpers (reminder/dose alert keys + kind, what's new, notification text)
      dashboard.js: Owner dashboard rules (greeting, relativeDay, petStatus, nextUp)
      fx3d.js: Pure 3D helpers (tiltAt for pet-card tilt, petTag maps a pet to its CollarTag3D)
      weights.js: Weight history sorting, deltas, overall % change, and chart point scaling
      consultations.js: PET-14 STATUS labels, statusTone, vetChoices (vets from the Sharing list), canReply, replyBlockedReason, messageBody, sortInbox, POLL_MS
      documents.js: Document types and labels, fileSizeLabel, checkFile (same rules as the server), documentBody (upload FormData), filterByType, downloadName
    src/hooks/:
      useTilt.js: Hook that tilts a pet card toward the mouse (mouse only, off with reduced motion)
      useOpenReminders.js: Hook loading all open reminders for the Today strip and pet cards (refreshes on petpulse:due-changed)
      useDueAlerts.js: Hook that polls due reminders + doses every 60 s, feeds the bell, shows browser notifications once
      useDocumentFile.js: PET-7 View (new tab) / Download of a protected document file with the token + useFileUrl (blob URL for thumbnails)
      usePolling.js: PET-14 run a load now and every 30 s while enabled and the browser tab is visible
      usePetDocuments.js: PET-14 the pet's documents, for attaching to consultation messages
      useConsultationInbox.js: PET-14 the user's consultations (vet inbox), waiting first, with waitingCount for the sidebar
    src/tests/:
      "*.test.js": 15 Node unit test suites (77 tests) covering all pure helpers in src/lib/ (auto-discovered by `npm test`)
    src/components/:
      ThreeLayerShell.jsx: Exports the PulseMark logo (legacy wrapper retired from all pages)
      LandingPage.jsx: Landing page (free-spinning 3D collar tag + pet switcher, clinical folder + OCR scan demo, owner/vet sync board, roadmap)
      AuthPage.jsx: Sign-in & role-based registration form (Pet Owner vs Veterinarian) with live credential showcase & particle stream
      ForgotPasswordForm.jsx: Request a password-reset link
      ResetPasswordPage.jsx: Set a new password from a reset link
      OwnerDashboard.jsx: Obsidian-forest sidebar + warm linen workspace (My pets + Shared with me, Reminders hub, Account settings, direct pet-section deep linking)
      PetList.jsx: Pet passport cards (species band, "Shared by …" on others' pets, overdue/next status), empty state, PetAvatar, SPECIES labels
      TodaySummary.jsx: Dashboard Today bento strip (doses due, overdue reminders, next up)
      PetForm.jsx: Shared add/edit pet form with photo picker
      PetProfile.jsx: Warm ivory passport hero with free-spinning 3D collar tag + animated 10-tab clinical folder (accepts initialSection + children slot for vet AtAGlance)
      RecordSection.jsx: Folder-tabbed sheet inside PetProfile (with PetSectionContext + #<id>-section hash deep links) and standalone accordion fallback
      MedicationsPanel.jsx: Today's pill organizer tile board + 2-column apothecary Rx cards (mark/undo doses, reloads on recordsChanged)
      MedicationForm.jsx: Add/edit medication form
      SymptomsPanel.jsx: 2-column severity triage cards + status filter, resolve/reopen, delete, photo/video thumbnails
      SymptomForm.jsx: Add/edit symptom form with photo/video picker (saves record, then uploads files one by one)
      AttachmentView.jsx: Fetches a symptom file with the token and shows it from a blob URL
      MedicalFilePanel.jsx: Connected vertical clinical timeline spine by month, type filter, newest/oldest sort, event details dialog (PET-19)
      FileEventDetails.jsx: One timeline event's full details fetched from its record endpoint
      CarePanel.jsx: Passport stamp status grid (Coming up) + 2-column stamp history grid with category filter
      CareForm.jsx: Add/edit vaccination or treatment form (name suggestions from src/lib/careNames.js)
      VisitsPanel.jsx: Clinic folio cards with date leaf, structured detail sub-cells, and teal Rx prescription strip
      VisitForm.jsx: Add/edit visit form; on add, prescription rows (each becomes a medicine), field & row errors
      DocumentsPanel.jsx: PET-7 Documents section (type filter, file sheet cards with photo thumbnails, View/Download, edit/delete by owner-or-uploader)
      DocumentForm.jsx: Upload (file + name, type, document date, notes) or edit details; client file check, field errors, uploading state
      ConsultationsPanel.jsx: PET-14 Consultations tab (owner and vets only): the pet's threads, New consultation (owner), opens a thread in place
      ConsultationForm.jsx: PET-14 ask a vet from the pet's care team (or "Share with a vet first" → Sharing), subject, question, documents
      ConsultationThread.jsx: PET-14 one thread: messages oldest first, reply with documents, Mark resolved / Reopen (owner); polls every 30 s
      VetConsultations.jsx: PET-14 vet portal inbox (Waiting for me / All), thread inline, "Open <pet>'s chart"
      RemindersPanel.jsx: 2-column calendar date-leaf cards (Upcoming / History), status badges, mark-done dialog, edit/delete
      ReminderForm.jsx: Add/edit reminder form (type, title, date+time, repeat, linked medicine for Medication)
      RemindersOverview.jsx: Multi-pet Care Schedule Hub (bento KPI filters, pet filter pills, due doses, overdue & upcoming cards that deep-link straight to pet Meds/Reminders)
      ReminderBell.jsx: Top-bar bell with due count
      VetDashboard.jsx: Clinical teal & obsidian-forest Vet portal (live sidebar quick-jump charts, Consultations inbox with waiting count, practice overview strip, SharedPatients, PetProfile + AtAGlance, Account settings)
      SharedPatients.jsx: Searchable & species-filterable 2-column clinical patient roster cards
      AtAGlance.jsx: Exam-room clinical triage board (live status pill, collapsible, 5 color-coded quadrants incl. Recent documents, structured rows & deep links)
      SharingPanel.jsx: 2-column Care Team directory grid with role avatars, inline permission selector, and remove confirm dialog
      ShareForm.jsx: Share a pet: exact email → Find shows name + role (+ clinic) → level → Share
      UserProfileMenu.jsx: Top-right profile dropdown menu
      AccountDetailsCard.jsx: Member passport identity banner + detail tiles / edit form with email-change password verification (PET-20)
      ChangePasswordCard.jsx: Password update card with show/hide eye toggles & live requirement checklist

completed_work:
  - Backend foundation, health/metrics endpoints (/api/health/, /api/metrics/), and unified SPA serving
  - Milestone 1 auth & roles:
      - PET-15 (US-15): Registration, JWT login, logout, /api/auth/me/, change password
      - PET-23 (US-23): PET_OWNER vs VETERINARIAN roles and role-based dashboard routing
      - PET-22 (US-22): Forgot/reset password (1-hour links; console email backend until SMTP is set in .env). Docs in docs/PET-22-password-reset/
      - PET-20 (US-20): View and update own account details (PATCH /api/auth/me/; email change needs the current password; username and role fixed). Docs in docs/PET-20-profile-update/
  - GitHub Actions CI/CD (.github/workflows/CICD.yml) with backend-ci, frontend-ci and dora-metrics; runs only on push to main, i.e. merged PRs (deploy job removed with Render)
  - Jira Gantt timeline structured into 5 Milestone Epics (PET-24 to PET-28) wrapping PET-1 to PET-23
  - Figma Design code layer + FigJam screens flow diagram
  - Landing redesign (3D collar tag, 3D record stack) and unified sage/ink/cobalt theme across all screens
  - Milestone 2:
      - PET-1 (US-1): Pet profiles (create, list, edit, delete, photo). Docs in docs/PET-1-pet-profiles/
      - PET-4 (US-4): Medications and daily dose tracking. Docs in docs/PET-4-medications/
      - PET-6 (US-6): Symptom log with photos/video (vet access via PET-16). Docs in docs/PET-6-symptoms/
      - PET-3 (US-3): Vaccinations and periodic treatments with due status (reminders in PET-5, vet access via PET-16). Docs in docs/PET-3-vaccinations-treatments/
      - PET-2 (US-2): Medical file timeline over care, medications and symptoms (vet visits, documents and vet access in later stories). Docs in docs/PET-2-medical-file/
      - PET-5 (US-5): Reminders (4 types, repeat, mark done from the due day, medicine link), all-pets tab, bell + browser notifications incl. due medicine doses (US-4 AC3). Docs in docs/PET-5-reminders/
      - PET-18 (US-18): Tracking done treatments on reminders: real done time, who, note, History tab, status badges, "already done by … at …". Docs in docs/PET-18-treatment-tracking/
      - PET-19 (US-19): Chronological history on the medical file: event details in a dialog, newest/oldest dropdown, all type filters, live reload (visits, documents, vet access in later stories). Docs in docs/PET-19-chronological-history/
  - Milestone 3:
      - PET-16 (US-16): Vet access per pet (grant by exact email with confirmation, VIEW/EDIT, change, revoke at once), enforced on every pet endpoint; vet portal Shared patients. Docs in docs/PET-16-vet-access/
      - PET-21 (US-21): Sharing with family and caregivers (any account by email, VIEW / RECORD "record care" / EDIT, one Sharing section, Shared with me on the dashboard, buttons follow the level). Docs in docs/PET-21-family-sharing/
  - Milestone 4:
      - PET-10 (US-10): Vet opens a shared patient: At a glance (summary endpoint) + the owner's sections with buttons by level. Documents join with PET-7. Docs in docs/PET-10-vet-medical-file/
      - PET-11 (US-11): Vet visit summaries (date, reason, diagnosis, treatment, recommendations, author) with prescriptions that become linked medicines in one save; Vet visits section, medical file events. Docs in docs/PET-11-visit-summary/
      - PET-14 (US-14): Consultations with a vet — private owner ↔ vet threads per pet (vet chosen from the pet's care team), status Waiting for the vet / Answered / Closed, replies with the pet's documents attached, vet portal inbox with waiting count, 30 s polling. Docs in docs/PET-14-vet-consultations/
  - Milestone 5 (moved earlier):
      - PET-7 (US-7): Medical documents (PDF/photo ≤10 MB checked by content, name, type, document date, notes; stored in the DB; View/Download behind the access check; owner-or-uploader edit/delete); Documents section, medical file events on the document date, Recent documents in At a glance. Docs in docs/PET-7-medical-documents/
  - Owner dashboard + pet page refresh (Today strip, richer pet cards, pet hero, jump links, press/hover motion). Docs in docs/UI-owner-redesign/
  - Full "Living Pet Passport" UI redesign & frontend modularization across Landing, Auth, OwnerDashboard, PetProfile (8 bespoke medical section layouts + AtAGlance triage board), RemindersOverview, Account Settings, and VetDashboard. Design spec in design-system/petpulse/MASTER.md; frontend/src/ organized into components/, ui/, styles/, lib/, hooks/, and tests/.
  - Each user story's spec.md, plan.md and todo.md live in docs/PET-<n>-<slug>/

roadmap_milestones:
  - PET-24 (Milestone 1): Registration & Account Management (PET-15, PET-23, PET-22, PET-20 done)
  - PET-25 (Milestone 2): Pet Profile & Full Medical Management (PET-1, PET-4, PET-6, PET-3, PET-2, PET-5, PET-19, PET-18 done; PET-17, 12)
  - PET-26 (Milestone 3): Sharing Pet Info, Access Control & Summary Export (PET-16, PET-21 done; PET-9)
  - PET-27 (Milestone 4): Veterinarian Collaboration & Consultations (PET-10, PET-11, PET-14 done)
  - PET-28 (Milestone 5): Medical Documents, AI OCR & Nearby Clinics/Parks Map (PET-7 done; PET-8, 13)

instructions_for_claude:
  commands:
    backend_tests: ".venv/bin/python backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing summary visits documents consultations --verbosity=1"
    backend_coverage: ".venv/bin/coverage run --rcfile=.coveragerc backend/manage.py test petpulse_core accounts pets medications symptoms care medical_file reminders weights sharing summary visits documents consultations && .venv/bin/coverage report --rcfile=.coveragerc"
    backend_check: ".venv/bin/python backend/manage.py check"
    frontend_tests: "cd frontend && npm test"
    frontend_build: "cd frontend && npm run build"
    frontend_dev: "cd frontend && npm run dev"
    backend_dev: ".venv/bin/python backend/manage.py runserver"
  coding_rules:
    - Always run backend tests, frontend tests (`npm --prefix frontend test`), and frontend build (`npm --prefix frontend run build`) after edits before claiming work is complete.
    - Before designing or modifying any UI page/component, ALWAYS read `design-system/petpulse/MASTER.md` and follow the "Living Pet Passport" design system (oat linen, obsidian forest, terracotta for Owners, clinic teal for Vets, Calistoga + Inter + JetBrains Mono, WCAG AA contrast, no emojis as structural UI icons, prefers-reduced-motion).
    - Strict frontend modularity — keep styling, visual helpers, pure logic, hooks, and tests separated:
        - Put page-scoped CSS in `frontend/src/styles/<page>.css` importing `./tokens.css` (with a strict class prefix per page), and delete superseded legacy rules from `frontend/src/styles.css`.
        - Zero static inline `style={{ ... }}` in JSX (only dynamic runtime values such as CSS stagger vars, progress %, or pet enamel hex).
        - Put shared SVG icons, purely presentational card sub-components, and visual/animation hooks in `frontend/src/ui/` so page components in `frontend/src/components/` stay short and focused on state, API calls, and business flow.
        - Put pure domain/formatting functions in `frontend/src/lib/`, reusable data/interaction hooks in `frontend/src/hooks/`, and Node unit tests (`*.test.js`) in `frontend/src/tests/`.
    - Never break existing role-based routing (PET_OWNER -> OwnerDashboard, VETERINARIAN -> VetDashboard), unauthenticated blocking on protected routes, or CollarTag3D.jsx's free-spinning physics.
    - Never commit secrets, .env files, db.sqlite3 changes unrelated to migrations, or generated build/static folders.
    - Reference Jira issue keys (e.g., PET-20) in commit messages so Jira Development & DORA tracking link commits/builds/deployments automatically.
    - Always understand what you are building, don't just generate code, feel free to grill me as much as you want.
    - I like Modularity in coding, seperating logic and making it simple.
    - use Agent Skills if you feel they will help, especially Agent-skills.
    - I like clean code, clean architecture, and clean code structure.
    - Don't over-engineer, keep it simple.
    - I'm a Software Engineering student, this is my Final Year project. I have to document everything we do including metrics, Jira tickets, and more.
    - we work using the scrum technique, we develop each user story fully before moving to the next one.
    - Per user story, write docs/PET-<n>-<slug>/{spec,plan,todo}.md before coding, and keep todo.md ticked as work lands.
    - Anything that belongs to a pet (medications, vaccinations, symptoms...) goes in its own Django app, nested under /api/pets/<pet_id>/, and loads the pet through pets.access.accessible_pets so a pet the user can't reach answers 404.
    - A new backend app must be added to INSTALLED_APPS, the test list in .github/workflows/CICD.yml, and the backend_tests/backend_coverage commands above.
    - Commit new migrations together with the model change that needs them.
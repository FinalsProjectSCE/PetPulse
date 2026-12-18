# PetPulse Architecture: File Map

What each backend app and frontend file does. Moved out of `CLAUDE.md` so it is read on demand instead of with every request.
Update this file when you add, rename or change the role of a file.

```yaml
repository_structure:
  docs/:
    פרוייקט גמר.docx: Course requirements document (Hebrew), the source of truth for US-1..US-23, FR01–FR22, NFR01–NFR07 and the milestones
    PET-<n>-<slug>/: spec.md, plan.md and todo.md per user story
  render.yaml: Render Blueprint for the Django API (free plan; migrate + Gunicorn on start; DATABASE_URL, DJANGO_EXTRA_ORIGINS, FRONTEND_URL set in the Render dashboard)
  backend/:
    manage.py: Django CLI entry point
    petpulse_core/:
      settings.py: Core settings, JWT, CORS, WhiteNoise, DATABASE_URL, FRONTEND_DIST_DIR, deploy hosts/origins (RENDER_EXTERNAL_HOSTNAME, DJANGO_EXTRA_ORIGINS)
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
    wrangler.toml: Cloudflare Pages project "petpulse" (deploys dist/; BACKEND_ORIGIN = the Render API URL)
    functions/api/[[path]].js: Cloudflare Pages Function forwarding /api/* to BACKEND_ORIGIN (production twin of the Vite proxy)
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
```

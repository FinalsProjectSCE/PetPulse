# PetPulse Roadmap

Last updated: 2026-12-05. Story numbers: PET-<n> = US-<n> (see `CLAUDE.md` for the FR of each story).
Each story's spec, plan and checklist live in `docs/PET-<n>-<slug>/`.

## Done

| Milestone | Story | What it delivered | Docs |
|-----------|-------|-------------------|------|
| M1 (PET-24) | PET-15, PET-23 | Registration, login, roles, role-based dashboards | — |
| M1 | PET-22 | Forgot / reset password | `PET-22-password-reset/` |
| M1 | PET-20 | View and update own account details | `PET-20-profile-update/` |
| M2 (PET-25) | PET-1 | Pet profiles with photo | `PET-1-pet-profiles/` |
| M2 | PET-4 | Medications and daily dose tracking | `PET-4-medications/` |
| M2 | PET-6 | Symptom log with photos / video | `PET-6-symptoms/` |
| M2 | PET-3 | Vaccinations and treatments with due status | `PET-3-vaccinations-treatments/` |
| M2 | PET-2 | Medical file timeline | `PET-2-medical-file/` |
| M2 | PET-5 | Reminders, bell, browser notifications | `PET-5-reminders/` |
| M2 | PET-18 | Tracking done treatments | `PET-18-treatment-tracking/` |
| M2 | PET-19 | Chronological history with event details | `PET-19-chronological-history/` |
| M3 (PET-26) | PET-16 | Vet access per pet (VIEW / EDIT), enforced everywhere | `PET-16-vet-access/` |
| M3 | PET-21 | Sharing with family and caregivers (VIEW / RECORD / EDIT) | `PET-21-family-sharing/` |
| M4 (PET-27) | PET-10 | Vet opens a shared patient: At a glance + full sections | `PET-10-vet-medical-file/` |
| M4 | PET-11 | Vet visit summaries with prescriptions that become medicines; the pet's owner can also edit or delete visits | `PET-11-visit-summary/` |
| M4 | PET-14 | Consultations with a vet: private owner ↔ vet threads, documents attached, vet inbox | `PET-14-vet-consultations/` |
| M5 (PET-28) | PET-7 | Medical documents (PDF / photo), in the medical file and At a glance | `PET-7-medical-documents/` |
| — | UI | "Living Pet Passport" redesign across all screens (PR #38) | `design-system/petpulse/MASTER.md`, `UI-owner-redesign/` |

## Next, in the agreed order

1. **PET-9: Medical summary and PDF export** (US-9), Milestone 3. Can reuse `summary.build_summary`; PET-7 documents are now available.
2. **PET-8: AI extraction from documents (OCR)** (US-8), Milestone 5. Builds on PET-7.
3. **PET-13: Nearby clinics and dog parks map** (US-13), Milestone 5. Independent; can move.

Also in Milestone 2 per Jira: PET-17 and PET-12 (no branch for either on this machine; check Jira before closing the milestone).

## Open questions

None right now.

## Before starting the next story

1. New branch created from the latest `main` (`git merge-base --is-ancestor origin/main HEAD`).
2. Start a fresh Claude session for the story (`/clear`), so earlier stories' context isn't re-sent.
3. Paste the story (Hebrew from `docs/פרוייקט גמר.docx` is fine) to start design → docs → TDD → final review.

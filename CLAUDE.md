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
    database: DATABASE_URL wins (any PostgreSQL URL, e.g. the Supabase session pooler with ?sslmode=require, set in git-ignored backend/.env); else DB_ENGINE=sqlite (default, backend/db.sqlite3) | postgres | mssql. `manage.py test` always uses SQLite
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
    hosting: >
      Browser -> Cloudflare Pages (frontend, https://petpulse-2u2.pages.dev) -> Render (Django API,
      https://petpulse-api-4plj.onrender.com) -> Supabase (PostgreSQL via DATABASE_URL, session pooler).
      Pages serves frontend/dist and its Function functions/api/[[path]].js forwards /api/* to BACKEND_ORIGIN
      in frontend/wrangler.toml, so the browser only talks to Pages (no CORS). Render settings in render.yaml;
      DATABASE_URL, DJANGO_EXTRA_ORIGINS and FRONTEND_URL (both = the Pages URL) are set in the Render dashboard.
    deploys: >
      Backend: Render redeploys petpulse-api on every push to main (auto-deploy, migrations run on start).
      Frontend: the deploy-frontend CI job runs `wrangler pages deploy` after backend-ci and frontend-ci pass
      (needs GitHub secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID). Manual: from frontend/,
      `npm run build && npx wrangler pages deploy --branch main`.
    ci_cd: .github/workflows/CICD.yml
    tracked_metrics:
      - Lead Time for Changes
      - Deployment Frequency
      - MTTR (Mean Time to Recovery)
      - Change Failure Rate
      - Build Success Rate
      - Test Coverage (coverage.xml + .coveragerc)

project_layout:
  full_file_map: docs/ARCHITECTURE.md (what every backend and frontend file does; read the parts you need before working in an area)
  backend/: Django project petpulse_core/ + one app per area (accounts, pets, medications, symptoms, care, medical_file, reminders, weights, sharing, summary, visits, documents, consultations). The one access rule is pets/access.py accessible_pets(user)
  frontend/src/: components/ (pages and panels: state, API calls, flow), ui/ (presentational cards, icons, visual hooks), styles/ (tokens.css + one prefixed stylesheet per page), lib/ (pure helpers), hooks/ (data/interaction hooks), tests/ (Node unit tests for lib/)

completed_work:
  status: Done stories are listed under roadmap_milestones below; each has spec/plan/todo in docs/PET-<n>-<slug>/
  other:
    - CI/CD in .github/workflows/CICD.yml (backend-ci, frontend-ci, deploy-frontend, dora-metrics); runs only on push to main, i.e. merged PRs; deploy-frontend publishes to Cloudflare Pages, Render deploys the API itself
    - Jira Gantt with 5 Milestone Epics (PET-24 to PET-28) wrapping PET-1 to PET-23; Figma design + FigJam screens flow
    - Full "Living Pet Passport" UI redesign across all screens (spec in design-system/petpulse/MASTER.md); owner dashboard refresh docs in docs/UI-owner-redesign/
    - Password reset emails use the console backend until SMTP is set in .env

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
    - When you add, rename or change the role of a file, update docs/ARCHITECTURE.md (not this file).

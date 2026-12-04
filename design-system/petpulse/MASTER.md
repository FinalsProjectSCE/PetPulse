# PetPulse Design System — "The Living Pet Passport"

> **Global Source of Truth (`MASTER.md`)** for PetPulse UI/UX.  
> Crafted with `ui-ux-pro-max` and established on the Landing Page ([LandingPage.jsx](../../frontend/src/components/LandingPage.jsx), [landing.css](../../frontend/src/components/landing.css), [CollarTag3D.jsx](../../frontend/src/components/CollarTag3D.jsx)).  
> Use this file when styling `AuthPage`, `ResetPasswordPage`, `OwnerDashboard`, `VetDashboard`, and all future views so the entire app shares one unmistakable identity.

---

## 1. Visual Direction & Mood

- **Concept:** **The Living Pet Passport** — blends heirloom linen-and-brass warmth (*Nature Distilled*) with crisp Apple-grade modular cards (*Bento Grid Showcase*) and clinical veterinary clarity.
- **Emotional tone:** Calm, tactile, trustworthy, modern, warm — never sterile hospital white and never generic startup blue.
- **Role visual language:**
  - **Owner actions & primary CTAs:** Warm **Terracotta Collar** (`#b5461f`)
  - **Veterinary / clinical / live-sync / verified states:** **Clinic Teal** (`#0f766e` on light, `#5eead4` on dark)
  - **Passport authenticity accents (tag rims, stamps, ambient warmth):** **Brass** (`#c9a44c`)

---

## 2. Color Tokens (WCAG AA Verified)

All landing tokens are currently scoped inside `.pp` in `frontend/src/components/landing.css`. When migrating the full app, promote these into `:root` in `frontend/src/styles.css`.

### Surfaces & Ink
| Role | Hex / Value | CSS Variable | Notes |
|------|-------------|--------------|-------|
| Primary Light Canvas | `#f8f4ed` | `--pp-linen` | Warm oat linen page background |
| Secondary Warm Surface | `#efe7da` | `--pp-oat` | Strips, subtle containers, active light nav pill |
| Translucent Card | `rgba(255, 255, 255, 0.88)` | `--pp-card` | Frosted bento & roadmap cards |
| Solid Card | `#ffffff` | `--pp-card-solid` | High-clarity sheets, role cards, data rows |
| Primary Dark Canvas | `#111a16` | `--pp-forest` | Obsidian forest showcase bands / dark accents |
| Elevated Dark Surface | `#1a2621` | `--pp-forest-2` | Dark interactive chrome |
| Primary Text (Light) | `#16201c` | `--pp-ink` | ~15:1 contrast on linen |
| Secondary Text (Light) | `#4b5953` | `--pp-ink-2` | ~6.4:1 contrast on linen |
| Primary Text (Dark) | `#f4efe6` | `--pp-on-dark` | Warm cream on obsidian forest |
| Secondary Text (Dark) | `#b4c2bb` | `--pp-on-dark-2` | Soft sage-gray on obsidian forest |
| Hairline Border (Light) | `rgba(22, 32, 28, 0.11)` | `--pp-rule` | Card borders & dividers |
| Strong Border (Light) | `rgba(22, 32, 28, 0.22)` | `--pp-rule-strong` | Outlined controls & dashed connectors |
| Hairline Border (Dark) | `rgba(244, 239, 230, 0.14)` | `--pp-rule-dark` | Dark glass cards & footer divider |

### Brand, Role & Semantic Accents
| Role | Hex | CSS Variable | Contrast / Usage |
|------|-----|--------------|------------------|
| Primary CTA / Owner | `#b5461f` | `--pp-terra` | White text = 5.38:1 (AA pass). Terracotta hover: `#963717` (`--pp-terra-hover`), tint: `#fae8df` (`--pp-terra-soft`) |
| Clinic / Vet / Focus | `#0f766e` | `--pp-teal` | White text = 5.4:1 (AA pass). Hover: `#115e59` (`--pp-teal-hover`), tint: `#d9f3ef` (`--pp-teal-soft`) |
| Dark-Surface Teal | `#5eead4` | `--pp-teal-bright` | Eyebrows, badges & active indicators on obsidian forest |
| Brass Accent | `#c9a44c` | `--pp-brass` | 3D collar rim, mini stamps, subtle studio glow |
| Status: OK / Current | `#0f6e4a` on `#dcf4e8` | `--pp-ok` / `--pp-ok-bg` | Valid vaccines, normal labs, given doses |
| Status: Soon / Pending | `#8a4f04` on `#fbebc9` | `--pp-soon` / `--pp-soon-bg` | Upcoming vaccines, doses due today |
| Status: Due / Alert | `#a8241c` on `#fbe0dd` | `--pp-due` / `--pp-due-bg` | Urgent vaccines, above-range lab values |

### 3D Collar Tag Enamel Swatches
- **Dog (Terracotta):** `0xc85a32` (bone shape)
- **Cat (Clinic Teal):** `0x0d9488` (round disc)
- **Puppy / Secondary (Harbor Blue):** `0x2b4570` (bone shape)
- **Rim & Split Ring:** Polished brass `0xc9a44c`

---

## 3. Typography (Tri-Font Stack)

Loaded in `frontend/index.html`:
```html
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Calistoga&family=Fraunces:opsz,wght,SOFT@9..144,400..700,100&family=Instrument+Sans:wght@400..700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
/>
```

| Role | Font Family | CSS Variable | Usage Rules |
|------|-------------|--------------|-------------|
| Display / Headings | `"Calistoga", "Fraunces", Georgia, serif` | `--pp-display` | `font-weight: 400`, `letter-spacing: -0.018em`. Warm editorial headlines (`clamp(2.45rem, 4.4vw, 3.85rem)` H1; `clamp(2rem, 3.6vw, 3.05rem)` H2). Highlight key hero phrase via terracotta `<em>` (`font-style: normal`). |
| Body / UI | `"Inter", "Instrument Sans", system-ui, sans-serif` | `--pp-body` | `1rem` base, `line-height: 1.55`. Use `font-variant-numeric: tabular-nums` on all weights, dates, lab values, and passport cards. |
| Metadata / Stamps / IDs | `"JetBrains Mono", ui-monospace, monospace` | `--pp-mono` | `0.7rem`, `font-weight: 600`, `letter-spacing: 0.1em`, `text-transform: uppercase`. Used for eyebrows, tag IDs (`ID PP-4821`), section numbers, stamps (`ACTIVE`, `VERIFIED`, `AVAILABLE`), and lab/chart axes. |

---

## 4. Surfaces, Radii, Shadows & Ambient Depth

- **Radii:**
  - `--pp-radius-sm: 12px` (data rows, chips, inputs)
  - `--pp-radius-md: 18px` (pet switcher bar, stamp cards)
  - `--pp-radius-lg: 24px` (bento tiles, folder sheet, scanner, role cards)
  - `999px` (buttons, status pills, floating nav capsule, right-edge rail)
- **Card Elevation:**
  - Resting: `inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 1px 2px rgba(22, 32, 28, 0.04), 0 18px 40px -24px rgba(22, 32, 28, 0.22)`
  - Hover lift: `transform: translateY(-3px)` with deeper soft shadow (`--pp-shadow-lift`)
- **Frosted Glass:** `backdrop-filter: blur(12px–18px)` paired with high-opacity translucent fills (`rgba(255, 252, 247, 0.78–0.92)` on light; `rgba(20, 31, 26, 0.78)` or `rgba(255, 255, 255, 0.05)` on dark).
- **Ambient Mesh Glows:** Soft radial-gradient overlays (`pointer-events: none`) combining warm brass, muted terracotta, and subtle teal mist behind hero and dark showcase bands — never behind dense body text in ways that lower contrast.

---

## 5. Signature Components Built on LandingPage

1. **Adaptive Floating Glass Pill Navbar (`.pp-nav-wrap` / `.pp-nav`):**
   - Centered pill capsule with `<PulseMark />` circular badge, pill-highlighted active links, always-visible `Sign in` + `Create account` buttons (including mobile), and a hairline terracotta → brass → teal scroll progress bar along its bottom edge.
   - Automatically switches between frosted light linen and dark obsidian glass (`is-dark`) based on the active section.
2. **Right-Edge Section Snap Rail (`.pp-rail`):**
   - Vertical counter (`01 / 05`) + interactive pips that expand when active and show tooltip pills on hover/focus. Hidden at `≤1120px`.
3. **Live Pet Switcher Bar (`.pp-pet-bar`):**
   - Semantic `role="radiogroup"` bar placed directly **above** the 3D collar tag & passport bento, showing brass-rimmed color swatches + pet name + species.
4. **3-Tile Hero Bento (`.pp-bento-grid`):**
   - **3D Collar Tag Studio (`.pp-tile-tag`):** Dot-grid + radial brass studio backdrop, `<CollarTag3D />` with explicit **`Flip to QR` / `Show front`** button (`aria-pressed`), arrow-key rotation, and crisp **2D SVG fallback** if WebGL fails.
   - **Morphing Passport Card (`.pp-tile-passport`):** Live-synced with `tagFlipped` (`aria-live="polite"`). Front = **Owner Passport** (weight sparkline, vaccine due pill, interactive `Mark given` toggle); Back = **QR Scanned · Triage View** (microchip, rabies status, allergies, primary clinic, masked phone notice).
   - **Next-Up Pulse Strip (`.pp-tile-strip`):** Full-width oat ribbon with `<PulseMark />`, next visit summary, and jump button to the medical folder.
5. **Tactile Clinical Folder + OCR Scanner (`#record`):**
   - Full ARIA `tablist`/`tab`/`tabpanel` with Left/Right/Home/End keyboard navigation (`Vaccines`, `Blood panel`, `Weight log`, `Prescription`, plus dynamic `Scanned report` tab).
   - Paired with a realistic clinic paper receipt that runs a teal OCR laser sweep (`pp-laser-sweep`) and highlights extracted fields (`<mark>`), cleanly cancelled on unmount and instant under `prefers-reduced-motion`.
6. **Live Synced Owner ↔ Vet Split Board (`#sync`):**
   - Side-by-side Owner home actions (`Mark given`, `Log symptom`, `Share live file`) connected by a `SYNCED LIVE` / `PRIVATE` bridge to a reactive Vet exam-room chart that updates in real time.
7. **Passport-Stamped Roadmap (`#roadmap`) & Full-Viewport Closing Showcase (`#start`):**
   - Perforated dashed cards for planned milestones; solid teal-tinted cards with rotated ink seal (`AVAILABLE`, `rotate: -3deg`) for completed milestones; full-screen dark closing card with integrated footer.

---

## 6. Motion & Scroll Architecture (Lessons Preserved)

These implementation details were refined to feel cinematic and bug-free:

- **Full-Viewport Smooth Glide (`LandingPage.jsx`):**
  - On desktop (`>960px` wide and `≥680px` tall), replaces stiff native CSS `scroll-snap-type: y mandatory` with a custom `requestAnimationFrame` glide (`780ms`, `easeInOutCubic`, capped at `1020ms` for multi-section jumps).
  - Normalizes `WheelEvent.deltaMode` (pixel / line / page), absorbs trackpad inertia tails so 1 swipe = 1 section, allows deliberate direction reversal after `320ms`, supports `PageUp`/`PageDown`/`ArrowUp`/`ArrowDown` outside interactive controls, and relaxes to natural document scroll on mobile/short windows.
- **Direction-Aware Viewport Spawns (`data-enter="down" | "up"`):**
  - Never hide elements using React `className` + imperative `classList.add()` (React re-renders overwrite `className`), and never blank an outgoing section immediately on scroll start.
  - Instead, `IntersectionObserver` stamps `data-enter="down" | "up"` directly on each `<section>` once it sweeps **≥20% into view** and deletes `data-enter` **only when 100% offscreen** (`!entry.isIntersecting`).
  - Incoming elements spawn from **bottom → up** (`46px → 0`) when scrolling down and **top → down** (`-46px → 0`) when scrolling up, with staggered `--pp-delay` values.
  - Keyframes animate standalone CSS `translate` / `scale` / `rotate` properties so `animation-fill-mode: both` never blocks `:hover { transform: translateY(-3px); }`.
- **Reduced Motion:** `prefers-reduced-motion: reduce` disables all glides, keyframes, and transitions and renders final readable states immediately.

---

## 7. Accessibility & UI Standards (Apply to Every Page)

- [ ] **No emojis as structural UI icons** — use crisp inline SVGs (or Phosphor/Heroicons) with `aria-hidden="true"` beside visible text.
- [ ] **Visible keyboard focus** — `outline: 3px solid var(--pp-teal); outline-offset: 3px;` on `:focus-visible`.
- [ ] **Contrast ≥ 4.5:1** for all normal text on both light linen and dark obsidian surfaces.
- [ ] **Never color alone** — pair status pills (`ok`, `soon`, `due`) with explicit text labels (`Normal`, `Above range`, `Due in 3 days`).
- [ ] **Single-pointer alternatives (WCAG 2.2 AA)** — any drag/3D/swipe interaction must have an explicit button and keyboard control.
- [ ] **Full ARIA widgets** — tabs include `aria-selected`, `aria-controls`, `aria-labelledby`, and arrow/Home/End navigation; dynamic readouts use `aria-live="polite"` or `role="status"`.
- [ ] **Mobile-safe navigation** — never hide primary auth/navigation actions on small screens without a replacement.

---

## 8. Rollout Blueprint for Future Pages

When styling the rest of PetPulse after features are complete, keep the exact tokens above and adjust **density & motion** per page (creating overrides in `design-system/petpulse/pages/<page>.md` if needed):

| Page / Area | Recommended Layout & Density | Accent Priority | Motion Tier |
|-------------|------------------------------|-----------------|-------------|
| **AuthPage & ResetPasswordPage** | Split-card passport frame (obsidian forest brand panel + crisp white form sheet on warm oat linen). Standard density. | Terracotta primary submit, teal focus rings & role switcher. | Subtle (`200ms` fade/press). No scroll hijacking. |
| **OwnerDashboard & Pet Panels** (`PetProfile`, `MedicalFilePanel`, `WeightPanel`, `MedicationsPanel`, `RemindersPanel`, `SymptomsPanel`, `VetAccessPanel`) | Spacious header with pet selector pills + brass-rimmed tag badge; tabbed linen clinical folder for pet records; dense (`--density 7`) scannable cards & `tabular-nums` tables/charts. | Terracotta primary owner actions, teal clinic badges, semantic `ok`/`soon`/`due` status pills. | Calm micro-motion (`150–250ms` tab/drawer transitions, no scroll-snap). |
| **VetDashboard & SharedPatients** | Clean clinical split-view (patient roster left + active exam-room chart right), high-clarity blood/weight/symptom timeline, quick prescription & note actions. | Clinic Teal primary (`#0f766e`), obsidian forest header accents, clear urgent-alert badges. | Minimal / instant clinical responsiveness. |

---

### Quick Prompt for Future Sessions
> *"Read `design-system/petpulse/MASTER.md` and use `/ui-ux-pro-max` to restyle `[Page Name]` so it matches our Living Pet Passport design system while keeping all existing logic and tests intact."*

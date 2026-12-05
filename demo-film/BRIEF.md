# BRIEF: PetPulse course demo

**Spec:** `1920x1080@60, 80.2s (33 bars + 60 f tail), 100BPM, pace: calm, audio: synth fallback (earshot not installed), light bed + UI clicks`

- **Product:** PetPulse, a pet health record shared between owners and their vets (SCE 2026 Software Engineering final project).
- **Format:** UI walkthrough, 60-90 s. Audience: course staff and classmates watching a project demo, usually with sound and full screen, sometimes muted on a shared screen. Must read muted (burned-in captions + SRT).
- **Destination:** played in a presentation and attached to the project docs. Does not loop. 16:9 only.
- **Story the user asked for:** owner adds 2 pets, logs a medicine and its dose, logs a weight, shares with the vet; the vet sees the chart and the owner and vet talk. Creative freedom on the rest.
- **The one idea:** what the owner logs at home is what the vet sees, and what the vet prescribes lands back home. One record, two sides.

## Engine and material

- Remotion 4.0.529.
- **Real product, not a recreation.** Every UI pixel is a screenshot of the real PetPulse app (built from this repo), driven by Playwright through the real UI against a throwaway SQLite DB (`capture/flow.mjs`, 3x pixel density, element boxes in `capture/plates/manifest.json`). This is a deliberate exception to "rebuild the UI as components": for a course demo the point is to prove the app works, so the film directs the real screens (camera, cursor, before/after crops on the grid) instead of redrawing them. State changes are shown by swapping the exact region from the "after" capture, so they still land on the beat.
- Demo data is invented: owner Maya Cohen, vet Dr. Amir Haddad (Carmel Vet Clinic), pets Biscuit (Beagle) and Miso (British Shorthair).

## Hard bans (copied from cinetic; the critics get this file verbatim)

- Words: no eyebrow/kicker labels, no stacked taglines, no "Introducing...", no full sentences at once, no filler text, no fake metrics.
- Type: no serif, no italic, no fake oblique.
- Colour: no orange/amber/beige/cream/tan/sand, no neon or glow/bloom/halo, no purple/violet/indigo, no multi-hue gradients, no glassmorphism.
- Decoration: no emoji, no stock icons, no AI sparkles, particles, confetti, lens flares or code rain; no bouncy overshoot except a true landing; no per-letter tricks on copy.

## Brand-supplied exceptions (the brand wins; do not flag)

The brand is PetPulse's own design system, "The Living Pet Passport" (`design-system/petpulse/MASTER.md`).

- **Calistoga** (a soft display serif) is the brand's display face: film statements and the wordmark use it, as the app does. Inter is the UI/body face, JetBrains Mono the metadata face.
- **Terracotta `#b5461f`** is the brand's owner colour and **oat linen `#f8f4ed` / oat `#efe7da`** its light surfaces. They appear inside the real UI and, in the film's own layer, terracotta marks the owner side.
- **Brass `#c9a44c`** rims the pet medallion, as in the app.
- The real UI also contains elements the film did not choose (the 3D collar tag's enamel colour, a blue "Send reply" button on the vet side). They are product truth; the camera does not linger on them.

## Accent and meaning

Two role colours, each with one meaning, never mixed in one shot of the film's own layer: **terracotta = the owner's side**, **clinic teal = the vet's side**. The caption's accent word takes the colour of the side we are on.

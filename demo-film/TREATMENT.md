# TREATMENT: PetPulse, one record, two sides

## 1. Inventory

- **Name:** PetPulse = the pet + its pulse (the app's mark is a pulse line in a round badge).
- **The product's own objects:** the pet's medallion (terracotta disc, brass rim, initial in Calistoga) that sits in the add form, the passport hero, the owner sidebar and the vet's "Shared charts"; the dose organizer tile; the weight summary tiles; the At a glance exam-room board; the consultation thread with its status pill; the visit card with its "Prescribed" strip.
- **Non-obvious behaviour (the smart part), "unlike the obvious version, it...":** the vet's At a glance is *derived* from what the owner logged (overdue booster, open symptom, latest weight, active medicine), with nothing re-entered; and a prescription written in the visit summary *becomes* a medicine in the owner's dose organizer in one save ("From visit 05/12/2026"). Sharing is per pet, by exact email, with a level.

## 2. Three concepts

- (a) Product verb made literal, "the passport travels": the pet's medallion is handed from owner to vet and back.
- (b) Pain made visible: scattered paper records collapse into one file. Rejected: needs props (paper, chats) that any health app could use.
- (c) Formal device, "one unbroken record": the film never leaves the medallion; every chapter is reached through it. Chosen, merged with (a).

## 3. Concept

- **Logline:** A pet gets a passport; what home logs, the vet sees, and the vet's answer comes home. (16 words in the long form; short form "One record, two sides.")
- **Device:** Biscuit's medallion. It starts as the "?" of an unnamed pet, becomes "B" as the name is typed, is the door between the owner's and the vet's portals, and at the end turns into the PetPulse pulse badge.
- **Accent meaning:** terracotta = the owner's side, clinic teal = the vet's side (both from the brand). The caption's accent follows the side.
- **Specificity test:** a simpler product would show a vet *reading* a list. PetPulse's vet sees a computed board (overdue, open, latest) and her prescription lands as dose slots at home. Both are shown on screen, with the real UI. Passes.
- **Feature-word test:** muted, a stranger would say "pet records", "sharing with the vet", "vet chat", "prescription". Yes: the real UI labels carry the feature names.
- **Mark:** the brand's own PulseMark (supplied, not invented): a pulse line in a round badge. No mark sheet needed; the lockup sets it beside the Calistoga wordmark.

## 3b. Drawn techniques

`pick.py --format walkthrough --energy calm --seconds 80`, seed 254569067.

| Technique | Where | Decision |
|---|---|---|
| oh-quiet-intro-drop | bars 1-2: soft bed under the medallion, first kick on the bar-3 cut into the app | used |
| tr-anchor-overlay-cut | the signature: the medallion holds its screen spot while the world behind it cuts (stage to add form, owner portal to vet portal) | used x2 (+ lockup) |
| mi-field-focus-caret | the first click: arrow becomes I-beam in the Name field, caret blinks | used |
| ty-typeon-timeboxed | "Biscuit" typed into Name | used |
| mi-two-beat-confirm-cascade | the add-pet fields filling at uneven gaps; the dose tile: label first, fill 12 f later | used |
| ps-locked-camera-holds | every UI result: camera locks, only cursor and one change move | used |
| lc-one-centred-subject | At a glance at full frame width; each form centred and large | used |
| tr-velocity-handoff-cut | chapter changes between screens of one side | used |
| ui-stalled-state | "Waiting for the vet": the thread dims, a short still before the jump to the vet | used |
| le-stage-clears-to-brand | the owner's dashboard drops away under the medallion, the lockup was waiting behind | used |
| pd-diff-hunks-apply | - | dropped: PetPulse shows no diffs |
| ui-drag-reorder-makeway | - | dropped: nothing in the story is reordered |
| pd-flick-scroll-lands-target | - | dropped: the record's volume is shown by At a glance; a scroll would be a third camera grammar |
| cam-parallax-truck | - | dropped: dense UI walkthrough, the eye must track one control |

## 4. Arc and device path

Hook (the "?" medallion, 0-4.8 s) -> owner builds the record (pets, dose, weight) -> share -> ask (stall) -> **turn**: through the medallion into the vet portal -> proof (At a glance computed from home data; reply; visit + prescription) -> promise: the prescription is already in Meds at home -> lockup: medallion becomes the pulse badge.

Device path: "?" on stage -> "?" in the add form -> "B" while typing -> passport hero -> dashboard card -> owner sidebar -> (cut) vet sidebar -> vet inbox / chart header -> owner sidebar -> lockup badge.

## 5. Beat sheet (100 BPM, bar = 144 f = 2.4 s)

| Bars | Time | Picture | Copy (fragment, mode) | Sound |
|---|---|---|---|---|
| 1-2 | 0-4.8 | "?" medallion alone on forest stage, slow push; brass ring pulse on the picture beat | "Every pet" -> "gets a passport." (build) | soft bed, text ticks |
| 3-5 | 4.8-12 | anchor cut: medallion is the add form's avatar; pull back; I-beam click on Name, "Biscuit" types, "?"->"B", fields cascade, Save | - | kick on bar 3; clicks |
| 6-7 | 12-16.8 | passport hero; whip to Miso's form, Save; dashboard, Miso's card rises | "Two pets, two passports." | click, pop |
| 8-10 | 16.8-24 | medication form Save; push to dose tile; Mark as given (two-beat confirm) | "Log every dose." | click, confirm |
| 10-13 | 24-31.2 | weight tiles; Add; 12.6 kg; Save; tiles roll to 12.6 / 7, new ledger row | "Track every weigh-in." | click, tick |
| 14-16 | 31.2-38.4 | share by email; Find; Dr. Amir Haddad found; Share; care team row | "Share with your vet." | click, confirm |
| 17-18 | 38.4-43.2 | consultation form; Send; "Waiting for the vet", thread dims (stall); push into the sidebar medallion | "Ask the vet." | click, silence, whoosh |
| 19-21 | 43.2-50.4 | anchor cut to the vet portal behind the medallion; pull back to the inbox (Consultations 1); open | "Your vet" -> "sees it all." (build) | drop on bar 19 |
| 21-22 | 50.4-55.2 | At a glance full width; hops: overdue DHPP, open symptom, 12.6 kg latest | - | soft ticks per hop |
| 23-25 | 55.2-62.4 | reply typed; Send; Answered; visit form with Carprofen; Save; visit card with Prescribed strip | "One prescription," | clicks |
| 26-28 | 62.4-69.6 | velocity cut home: Meds shows Carprofen 08:00 / 20:00 slots, "From visit"; the answer in the thread | -> "already in Meds." (build) | land |
| 29-30 | 69.6-74.4 | dashboard; push into the sidebar medallion; the product drops away | - | breakdown, suck |
| 31-32 + tail | 74.4-77.8 | medallion turns into the pulse badge; PetPulse wordmark; course line | "PetPulse" / "Final project · SCE 2026" | one hit, tail |

## 6. Copy

Every pet / gets a passport. · Two pets, two passports. · Log every dose. · Track every weigh-in. · Share with your vet. · Ask the vet. · Your vet / sees it all. · One prescription, / already in Meds. · PetPulse · Final project · SCE 2026

38 words over 78 s, at most 5 on screen, one caption per chapter (walkthrough format).

## 7. Final frame (the poster)

The PetPulse pulse badge and Calistoga wordmark, centred on the forest stage, with "Final project · SCE 2026" under it.

## 8. Gate

- Logline short form "One record, two sides." (4 words). Specificity test written above.
- Fragments 1-4 words, chains separated by picture beats; `grid-check.ts` decides the rest.
- The device appears in every row (medallion, avatar, or sidebar medallion in frame).

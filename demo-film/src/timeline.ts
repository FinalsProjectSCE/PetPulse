// The single source of truth for time. Picture (src/acts), sound (src/sync.ts -> out/cues.json)
// and QA (scripts/grid-check.ts) all import this file, so a change here moves everything together.
// Think in bars and beats, never in seconds. Keep this file free of React and CSS imports:
// Node scripts load it directly.
import { holdFor, PACE, readingWindows, revealFor, wordCount, type PaceName } from './lib/pace';

export { PACE } from './lib/pace'; // grid-check checks COPY against the film's own pace numbers

export const FPS = 60;
export const BPM = 100;
export const W = 1920;
export const H = 1080;
/**
 * The film's pace (src/lib/pace.ts). calm: text arrives as short fragments that take turns with
 * the picture, held about 1-1.5 s (the default for text-led films, at 90-100 BPM). crisp: the
 * denser launch-film tempo, for briefs that ask for energy (at 120 BPM).
 */
export const PACE_NAME: PaceName = 'calm';

/** Frames per beat. Must be a whole number (grid-check fails otherwise): 60 fps -> 90, 100, 120, 144, 150 BPM. */
export const BEAT = (60 / BPM) * FPS;
export const BAR = BEAT * 4;
/**
 * Absolute frame of a grid position: bar is 1-based, beat 0-3, sub = 16ths within the beat.
 * b(3) is the downbeat of bar 3; b(2, 1, 2) is the "and" of beat 2 in bar 2.
 */
export const b = (bar: number, beat = 0, sub = 0) => Math.round(((bar - 1) * 4 + beat) * BEAT + sub * (BEAT / 4));

/**
 * A choreography length written in 60 fps frames (the unit every number in the cinetic
 * references uses), converted to this film's fps. Cues come from b(); durations inside a move
 * use f60(), so the film keeps its timing if --fps changes.
 */
export const f60 = (frames: number) => Math.round((frames * FPS) / 60);

/** After the last bar the picture holds while the audio decays to digital silence. */
export const TAIL = FPS;

// Acts: contiguous, bar-aligned, [from, from + dur). Each act is its own composition in Root.tsx.
export const ACT = {
  open: { from: b(1), dur: b(3) - b(1) }, // the "?" medallion alone on the stage
  pets: { from: b(3), dur: b(8) - b(3) }, // anchor cut into the add form; Biscuit, then Miso
  care: { from: b(8), dur: b(14) - b(8) }, // medicine + today's dose, then a weigh-in
  share: { from: b(14), dur: b(19) - b(14) }, // share with the vet, ask, push into the medallion
  vet: { from: b(19), dur: b(26) - b(19) }, // the vet portal: inbox, At a glance, reply, visit + Rx
  home: { from: b(26), dur: b(31) - b(26) }, // back home: the Rx is in Meds; dashboard clears
  lockup: { from: b(31), dur: b(33) + TAIL - b(31) }, // medallion becomes the pulse badge
};

export const TOTAL = b(33) + TAIL;

// Named sync points (absolute frames), all on the 16th grid. A cue that must sit off the grid
// carries a trailing `// offgrid: <reason>` comment, which grid-check accepts.
export const CUE = {
  // open
  ring: b(1, 3), // picture beat between "Every pet" and "gets a passport.": one brass ring pulse
  // pets
  intoForm: b(3), // anchor cut: the medallion is the add form's "?" avatar; pull back
  nameClick: b(3, 2), // I-beam click in Name
  typeName: b(3, 3), // "Biscuit" types; the avatar turns "?" -> "B" on the first key
  fields: b(4), // species, breed, birth date, weight land at uneven gaps
  fieldsDone: b(4, 1), // the weight field lands; the cursor heads for Save
  save1: b(4, 2, 2), // Save pet
  passport: b(4, 3), // Biscuit's passport opens
  passportName: b(5), // camera settles on the name and its chips
  passportTabs: b(5, 2), // tilt to the ten record sections
  toMiso: b(6), // velocity cut to Miso's filled form
  save2: b(6, 1, 2), // Save pet
  dashboard: b(6, 2, 2), // My pets: Miso's card rises beside Biscuit's
  missoCard: b(6, 3), // the card lands
  // care
  medForm: b(8), // velocity cut to the medicine form
  medSave: b(8, 2), // Save medication
  doseTile: b(8, 3), // the dose organizer, push to today's 08:00 tile
  cursorDose: b(9), // the cursor sets off for Mark as given
  doseClick: b(9, 2), // Mark as given
  weightIn: b(11), // velocity cut to the weight tiles
  weightAdd: b(11, 2), // Add
  weightSave: b(12), // Save
  weightRoll: b(12, 1), // the tiles roll to 12.6 kg / 7
  ledger: b(12, 2), // the new ledger row
  // share
  shareIn: b(14), // share by email
  findClick: b(14, 1, 2), // Find
  found: b(14, 2), // Dr. Amir Haddad · Carmel Vet Clinic · Vet
  cursorShare: b(15), // the cursor reaches Share
  shareClick: b(15, 1), // Share
  shared: b(15, 1, 2), // care team row
  askIn: b(16, 2), // the consultation form
  sendClick: b(17), // Send
  waiting: b(17, 0, 2), // "Waiting for the vet": the stall
  push: b(18, 1), // push into the sidebar medallion
  pushPeak: b(18, 3), // the vector medallion takes over from the screenshot as it fills the frame
  // vet
  vetIn: b(19), // anchor cut: the vet portal behind the medallion; pull back
  pulledOut: b(19, 2), // the vet inbox at rest
  inboxClick: b(20, 2), // open the waiting thread's chart
  glance: b(20, 2, 2), // At a glance, full width
  hopCare: b(21, 3), // overdue DHPP booster
  hopSymptom: b(22, 1), // open symptom
  hopWeight: b(22, 3), // latest weight 12.6 kg
  replyIn: b(23), // the thread with the reply typed
  replyClick: b(23, 2), // Send reply
  answered: b(23, 2, 2), // the reply lands; Answered
  visitIn: b(24), // visit form with the Carprofen prescription
  visitClick: b(24, 2), // Save visit
  visitSaved: b(24, 2, 2), // the visit card with its Prescribed strip
  // home
  homeIn: b(26), // velocity cut home: Meds with Carprofen slots
  fromVisit: b(26, 2), // "From visit" card
  threadHome: b(27, 2), // the answer, seen from home
  replyHome: b(28), // hop to the vet's reply bubble
  dashHome: b(28, 2), // the dashboard
  dosesDue: b(29), // "2 doses due now": the new medicine counts at home
  pushHome: b(29, 2), // push into the sidebar medallion
  medallionFull: b(30), // the medallion fills the frame
  clear: b(30, 2), // the product drops away; the stage is the brand's
  // lockup
  badge: b(31), // "B" turns into the pulse line
  lockup: b(31, 3), // wordmark locked beside the badge
  endLine: b(32, 1), // the course line
  end: b(33), // last bar line; TAIL follows
};

/** One designed near-still hold (grid-check): the stall on "Waiting for the vet". */
export const HOLD = { from: b(17, 1), to: b(17, 3) };

export type Copy = {
  id: string;
  text: string; // exactly what is on screen (\n separates lines)
  in: number; // first frame any of it is visible
  resolved: number; // first frame it is fully readable
  out: number; // first frame it starts to leave (TOTAL if it stays)
  kind?: 'copy' | 'ui'; // 'ui': a string the product shows (a typed command, code, a URL, an app label); not budgeted
  chain?: string; // the thought this fragment belongs to (fx/Chain renders a chain; grid-check checks its gaps)
  mode?: 'build' | 'replace'; // build: fragments append to one held line; replace: each takes the last one's place
};

const pace = PACE[PACE_NAME];

/**
 * One line of copy revealed word by word with this film's pace (the numbers <Words> uses), so
 * `resolved` is the frame its last word is fully in. `out` defaults to the pace's hold.
 */
export const line = (id: string, text: string, inF: number, out?: number): Copy => {
  const n = wordCount(text);
  const resolved = inF + f60(revealFor(n, pace));
  return { id, text, in: inF, resolved, out: out ?? resolved + f60(holdFor(n, pace)) };
};

/**
 * One thought as a chain of fragments, one COPY entry each (`<id>.1`, `<id>.2`, ...), rendered by
 * fx/Chain. A thought longer than 4 words arrives this way: 1-4 words per fragment, never a whole
 * sentence at once, with a picture beat between fragments (the product does what the fragment set
 * up). Give each fragment its first frame; `resolved` follows from the pace.
 *   build    fragments append to one held line, which re-centres; the line clears as a whole, at
 *            `out` (default: the last fragment's resolve plus the hold of the full line)
 *   replace  each fragment leaves (as a whole, over pace.exitDur: 24 f when calm) and has gone
 *            6 f before the next one rises in its place, so two fragments never share the spot;
 *            the last one leaves at `out` (default: its resolve plus its hold)
 * grid-check checks the result: every fragment is read before the next arrives, the picture beat
 * between them, the words on screen at once and the copy rate.
 */
export const chain = (id: string, mode: 'build' | 'replace', fragments: [text: string, inF: number][], o: { out?: number } = {}): Copy[] => {
  const base = fragments.map(([text, inF], i) => ({ id: `${id}.${i + 1}`, text, in: inF, resolved: inF + f60(revealFor(wordCount(text), pace)), chain: id, mode }));
  const last = base[base.length - 1];
  if (!last) throw new Error(`timeline: chain "${id}" has no fragments`);
  const words = (list: { text: string }[]) => list.reduce((n, c) => n + wordCount(c.text), 0);
  if (mode === 'build') {
    const out = o.out ?? last.resolved + f60(holdFor(words(base), pace));
    return base.map((c) => ({ ...c, out }));
  }
  // replace: the outgoing fragment's exit (exitDur) is over 6 f before the next one starts to rise
  const leave = f60(pace.exitDur) + f60(6);
  return base.map((c, i) => ({ ...c, out: base[i + 1] ? base[i + 1].in - leave : (o.out ?? c.resolved + f60(holdFor(wordCount(c.text), pace))) }));
};

// Every on-screen word: the word budget (kind: 'ui' entries are counted apart), the hold check,
// and the text-flow checks (fragments, words on screen at once, copy rate, text share) read this.
export const COPY: Copy[] = [
  ...chain('open', 'build', [['Every pet', b(1)], ['gets a passport.', b(2)]]),
  line('pets', 'Two pets, two passports.', b(7)),
  line('dose', 'Log every dose.', b(10)),
  line('weight', 'Track every weigh-in.', b(12, 3)),
  line('share', 'Share with your vet.', b(15, 2)),
  line('ask', 'Ask the vet.', b(17, 1)),
  ...chain('vet', 'build', [['Your vet', b(19, 3)], ['sees it all.', b(20, 3)]]),
  ...chain('rx', 'build', [['One prescription,', b(25)], ['already in Meds.', b(26, 0, 2)]]),
  { id: 'wordmark', text: 'PetPulse', in: b(31, 2), resolved: b(31, 3), out: TOTAL },
  line('course', 'Final project, SCE 2026', b(32, 1), TOTAL),
];

/**
 * When each COPY entry is being read: [from, to) frame ranges by id (src/lib/pace.ts
 * readingWindows(): from `resolved` for at most readMax, an earlier fragment of a build chain only
 * for its own hold, then the whole line again). The one rule every check uses: export-cues.ts
 * writes it into out/cues.json, and grid-check, layout-audit, measure-speed and forensics read it.
 * Nothing new should start inside a window: the read happens in the quiet.
 */
export const READ = readingWindows(COPY, pace, FPS, TOTAL);

/** One COPY entry by id; acts read their text and timing from here so the budget stays true. */
export const copy = (id: string): Copy => {
  const c = COPY.find((x) => x.id === id);
  if (!c) throw new Error(`timeline: no COPY entry "${id}"`);
  return c;
};

/** The fragments of one chain, in order of arrival. */
export const chainOf = (id: string): Copy[] => {
  const list = COPY.filter((x) => x.chain === id).sort((p, q) => p.in - q.in);
  if (!list.length) throw new Error(`timeline: no COPY chain "${id}"`);
  return list;
};

// The sound events of the film, computed from the picture code. scripts/export-cues.ts calls the
// default export and writes out/cues.json; scripts/audio/score.py voices each event with the
// film's sound kit (audio/kit.json: the earshot take for its kind) on its exact frame (schema,
// roles and recipes: references/sound.md).
//
// The rules this file follows:
// - Every sound has a visible cause, but not every picture event gets a sound: sound discrete
//   state changes (a press, an insert, a lock, a landing, the logo assembling), leave continuous
//   motion silent, and let the music carry most cuts. A class of action, once sounded, is
//   sounded every time.
// - Impacts go on the contact frame, pops on the 50% frame, settles on the 97% frame, and a
//   whoosh's apex on the velocity peak of the move it belongs to.
// - Import the constants the acts animate with (they export them for this file) and compute the
//   frame; a frame typed by hand drifts the first time an act is retimed.
// - Text gets one soft `text` sound per fragment, on the frame its last word visibly comes to rest
//   (chainResolves(), at the size the act sets the chain at), never one per word;
//   what was just said is read in near-silence. The lockup is a stop-down and ONE clean element:
//   score.py's stack guard warns when anything else lands within 3 f of it or leads into it.
import { SLIDE } from './acts/Lockup';
import { TYPING } from './acts/Pets';
import { DROP } from './acts/Home';
import { E, pace } from './lib/anim';
import { peak, settleOf } from './lib/sync';
import { ACT, COPY, CUE, f60, TOTAL, W } from './timeline';

export type Kind =
  | 'tick' | 'tock' | 'hit' | 'land' | 'pop' | 'whoosh' | 'riser'
  | 'drop' | 'key' | 'click' | 'snap' | 'swell' | 'bell' | 'suck' | 'text';

export type SoundEvent = {
  f: number; // absolute frame the sound belongs on (fractional is fine)
  kind: Kind;
  weight?: number; // 0..2, 1 = normal
  pan?: number; // -1 left .. +1 right
  pitch?: number | string;
  apexFrac?: number;
  dur?: number;
  variant?: string;
  id?: string;
};

const sec = (s: number) => Math.round(s * 60);
/** Screen x (px) to a gentle pan. */
const panX = (x: number) => Math.max(-0.6, Math.min(0.6, ((x - W / 2) / (W / 2)) * 0.6));
const actOf = (f: number) => Object.entries(ACT).find(([, a]) => f >= a.from && f < a.from + a.dur)?.[0] ?? 'tail';

/** A move from frame a to b on `ease`: whoosh as long as the move with its apex on the velocity peak. */
const move = (m: { from: number; to: number; ease: (t: number) => number }, weight: number, pan: number, id: string): SoundEvent => {
  const apex = peak(m.from, m.to, m.ease);
  const dur = Math.max(sec(0.3), m.to - m.from);
  return { f: apex, kind: 'whoosh', weight, pan, dur, apexFrac: (apex - m.from) / (m.to - m.from), id };
};

/** The frame a caption fragment visibly comes to rest: its last word's rise at 97%. */
const textRest = (c: (typeof COPY)[number]) => {
  const n = c.text.split(/\s+/).length;
  const s = c.in + (n - 1) * f60(pace.stagger);
  return settleOf(s, s + f60(pace.wordDur), E.outSoft);
};

export default function cues(): SoundEvent[] {
  const ev: SoundEvent[] = [];

  // Captions: one soft text sound per fragment as it comes to rest, never one per word. The
  // wordmark is not a caption: the lockup hit owns it.
  for (const c of COPY) if (c.id !== 'wordmark') ev.push({ f: textRest(c), kind: 'text', weight: 0.7, id: `text-${c.id}` });

  // The hook: the medallion's one brass ring on the picture beat.
  ev.push({ f: CUE.ring, kind: 'bell', weight: 0.6, id: 'ring' });

  // Every click of the cursor, at one level (a class of action, once sounded, is sounded every time).
  const clicks: [number, number][] = [
    [CUE.nameClick, 760], [CUE.save1, 640], [CUE.save2, 640], [CUE.medSave, 560], [CUE.doseClick, 900],
    [CUE.weightAdd, 1500], [CUE.weightSave, 600], [CUE.findClick, 1500], [CUE.shareClick, 640], [CUE.sendClick, 640],
    [CUE.inboxClick, 900], [CUE.replyClick, 600], [CUE.visitClick, 600],
  ];
  clicks.forEach(([f, x], i) => ev.push({ f, kind: 'click', weight: 1, pan: panX(x), id: `click${i + 1}` }));

  // Typing "Biscuit": the time-boxed type-on reveals most letters in the first frames; one key per letter.
  const name = 'Biscuit';
  for (let i = 1; i <= name.length; i++) {
    // the first frame letter i is on screen (Pets.tsx: n = round(len * ease(t)))
    let fr = CUE.typeName;
    while (fr < CUE.typeName + TYPING.dur && Math.round(name.length * TYPING.ease((fr - CUE.typeName) / TYPING.dur)) < i) fr++;
    ev.push({ f: fr, kind: 'key', weight: 0.8, id: `key${i}` });
  }

  // State changes that land: the dose confirms (fill), Miso's card lands, the weight tiles roll,
  // the vet's reply lands, the visit with its prescription is saved.
  ev.push({ f: CUE.doseClick + 13, kind: 'click', variant: 'confirm', weight: 1, id: 'dose-given' });
  ev.push({ f: CUE.missoCard, kind: 'land', variant: 'light', weight: 0.9, id: 'miso-card' });
  ev.push({ f: CUE.weightRoll + 7, kind: 'tick', variant: 'crisp', weight: 0.9, id: 'weight-roll' });
  ev.push({ f: CUE.found, kind: 'click', variant: 'confirm', weight: 0.8, id: 'vet-found' });
  ev.push({ f: CUE.answered, kind: 'pop', weight: 0.8, id: 'answered' });
  ev.push({ f: CUE.visitSaved, kind: 'pop', weight: 0.8, id: 'visit-saved' });

  // The two pushes into the medallion: air for the camera-scale moves. The return through it is
  // carried by the music's drop (score.json). The window's fall clears the stage in silence-ish air.
  ev.push(move({ from: CUE.push, to: ACT.vet.from, ease: E.cam }, 0.9, 0, 'push-in'));
  ev.push(move({ from: CUE.pushHome, to: CUE.medallionFull + 30, ease: E.cam }, 0.8, 0, 'push-home'));
  ev.push(move({ from: DROP.from, to: DROP.to, ease: DROP.ease }, 0.6, 0, 'stage-clears'));

  // The lockup: the slide is silent; one struck note as the name locks (its settle).
  ev.push({ f: settleOf(SLIDE.from, SLIDE.to, SLIDE.ease), kind: 'hit', weight: 1, id: 'lockup' });

  for (const e of ev) {
    if (!(e.f >= 0 && e.f < TOTAL)) throw new Error(`sync: ${e.id} at f=${e.f} is outside the film (0..${TOTAL - 1})`);
    e.id = `${actOf(e.f)}:${e.id}`;
  }
  return ev;
}

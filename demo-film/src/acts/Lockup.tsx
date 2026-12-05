// Bars 31-32 + tail: the medallion's "B" becomes the pulse line and its terracotta enamel the
// PetPulse badge; it slides left as the wordmark locks beside it, then the course line arrives
// under the lockup. A slow creep keeps the end card alive.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Medallion } from '../brand/Mark';
import { C, TYPE, typeStyle, U } from '../brand/tokens';
import { Words } from '../fx/Words';
import { E, mix, prog } from '../lib/anim';
import { mixColor } from '../lib/color';
import { measureTracked } from '../lib/measure';
import { ACT, copy, CUE, H, TOTAL, W } from '../timeline';
import { OPEN_SIZE } from './Open';

const L = (abs: number) => abs - ACT.lockup.from;

const BADGE = 168 * U; // the badge in the lockup
const GAP = 44 * U;
const WORD = TYPE.display.size * U;
const wordW = () => measureTracked(copy('wordmark').text, WORD, TYPE.display.weight, TYPE.display.track, typeStyle('display').fontFamily as string);
/** The slide into the lockup: the medallion shrinks and moves left while the name rises beside it. */
export const SLIDE = { from: CUE.badge + 30, to: CUE.lockup, ease: E.inOut };

export const Lockup: React.FC = () => {
  const f = useCurrentFrame();
  const morph = prog(f, 0, 34, E.smooth);
  const draw = prog(f, 10, 46, E.out);
  const s = prog(f, L(SLIDE.from), L(SLIDE.to), SLIDE.ease);
  const groupW = BADGE + GAP + wordW();
  const size = mix(OPEN_SIZE, BADGE, s);
  const cx = mix(W / 2, (W - groupW) / 2 + BADGE / 2, s);
  const creep = mix(1, 1.035, prog(f, L(CUE.lockup), TOTAL - ACT.lockup.from, E.dolly));
  const wm = copy('wordmark');
  const course = copy('course');
  const cy = H / 2 - 26 * U;
  return (
    <AbsoluteFill style={{ background: C.forest }}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${W / 2}px ${cy}px`, transform: `scale(${creep})` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${cx - size / 2}px, ${cy - size / 2}px)` }}>
          <Medallion size={size} letter="B" glyph={morph} pulseDraw={draw} enamel={mixColor(C.terra, C.forest2, morph)} />
        </div>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${(W - groupW) / 2 + BADGE + GAP}px, ${cy - WORD * 0.56}px)` }}>
          <Words id="wordmark" text={wm.text} frame={f} start={L(wm.in)} size={WORD} style={{ ...typeStyle('display'), color: C.onDark }} />
        </div>
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, display: 'flex', justifyContent: 'center', transform: `translate(0px, ${cy + BADGE / 2 + 56 * U}px)` }}>
          <Words id="course" text={course.text} frame={f} start={L(course.in)} size={TYPE.secondary.size * U} style={{ ...typeStyle('secondary'), color: C.onDark2 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

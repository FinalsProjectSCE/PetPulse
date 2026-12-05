// Bars 8-13: the medicine form is saved, the camera pushes to today's 08:00 dose tile and it is
// marked given (label first, fill 12 f later). Then a weigh-in: Add, 12.6 kg, Save; the tiles roll
// from 12.4 to 12.6 kg and 6 to 7 weigh-ins, and the newest chart point is ringed.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand/tokens';
import { E, prog } from '../lib/anim';
import { type Shot } from '../lib/camera';
import { ACT, CUE } from '../timeline';
import { box, BX, mid, rect } from '../app/plates';
import { CursorLayer, frameBox, framePt, Region, track, World } from '../app/Stage';

const L = (abs: number) => abs - ACT.care.from;

const MED_FORM = frameBox(rect(367, 300, 979, 580), 0.9);
const DOSE = framePt({ x: 540, y: 430 }, 2.8);
const W_TILES = frameBox(rect(367, 230, 979, 201), 0.88);
const W_FORM = frameBox(box('weight-form', 'form'), 0.88);
const W_AFTER = frameBox(rect(367, 200, 979, 140), 0.9);
const W_CHART = frameBox(rect(367, 330, 979, 470), 0.92);

/** A velocity-handoff entry: the shot arrives already moving (from `dy` world px below) and brakes. */
const enter = (to: Shot, dy = 140): Shot => ({ ...to, ay: to.ay + dy });

export const Care: React.FC = () => {
  const f = useCurrentFrame();
  const shot = track(f, enter(MED_FORM), [
    { at: 0, dur: 60, to: MED_FORM, ease: E.out },
    { at: L(CUE.doseTile), dur: 72, to: DOSE },
    { at: L(CUE.doseClick) + 24, dur: L(CUE.weightIn) - L(CUE.doseClick) - 24, to: { ...DOSE, k: DOSE.k * 1.025 }, ease: E.dolly },
  ]);
  const shotW = track(f, enter(W_TILES), [
    { at: L(CUE.weightIn), dur: 60, to: W_TILES, ease: E.out },
    { at: L(CUE.weightAdd) + 12, dur: 60, to: W_FORM },
    { at: L(CUE.weightSave) + 12, dur: 60, to: W_AFTER },
    { at: L(CUE.ledger), dur: 84, to: W_CHART },
    { at: L(CUE.ledger) + 84, dur: ACT.care.dur - L(CUE.ledger) - 84, to: { ...W_CHART, k: W_CHART.k * 1.03 }, ease: E.dolly },
  ]);
  const weight = f >= L(CUE.weightIn);
  const cam = weight ? shotW : shot;

  const plates = weight
    ? [
        { at: L(CUE.weightIn), name: 'weight-before' as const },
        { at: L(CUE.weightAdd) + 12, name: 'weight-form' as const },
        { at: L(CUE.weightSave) + 12, name: 'weight-after' as const },
      ]
    : [
        { at: 0, name: 'med-form' as const },
        { at: L(CUE.doseTile), name: 'med-due' as const },
      ];
  // the dose confirms in two beats: the button row turns into "Given ... Undo", the tile fills 12 f later
  const label = prog(f, L(CUE.doseClick) + 1, L(CUE.doseClick) + 6, E.smooth);
  const fill = prog(f, L(CUE.doseClick) + 13, L(CUE.doseClick) + 21, E.out);
  // the weight tiles roll: the old values lift away and the new ones are underneath
  const roll = prog(f, L(CUE.weightRoll), L(CUE.weightRoll) + 14, E.in);
  const ring = prog(f, L(CUE.ledger) + 40, L(CUE.ledger) + 76, E.out);
  const p = BX.weightChartNew;

  return (
    <>
      <World shot={cam} plates={plates} frame={f}>
        {!weight && f >= L(CUE.doseClick) && (
          <>
            <Region plate="med-given" src={BX.doseFoot} opacity={label} />
            <Region plate="med-given" src={BX.doseTile} opacity={fill} radius={14} />
          </>
        )}
        {weight && f >= L(CUE.weightSave) + 12 && roll < 1 && (
          <Region plate="weight-before" src={BX.summaryBefore} at={{ x: BX.summaryAfter.x, y: BX.summaryAfter.y }} opacity={1 - roll} dy={-10 * roll} />
        )}
        {ring > 0 && (
          <div style={{ position: 'absolute', left: 0, top: 0, width: 30, height: 30, borderRadius: '50%', boxShadow: `0 0 0 2.5px ${C.terra}`, opacity: 1 - prog(f, L(CUE.ledger) + 76, L(CUE.ledger) + 120, E.smooth), transform: `translate(${p.x - 15}px, ${p.y - 15}px) scale(${0.6 + 0.9 * ring})` }} />
        )}
      </World>
      <CursorLayer frame={f} shot={cam} plan={{ show: 14, hide: L(CUE.medSave) + 14, path: [{ at: 14, p: { x: 1040, y: 700 } }, { at: L(CUE.medSave) - 4, p: mid(box('med-form', 'save')) }], clicks: [L(CUE.medSave)] }} />
      <CursorLayer frame={f} shot={cam} plan={{ show: L(CUE.cursorDose), hide: L(CUE.doseClick) + 22, path: [{ at: L(CUE.cursorDose), p: { x: 760, y: 560 } }, { at: L(CUE.doseClick) - 4, p: mid(box('med-due', 'mark')) }], clicks: [L(CUE.doseClick)], travel: 48 }} />
      <CursorLayer frame={f} shot={cam} plan={{ show: L(CUE.weightIn) + 14, hide: L(CUE.weightAdd) + 14, path: [{ at: L(CUE.weightIn) + 14, p: { x: 1000, y: 470 } }, { at: L(CUE.weightAdd) - 4, p: mid(BX.weightAdd) }], clicks: [L(CUE.weightAdd)] }} />
      <CursorLayer frame={f} shot={cam} plan={{ show: L(CUE.weightAdd) + 30, hide: L(CUE.weightSave) + 14, path: [{ at: L(CUE.weightAdd) + 30, p: { x: 1100, y: 700 } }, { at: L(CUE.weightSave) - 4, p: mid(box('weight-form', 'save')) }], clicks: [L(CUE.weightSave)] }} />
    </>
  );
};

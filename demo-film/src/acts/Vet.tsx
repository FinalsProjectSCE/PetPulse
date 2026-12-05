// Bars 19-25: behind the same medallion, the vet's portal (anchor cut). Pull back to the clinic
// inbox, open Biscuit's chart: At a glance, computed from what was logged at home (hops: the
// overdue booster, the open symptom, today's 12.6 kg). The reply is sent; the visit summary with
// its Carprofen prescription is saved. The camera accelerates into the Prescribed strip.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { E, prog } from '../lib/anim';
import { type Shot } from '../lib/camera';
import { ACT, CUE } from '../timeline';
import { box, BX, mid, rect } from '../app/plates';
import { CursorLayer, frameBox, framePt, MedallionOver, Spot, takeOver, track, World } from '../app/Stage';
import { OPEN_SIZE } from './Open';

const L = (abs: number) => abs - ACT.vet.from;

const AVATAR = box('vet-inbox', 'sideAvatar');
const DOOR = framePt(mid(AVATAR), OPEN_SIZE / AVATAR.width);
const INBOX = framePt({ x: 650, y: 300 }, 1.3);
const GLANCE = frameBox(rect(336, 170, 1040, 560), 0.95);
const HOPS = {
  care: rect(921, 225, 360, 110), // overdue DHPP booster + due soon
  symptom: rect(410, 515, 470, 60), // Limping on front left leg, Moderate, ongoing
  weight: rect(905, 520, 390, 70), // 12.6 kg, weighed today
};
const hop = (b: ReturnType<typeof rect>) => framePt(mid(b), 2.6);
const THREAD = frameBox(rect(336, 300, 920, 400), 0.9);
const ANSWERED = frameBox(rect(336, 200, 920, 330), 0.9);
const VISIT_FORM = frameBox(rect(380, 330, 960, 480), 0.9);
const VISIT = frameBox(BX.visitCard, 0.9);
const RX: Shot = framePt(mid(BX.rxStrip), 3.1);

const enter = (to: Shot, dy = 140): Shot => ({ ...to, ay: to.ay + dy });

export const Vet: React.FC = () => {
  const f = useCurrentFrame();
  const second = f >= L(CUE.replyIn);
  const shot = second
    ? track(f, enter(THREAD), [
        { at: L(CUE.replyIn), dur: 60, to: THREAD, ease: E.out },
        { at: L(CUE.answered), dur: 48, to: ANSWERED },
        { at: L(CUE.visitIn), dur: 60, to: VISIT_FORM, ease: E.out },
        { at: L(CUE.visitSaved), dur: 60, to: VISIT },
        // the read of "One prescription," ends; the camera accelerates into the strip and is cut at speed
        { at: ACT.vet.dur - 36, dur: 36, to: RX, ease: E.exit },
      ])
    : track(f, DOOR, [
        { at: 0, dur: L(CUE.pulledOut) + 24, to: INBOX },
        { at: L(CUE.glance), dur: 60, to: GLANCE },
        { at: L(CUE.hopCare), dur: 54, to: hop(HOPS.care) },
        { at: L(CUE.hopSymptom), dur: 54, to: hop(HOPS.symptom) },
        { at: L(CUE.hopWeight), dur: 54, to: hop(HOPS.weight) },
      ]);
  const plates = second
    ? [
        { at: L(CUE.replyIn), name: 'vet-thread-typed' as const },
        { at: L(CUE.answered), name: 'vet-thread-sent' as const },
        { at: L(CUE.visitIn), name: 'visit-form-rx' as const, fade: 8 },
        { at: L(CUE.visitSaved), name: 'visit-saved' as const },
      ]
    : [
        { at: 0, name: 'vet-inbox' as const },
        { at: L(CUE.glance), name: 'vet-glance' as const },
      ];
  const spot = (at: number) => prog(f, at + 30, at + 42, E.smooth) * (1 - prog(f, at + 66, at + 76, E.smooth));

  return (
    <>
      <World shot={shot} plates={plates} frame={f}>
        {!second && (
          <>
            <Spot b={HOPS.care} opacity={spot(L(CUE.hopCare))} />
            <Spot b={HOPS.symptom} opacity={spot(L(CUE.hopSymptom))} />
            <Spot b={HOPS.weight} opacity={spot(L(CUE.hopWeight))} />
          </>
        )}
      </World>
      <MedallionOver shot={shot} avatar={AVATAR} letter="B" opacity={f < 60 ? takeOver(shot.k) : 0} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.pulledOut) + 30, hide: L(CUE.inboxClick) + 14, path: [{ at: L(CUE.pulledOut) + 30, p: { x: 980, y: 560 } }, { at: L(CUE.inboxClick) - 4, p: mid(box('vet-inbox', 'card')) }], clicks: [L(CUE.inboxClick)], travel: 44 }} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.replyIn) + 14, hide: L(CUE.replyClick) + 14, path: [{ at: L(CUE.replyIn) + 14, p: { x: 900, y: 600 } }, { at: L(CUE.replyClick) - 4, p: mid(box('vet-thread-typed', 'send')) }], clicks: [L(CUE.replyClick)] }} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.visitIn) + 14, hide: L(CUE.visitClick) + 14, path: [{ at: L(CUE.visitIn) + 14, p: { x: 1000, y: 700 } }, { at: L(CUE.visitClick) - 4, p: mid(box('visit-form-rx', 'save')) }], clicks: [L(CUE.visitClick)] }} />
    </>
  );
};

// Bars 26-30: back home, already moving (velocity cut): Meds now holds Carprofen's 08:00 and 20:00
// slots and a course marked "From visit". The vet's answer in the thread; the dashboard counts the
// new doses. The camera pushes into the sidebar medallion and the product drops away under it.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { E, prog } from '../lib/anim';
import { ACT, CUE } from '../timeline';
import { box, mid, rect } from '../app/plates';
import { frameBox, framePt, MedallionOver, Spot, takeOver, track, World } from '../app/Stage';
import { OPEN_SIZE } from './Open';

const L = (abs: number) => abs - ACT.home.from;

const MEDS = frameBox(rect(367, 300, 979, 470), 0.92);
const FROM_VISIT = framePt({ x: 850, y: 700 }, 2.5);
const THREAD = frameBox(rect(367, 250, 979, 320), 0.9);
const REPLY = framePt(mid(box('owner-answered', 'reply')), 2.3);
const DASH = frameBox(rect(336, 218, 1040, 333), 0.86);
const DOSES = framePt({ x: 504, y: 275 }, 2.5);
const AVATAR = box('owner-dashboard-rich', 'sideAvatar');
const DOOR = framePt(mid(AVATAR), OPEN_SIZE / AVATAR.width);
/** The window's fall (world px, inside the camera) as the stage clears for the brand. */
export const DROP = { from: CUE.clear, to: CUE.clear + 44, ease: E.smooth, px: 110 };

export const Home: React.FC = () => {
  const f = useCurrentFrame();
  // the vet act was cut zooming in at speed: keep zooming in, braking to rest
  const shot = track(f, { ...MEDS, k: MEDS.k * 0.8 }, [
    { at: 0, dur: 54, to: MEDS, ease: E.out },
    { at: L(CUE.fromVisit), dur: 66, to: FROM_VISIT },
    { at: L(CUE.threadHome), dur: 60, to: THREAD, ease: E.out },
    { at: L(CUE.replyHome), dur: 60, to: REPLY },
    { at: L(CUE.dashHome), dur: 60, to: DASH, ease: E.out },
    { at: L(CUE.dosesDue), dur: 60, to: DOSES },
    { at: L(CUE.pushHome), dur: L(CUE.medallionFull) - L(CUE.pushHome) + 30, to: DOOR },
  ]);
  const plates = [
    { at: 0, name: 'owner-meds-after' as const },
    { at: L(CUE.threadHome), name: 'owner-answered' as const },
    { at: L(CUE.dashHome), name: 'owner-dashboard-rich' as const },
  ];
  const drop = DROP.px * prog(f, L(DROP.from), L(DROP.to), DROP.ease);
  const fromVisit = box('owner-meds-after', 'fromVisit');
  const spot = prog(f, L(CUE.fromVisit) + 50, L(CUE.fromVisit) + 62, E.smooth) * (1 - prog(f, L(CUE.threadHome) - 20, L(CUE.threadHome) - 8, E.smooth));

  return (
    <>
      <World shot={shot} plates={plates} frame={f} drop={drop} opacity={1 - prog(f, L(DROP.from), L(DROP.from) + 20, E.smooth)}>
        <Spot b={{ x: fromVisit.x - 6, y: fromVisit.y - 4, width: fromVisit.width + 12, height: fromVisit.height + 8 }} opacity={spot} radius={10} />
      </World>
      <MedallionOver shot={shot} avatar={AVATAR} letter="B" opacity={f >= L(CUE.pushHome) ? takeOver(shot.k) : 0} />
    </>
  );
};

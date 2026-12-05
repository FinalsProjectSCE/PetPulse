// Bars 14-18: share Biscuit by the vet's exact email (Find shows who it is), then ask the vet.
// The thread waits for the vet (a short designed stall), then the camera pushes into the sidebar
// medallion until it fills the frame: the door to the vet's side.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand/tokens';
import { E, prog } from '../lib/anim';
import { type Shot } from '../lib/camera';
import { ACT, CUE, HOLD } from '../timeline';
import { box, mid, rect } from '../app/plates';
import { CursorLayer, frameBox, framePt, MedallionOver, Region, takeOver, track, World } from '../app/Stage';
import { OPEN_SIZE } from './Open';

const L = (abs: number) => abs - ACT.share.from;

const S_EMAIL = frameBox(box('share-email', 'form'), 0.9);
const S_FOUND = frameBox(box('share-found', 'form'), 0.9);
const S_DONE = frameBox(rect(367, 430, 979, 190), 0.9);
const ASK = frameBox(box('consult-form', 'form'), 0.9);
const SENT = frameBox(rect(367, 360, 979, 210), 0.9);
const AVATAR = box('consult-sent', 'sideAvatar');
const DOOR = framePt(mid(AVATAR), OPEN_SIZE / AVATAR.width);

const enter = (to: Shot, dy = 140): Shot => ({ ...to, ay: to.ay + dy });

export const Share: React.FC = () => {
  const f = useCurrentFrame();
  const ask = f >= L(CUE.askIn);
  const shot = ask
    ? track(f, enter(ASK), [
        { at: L(CUE.askIn), dur: 60, to: ASK, ease: E.out },
        { at: L(CUE.waiting), dur: 48, to: SENT },
        { at: L(CUE.push), dur: ACT.share.dur - L(CUE.push), to: DOOR, ease: E.cam },
      ])
    : track(f, enter(S_EMAIL), [
        { at: 0, dur: 60, to: S_EMAIL, ease: E.out },
        { at: L(CUE.found), dur: 60, to: S_FOUND },
        { at: L(CUE.shared) + 8, dur: 60, to: S_DONE },
      ]);
  const plates = ask
    ? [
        { at: L(CUE.askIn), name: 'consult-form' as const },
        { at: L(CUE.waiting), name: 'consult-sent' as const },
      ]
    : [
        { at: 0, name: 'share-email' as const },
        { at: L(CUE.found), name: 'share-found' as const },
        { at: L(CUE.shared), name: 'share-done' as const },
      ];
  // the stall: the thread greys while it waits for the vet; only its status stays lit
  const dim = prog(f, L(HOLD.from) - 8, L(HOLD.from), E.smooth) * (1 - prog(f, L(CUE.push) - 12, L(CUE.push), E.smooth));
  const status = box('consult-sent', 'status');

  return (
    <>
      <World shot={shot} plates={plates} frame={f}>
        {dim > 0 && (
          <>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 900, background: C.forest, opacity: 0.32 * dim }} />
            <Region plate="consult-sent" src={{ ...status, x: status.x - 4, y: status.y - 4, width: status.width + 8, height: status.height + 8 }} radius={8} />
          </>
        )}
      </World>
      <MedallionOver shot={shot} avatar={AVATAR} letter="B" opacity={ask ? takeOver(shot.k) : 0} />
      <CursorLayer frame={f} shot={shot} plan={{ show: 8, hide: L(CUE.shareClick) + 16, path: [{ at: 8, p: { x: 1000, y: 800 } }, { at: L(CUE.findClick) - 4, p: mid(box('share-email', 'find')) }, { at: L(CUE.cursorShare), p: mid(box('share-found', 'share')) }], clicks: [L(CUE.findClick), L(CUE.shareClick)], travel: 40 }} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.askIn) + 12, hide: L(CUE.sendClick) + 14, path: [{ at: L(CUE.askIn) + 12, p: { x: 1100, y: 820 } }, { at: L(CUE.sendClick) - 4, p: mid(box('consult-form', 'send')) }], clicks: [L(CUE.sendClick)] }} />
    </>
  );
};

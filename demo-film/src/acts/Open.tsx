// Bars 1-2: the "?" medallion of a pet with no record yet, alone on the forest stage. The camera
// dollies in and comes to rest exactly at the pose act Pets opens on (the add form's avatar).
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Medallion } from '../brand/Mark';
import { C } from '../brand/tokens';
import { E, mix, prog } from '../lib/anim';
import { ACT, CUE, H, W } from '../timeline';

const L = (abs: number) => abs - ACT.open.from;

/** The medallion's diameter on screen at the end of the act: act Pets frames the avatar at this size. */
export const OPEN_SIZE = 380;

export const Open: React.FC = () => {
  const f = useCurrentFrame();
  const size = mix(OPEN_SIZE * 0.9, OPEN_SIZE, prog(f, 0, ACT.open.dur, E.dolly));
  // one brass ring on the picture beat between the two fragments
  const r = prog(f, L(CUE.ring), L(CUE.ring) + 40, E.out);
  const ringO = r > 0 ? 0.55 * (1 - prog(f, L(CUE.ring), L(CUE.ring) + 40, E.smooth)) : 0;
  return (
    <AbsoluteFill style={{ background: C.forest }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${W / 2 - size / 2}px, ${H / 2 - size / 2}px)` }}>
        <Medallion size={size} letter="?" />
      </div>
      {ringO > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: size,
            height: size,
            borderRadius: '50%',
            boxShadow: `0 0 0 2px ${C.brass}`,
            opacity: ringO,
            transform: `translate(${W / 2 - size / 2}px, ${H / 2 - size / 2}px) scale(${1 + 0.32 * r})`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

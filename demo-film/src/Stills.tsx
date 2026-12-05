// Style frames: the medallion at app size and hero size, and one frame of each act's key pose.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Medallion } from './brand/Mark';
import { C } from './brand/tokens';
import { FontGate } from './lib/FontGate';

export const MedallionSizes: React.FC = () => (
  <FontGate>
    <AbsoluteFill style={{ background: C.forest, display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 64 }}>
      {[28, 48, 76, 200, 380].map((s) => (
        <Medallion key={s} size={s} letter="B" />
      ))}
      <Medallion size={200} letter="B" glyph={1} enamel={C.forest2} />
    </AbsoluteFill>
  </FontGate>
);

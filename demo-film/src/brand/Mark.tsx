import React from 'react';
import { C, FONT } from './tokens';

// The story device and the brand mark, drawn as vectors so they stay sharp at any camera scale.
//
// Medallion: the app's pet avatar (.pet-avatar: terracotta enamel, inset brass rim, the pet's
// initial in Calistoga). The film's medallion must sit exactly on the screenshot's avatar, so its
// proportions come from the app's CSS: a 76 px avatar has a 2.5 px rim and a 32 px initial.
//
// PulseMark: the app's own logo (frontend/src/components/ThreeLayerShell.jsx), a pulse line on a
// 40 x 20 box. In the lockup it sits in a round badge, as in the app's sidebar.
export const PULSE_D = 'M1 11h9l3-8 5 15 4-11 2 4h15';

/**
 * The pet medallion at `size` px (its diameter). `glyph` 0..1 crossfades the initial into the
 * pulse line (the lockup); `enamel` lets the lockup turn it from terracotta to the badge.
 */
export const Medallion: React.FC<{
  size: number;
  letter: string;
  enamel?: string;
  rim?: number; // rim opacity
  glyph?: number; // 0 = the initial, 1 = the pulse line
  pulseDraw?: number; // 0..1 how much of the pulse line is drawn
  style?: React.CSSProperties;
}> = ({ size, letter, enamel = C.terra, rim = 1, glyph = 0, pulseDraw = 1, style }) => {
  const rimW = (2.5 / 76) * 100;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block', overflow: 'visible', ...style }}>
      <circle cx={50} cy={50} r={50} fill={enamel} />
      <circle cx={50} cy={50} r={50 - rimW / 2} fill="none" stroke={C.brass} strokeWidth={rimW} opacity={rim} />
      {glyph < 1 && (
        <text
          x={50}
          y={50}
          textAnchor="middle"
          dominantBaseline="central"
          fill={C.enamelText}
          opacity={1 - glyph}
          style={{ fontFamily: FONT.display, fontSize: (32 / 76) * 100 }}
        >
          {letter}
        </text>
      )}
      {glyph > 0 && (
        <g transform="translate(50 50) scale(1.55) translate(-20 -10)" opacity={glyph}>
          <path
            d={PULSE_D}
            fill="none"
            stroke={C.tealBright}
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - pulseDraw}
          />
        </g>
      )}
    </svg>
  );
};

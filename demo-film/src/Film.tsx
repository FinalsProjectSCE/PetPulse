import React from 'react';
import { AbsoluteFill, getStaticFiles, Html5Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Captions } from './app/Captions';
import { ACTS } from './acts';
import { C } from './brand/tokens';
import { Audit } from './lib/Audit';
import { FontGate } from './lib/FontGate';
import type { SafeSpec } from './lib/safe';
import { ACT } from './timeline';

/** Written by `npm run audio`. Renders are muted and scripts/render.sh muxes it with ffmpeg. */
export const SOUNDTRACK = 'audio/soundtrack.wav';

export type FilmProps = { audit?: boolean; safe?: SafeSpec };

// One Sequence per act, handing off on exact frames (each seam is designed inside the acts);
// the burned-in captions run over the whole film from absolute frames.
export const Film: React.FC<FilmProps> = ({ audit = false, safe }) => {
  const frame = useCurrentFrame();
  const hasScore = getStaticFiles().some((s) => s.name === SOUNDTRACK);
  return (
    <FontGate>
      <AbsoluteFill style={{ background: C.forest }}>
        {ACTS.map(({ key, Act }) => (
          <Sequence key={key} from={ACT[key].from} durationInFrames={ACT[key].dur} name={key}>
            <Act />
          </Sequence>
        ))}
        <Captions frame={frame} />
        {hasScore && <Html5Audio src={staticFile(SOUNDTRACK)} />}
        {audit && <Audit safe={safe} />}
      </AbsoluteFill>
    </FontGate>
  );
};

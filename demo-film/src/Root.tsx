import React from 'react';
import { Composition, Folder, Still } from 'remotion';
import { ACTS } from './acts';
import { Captions } from './app/Captions';
import { C } from './brand/tokens';
import { Film, FilmProps } from './Film';
import { FilmSub, subMetadata } from './FilmSub';
import { Audit } from './lib/Audit';
import { FontGate } from './lib/FontGate';
import { MedallionSizes } from './Stills';
import { ACT, FPS, H, TOTAL, W } from './timeline';
import { useCurrentFrame } from 'remotion';

// An act on its own, font-gated like the film and with the captions of its frames, so it can be
// iterated without scrubbing the film. Composition ActN is the Nth entry of ACT (layout-audit.sh).
const solo = (key: keyof typeof ACT, Act: React.FC) => {
  const Solo: React.FC<FilmProps> = ({ audit = false, safe }) => {
    const f = useCurrentFrame();
    return (
      <FontGate>
        <div style={{ position: 'absolute', inset: 0, background: C.forest }}>
          <Act />
          <Captions frame={f + ACT[key].from} />
          {audit && <Audit safe={safe} />}
        </div>
      </FontGate>
    );
  };
  return Solo;
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ audit: false } as FilmProps} />
    <Composition id="FilmSub" component={FilmSub} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ groups: [] as number[] }} calculateMetadata={subMetadata} />
    <Folder name="Acts">
      {ACTS.map(({ key, Act }, i) => (
        <Composition key={key} id={`Act${i + 1}`} component={solo(key, Act)} durationInFrames={ACT[key].dur} fps={FPS} width={W} height={H} defaultProps={{ audit: false } as FilmProps} />
      ))}
    </Folder>
    <Folder name="Stills">
      <Still id="MedallionSizes" component={MedallionSizes} width={W} height={H} />
    </Folder>
  </>
);

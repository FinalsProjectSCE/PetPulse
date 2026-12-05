// Burned-in captions: every COPY caption, drawn over the whole film from absolute frames, in a
// forest pill in the lower third. A chain builds in one pill that widens and re-centres; the newest
// fragment arrives in the colour of the side we are on (terracotta = owner, teal = vet) and
// relaxes to cream. Text and timing come only from COPY (timeline.ts).
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, TYPE, typeStyle, U } from '../brand/tokens';
import { Words } from '../fx/Words';
import { E, mix, pace, prog } from '../lib/anim';
import { measureTracked } from '../lib/measure';
import { mixColor } from '../lib/color';
import { COPY, type Copy, f60, H, W } from '../timeline';

const SIZE = TYPE.line.size * U;
const PAD_X = 38 * U;
const PAD_Y = 20 * U;
const BOTTOM = 72 * U; // pill bottom above the frame edge (safe 64 + air)

/** Which side a fragment speaks for. */
const SIDE: Record<string, 'owner' | 'vet'> = { 'vet.1': 'vet', 'vet.2': 'vet', 'rx.1': 'vet' };
const accentOf = (id: string) => (SIDE[id] === 'vet' ? C.tealBright : C.terraLift);

/** Captions grouped as they appear: a chain is one pill, a single line is its own. */
const GROUPS: Copy[][] = (() => {
  const film = COPY.filter((c) => c.id !== 'wordmark' && c.id !== 'course');
  const out: Copy[][] = [];
  for (const c of film) {
    const g = c.chain ? out.find((x) => x[0].chain === c.chain) : undefined;
    if (g) g.push(c);
    else out.push([c]);
  }
  return out;
})();

const width = (text: string) => measureTracked(text, SIZE, TYPE.line.weight, TYPE.line.track, typeStyle('line').fontFamily as string);

const Pill: React.FC<{ frame: number; group: Copy[] }> = ({ frame, group }) => {
  const first = group[0];
  const last = group[group.length - 1];
  const exitEnd = last.out + f60(pace.exitDur);
  if (frame < first.in - 12 || frame >= exitEnd) return null;
  const started = group.filter((c) => frame >= c.in);
  // the pill widens to the line that is arriving, over 18 f
  let w = width(first.text);
  for (let i = 1; i < group.length; i++) {
    const c = group[i];
    w = mix(w, width(group.slice(0, i + 1).map((x) => x.text).join(' ')), prog(frame, c.in - 4, c.in + 14, E.out));
  }
  const o = prog(frame, first.in - 12, first.in + 4, E.smooth) * (1 - prog(frame, last.out, exitEnd, E.smooth));
  const pillW = w + 2 * PAD_X;
  const pillH = SIZE * TYPE.line.lead + 2 * PAD_Y;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: pillW,
        height: pillH,
        transform: `translate(${(W - pillW) / 2}px, ${H - BOTTOM - pillH}px)`,
        background: C.forest2,
        borderRadius: pillH / 2,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.10), 0 24px 70px rgba(0,0,0,0.22)`,
        opacity: o,
      }}
    >
      <div style={{ position: 'absolute', left: PAD_X, top: PAD_Y, display: 'flex', whiteSpace: 'pre' }}>
        {started.map((c, j) => (
          <React.Fragment key={c.id}>
            {j > 0 ? <span style={{ ...typeStyle('line'), color: C.onDark }}> </span> : null}
            <Words
              id={c.id}
              text={c.text}
              frame={frame}
              start={c.in}
              out={c.out}
              size={SIZE}
              style={{ ...typeStyle('line'), color: C.onDark }}
              wordStyle={() => ({ color: mixColor(accentOf(c.id), C.onDark, prog(frame, c.resolved, c.resolved + f60(24), E.smooth)) })}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export const Captions: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    {GROUPS.map((g) => (
      <Pill key={g[0].id} frame={frame} group={g} />
    ))}
  </AbsoluteFill>
);

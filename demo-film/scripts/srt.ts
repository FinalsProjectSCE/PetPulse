// npx tsx scripts/srt.ts -> out/captions.srt, from the same COPY the film burns in.
import { mkdirSync, writeFileSync } from 'node:fs';
import { COPY, FPS } from '../src/timeline';

const ts = (f: number) => {
  const ms = Math.round((f / FPS) * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
// a build chain is one caption that grows: each cue shows the line so far
const lines = COPY.map((c) => {
  const before = c.chain && c.mode === 'build' ? COPY.filter((x) => x.chain === c.chain && x.in < c.in).map((x) => x.text) : [];
  const next = c.chain ? COPY.find((x) => x.chain === c.chain && x.in > c.in) : undefined;
  return { from: c.in, to: next ? next.in : c.out, text: [...before, c.text].join(' ') };
});
mkdirSync('out', { recursive: true });
writeFileSync('out/captions.srt', lines.map((l, i) => `${i + 1}\n${ts(l.from)} --> ${ts(l.to)}\n${l.text}\n`).join('\n'));
console.log(`wrote out/captions.srt (${lines.length} cues)`);

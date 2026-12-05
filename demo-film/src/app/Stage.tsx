// The stage every act directs: the forest stage, the app window (a real screenshot) under the
// anchor camera, regions swapped in from "after" screenshots, and the cursor.
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Medallion } from '../brand/Mark';
import { C } from '../brand/tokens';
import { Cursor, cursorArc, pressAt } from '../fx/Cursor';
import { clamp, E, type Ease, prog } from '../lib/anim';
import { camera, lc, type Shot, toScreen } from '../lib/camera';
import { H, W } from '../timeline';
import { type Box, mid, type PlateName, plateSrc, type Pt, VIEW } from './plates';

// ---------------------------------------------------------------- camera

/** Frame a world box so it fills `fill` of the frame (the tighter of width and height), centred on screen point (sx, sy). */
export const frameBox = (b: Box, fill = 0.8, sx = W / 2, sy = H / 2): Shot => {
  const c = mid(b);
  return { ax: c.x, ay: c.y, sx, sy, k: Math.min((W * fill) / b.width, (H * fill) / b.height) };
};
/** Frame a world point at scale k. */
export const framePt = (p: Pt, k: number, sx = W / 2, sy = H / 2): Shot => ({ ax: p.x, ay: p.y, sx, sy, k });
/** The whole app window, floating on the stage. */
export const WIDE: Shot = { ax: VIEW.w / 2, ay: VIEW.h / 2, sx: W / 2, sy: H / 2, k: 1.12 };

export type CamKey = { at: number; dur: number; to: Shot; ease?: Ease };

/** The camera at a local frame: each key blends from wherever the previous one left it (anchor chaining). */
export const track = (frame: number, start: Shot, keys: CamKey[]): Shot =>
  keys.reduce((s, k) => (frame < k.at ? s : lc(s, k.to, prog(frame, k.at, k.at + k.dur, k.ease ?? E.cam))), start);

// ---------------------------------------------------------------- the app window

export type PlateKey = { at: number; name: PlateName; fade?: number };

/** Which plates are visible at a frame and how opaque: each one dissolves in over its fade (in-app navigation). */
const plateStack = (frame: number, keys: PlateKey[]) => {
  const live = keys.filter((k) => frame >= k.at - 0.0001);
  const top = live.length - 1;
  return live
    .map((k, i) => ({ name: k.name, o: i === 0 ? 1 : prog(frame, k.at, k.at + (k.fade ?? 10), E.smooth) }))
    .filter((_, i) => {
      // a plate is hidden once a later plate is fully in
      const later = live.slice(i + 1).some((k) => frame >= k.at + (k.fade ?? 10));
      return !later || i === top;
    });
};

/** A screenshot at world size, decoded from the 3x capture so push-ins stay sharp. */
export const Plate: React.FC<{ name: PlateName; style?: React.CSSProperties }> = ({ name, style }) => (
  <Img src={staticFile(plateSrc(name))} style={{ position: 'absolute', left: 0, top: 0, width: VIEW.w, height: VIEW.h, ...style }} />
);

/**
 * A region of one screenshot drawn over the window: the "after" state of one element landing on
 * the beat. `src` is the region in its own plate; `at` (default src) is where it sits in the world.
 */
export const Region: React.FC<{ plate: PlateName; src: Box; at?: Pt; opacity?: number; dy?: number; scale?: number; radius?: number; shadow?: boolean }> = ({
  plate,
  src,
  at,
  opacity = 1,
  dy = 0,
  scale = 1,
  radius = 0,
  shadow = false,
}) => {
  const x = at?.x ?? src.x;
  const y = at?.y ?? src.y;
  if (opacity <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: src.width,
        height: src.height,
        overflow: 'hidden',
        borderRadius: radius,
        opacity,
        transformOrigin: '50% 50%',
        transform: `translate(${x}px, ${y + dy}px) scale(${scale})`,
        boxShadow: shadow ? '0 18px 40px -18px rgba(0,0,0,0.35)' : undefined,
      }}
    >
      <Plate name={plate} style={{ transform: `translate(${-src.x}px, ${-src.y}px)` }} />
    </div>
  );
};

/** The world: everything inside follows the camera. The app window is the first child. */
export const World: React.FC<{ shot: Shot; plates: PlateKey[]; frame: number; children?: React.ReactNode; drop?: number; opacity?: number }> = ({ shot, plates, frame, children, drop = 0, opacity = 1 }) => (
  <AbsoluteFill style={{ background: C.forest, overflow: 'hidden' }}>
    <div style={camera(shot)}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: VIEW.w,
          height: VIEW.h,
          borderRadius: 14,
          overflow: 'hidden',
          transform: `translate(0px, ${drop}px)`,
          opacity,
          boxShadow: '0 30px 90px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.08)',
        }}
      >
        {plateStack(frame, plates).map((p) => (
          <Plate key={p.name} name={p.name} style={{ opacity: p.o }} />
        ))}
        {children}
      </div>
    </div>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- the device

/**
 * The pet medallion drawn in screen space over a world avatar box (so it stays put when the
 * window drops away): the vector takes over from the screenshot as the camera pushes in.
 */
export const MedallionOver: React.FC<{ shot: Shot; avatar: Box; letter: string; opacity: number; glyph?: number; enamel?: string }> = ({
  shot,
  avatar,
  letter,
  opacity,
  glyph,
  enamel,
}) => {
  if (opacity <= 0) return null;
  const c = toScreen(shot, mid(avatar));
  const d = avatar.width * shot.k;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity, transform: `translate(${c.x - d / 2}px, ${c.y - d / 2}px)` }}>
      <Medallion size={d} letter={letter} glyph={glyph} enamel={enamel} />
    </div>
  );
};

/** Opacity of the vector medallion: 0 while the screenshot is sharp (k below lo), 1 once it would soften (k above hi). */
export const takeOver = (k: number, lo = 3.2, hi = 5) => clamp((Math.log(k) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)));

/** A focus outline the camera can lean on: a teal rounded ring around a world box. */
export const Spot: React.FC<{ b: Box; opacity: number; color?: string; radius?: number }> = ({ b, opacity, color = C.teal, radius = 12 }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: b.width,
        height: b.height,
        transform: `translate(${b.x}px, ${b.y}px)`,
        borderRadius: radius,
        boxShadow: `0 0 0 2.5px ${color}`,
        opacity,
      }}
    />
  );

// ---------------------------------------------------------------- cursor

export type CursorPlan = {
  show: number; // first frame (fades in over 10 f)
  hide: number; // fades out over 10 f from here
  path: { at: number; p: Pt }[]; // world points; travel between consecutive points on E.glide
  clicks: number[];
  travel?: number; // frames per hop (default 36)
  beam?: [number, number]; // frames the pointer is an I-beam (over a text field)
};

/** The text-field I-beam: a 2.5 px stem with 9 px crossbars over a white outline; its centre is the hotspot. */
const Beam: React.FC<{ x: number; y: number; scale: number; opacity: number }> = ({ x, y, scale, opacity }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, opacity, transform: `translate(${x}px, ${y}px) scale(${scale})`, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.25))' }}>
    <svg width={20} height={34} viewBox="0 0 20 34" style={{ position: 'absolute', left: -10, top: -17 }}>
      <path d="M5.5 2h9M10 2v30M5.5 32h9" fill="none" stroke={C.white} strokeWidth={5} strokeLinecap="round" />
      <path d="M5.5 2h9M10 2v30M5.5 32h9" fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  </div>
);

/** Cursor screen state: world point -> screen through the shot; scale grows gently with the camera. */
export const CursorLayer: React.FC<{ frame: number; shot: Shot; plan: CursorPlan }> = ({ frame, shot, plan }) => {
  const { path, travel = 36 } = plan;
  let p = path[0].p;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (frame >= b.at - travel) p = cursorArc(a.p, b.p, prog(frame, b.at - travel, b.at, E.glide), 0.15);
  }
  const s = toScreen(shot, p);
  const o = Math.min(prog(frame, plan.show, plan.show + 10, E.smooth), 1 - prog(frame, plan.hide, plan.hide + 10, E.smooth));
  if (o <= 0) return null;
  const press = Math.max(0, ...plan.clicks.map((c) => pressAt(frame, c)));
  const scale = clamp(shot.k / 1.5, 0.95, 1.7);
  if (plan.beam && frame >= plan.beam[0] && frame < plan.beam[1]) return <Beam x={s.x} y={s.y} opacity={o} scale={scale * (1 - 0.1 * press)} />;
  return <Cursor x={s.x} y={s.y} opacity={o} press={press} scale={scale} />;
};

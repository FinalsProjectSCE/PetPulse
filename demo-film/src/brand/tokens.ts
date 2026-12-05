// Brand tokens: the only place a colour, face or type size is written down. Acts import these;
// scripts/lint-film.mjs fails any hex colour that is not declared here.
//
// cinetic:brand-supplied PetPulse "Living Pet Passport" palette and faces (design-system/petpulse/MASTER.md,
// frontend/src/styles/tokens.css): terracotta, oat linen, brass and Calistoga are the brand's own; see BRIEF.md.
import type React from 'react';
import { safeInsets } from '../lib/safe';
import { H, W } from '../timeline';

export const C = {
  // The stage: the brand's obsidian forest (the app's sidebar and dark showcase bands).
  forest: '#0f1814',
  forest2: '#1a2621', // raised dark surfaces (the caption pill)
  onDark: '#f4efe6', // cinetic:brand-supplied primary text on forest (--pp-on-dark)
  onDark2: '#b4c2bb', // secondary text on forest (--pp-on-dark-2)
  // The owner's side: terracotta (--pp-terra). On the forest stage it is lifted for contrast.
  terra: '#b5461f', // cinetic:brand-supplied owner colour, the medallion's enamel
  terraLift: '#e98a62', // cinetic:brand-supplied terracotta lifted for type on forest (6.6:1)
  // The vet's side: clinic teal (--pp-teal on light, --pp-teal-bright on dark).
  teal: '#0f766e',
  tealBright: '#5eead4',
  brass: '#c9a44c', // cinetic:brand-supplied the medallion's rim (--pp-brass)
  enamelText: '#f6f1df', // cinetic:brand-supplied the medallion's initial (app: .pet-avatar color)
  // Starter roles the shared helpers read, mapped onto the brand.
  ink: '#16201c',
  ink2: '#1a2621',
  paper: '#0f1814', // the film's stage is dark: helpers that fill "paper" fill forest
  mist: '#1a2621',
  line: '#2a3a33',
  mute: '#b4c2bb',
  white: '#ffffff',
  accent: '#5eead4', // the vet's teal on dark, the meaning the starter's "accent" slot carries here
};

export const FONT = {
  display: '"Calistoga", Georgia, serif', // cinetic:brand-supplied the brand's display face (statements, wordmark)
  text: '"Inter Variable", system-ui, sans-serif', // the app's UI face
  mono: '"JetBrains Mono Variable", ui-monospace, monospace', // the app's metadata face
};

/** Faces the FontGate waits for before anything renders or measures (one entry per weight in use). */
export const FACES = ['400 16px "Calistoga"', '400 16px "Inter Variable"', '600 16px "Inter Variable"', '500 16px "JetBrains Mono Variable"'];

/** Layout unit: 1 at 1080p. */
export const U = Math.min(W, H) / 1080;

// One token per role, reused everywhere (size in px at 1080p). Calistoga ships one weight (400).
export const TYPE = {
  display: { size: 132, weight: 400, track: -0.018, lead: 1.0 }, // the wordmark
  line: { size: 58, weight: 400, track: -0.018, lead: 1.1 }, // captions (Calistoga, in the pill)
  secondary: { size: 34, weight: 500, track: 0.01, lead: 1.2 }, // the course line under the wordmark (Inter)
  ui: { size: 24, weight: 500, track: -0.01, lead: 1.3 },
};

/** CSS for a type role at a size (px). Display roles use Calistoga, the rest Inter. Tabular figures always. */
export const typeStyle = (role: keyof typeof TYPE, size = TYPE[role].size * U): React.CSSProperties => ({
  fontFamily: role === 'display' || role === 'line' ? FONT.display : FONT.text,
  fontSize: size,
  fontWeight: TYPE[role].weight,
  letterSpacing: `${TYPE[role].track}em`,
  lineHeight: TYPE[role].lead,
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'pre',
});

/** Safe margins for a w x h frame (96 x 64 px at 1920x1080). */
export const safeArea = (w: number, h: number) => {
  const i = safeInsets(undefined, w, h);
  return { x: Math.max(i.left, i.right), y: Math.max(i.top, i.bottom) };
};
export const SAFE = safeArea(W, H);

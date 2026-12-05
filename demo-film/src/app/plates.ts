// The real PetPulse screens (capture/flow.mjs, 3x density) and the boxes of their elements, in
// CSS px of the 1440 x 900 viewport. The film's world is one viewport: world px = CSS px.
import manifest from './manifest.json';

export const VIEW = { w: 1440, h: 900 };

export type Box = { x: number; y: number; width: number; height: number };
export type Pt = { x: number; y: number };
export type PlateName = keyof typeof manifest;

const boxes = manifest as unknown as Record<PlateName, { file: string; boxes: Record<string, Box> }>;

/** A captured element box; throws if the capture did not record it, so a stale manifest fails loudly. */
export const box = (plate: PlateName, key: string): Box => {
  const b = boxes[plate]?.boxes[key];
  if (!b) throw new Error(`plates: no box "${key}" in ${plate}`);
  return b;
};

export const plateSrc = (plate: PlateName) => `plates/${boxes[plate].file}`;

export const mid = (b: Box): Pt => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
export const pad = (b: Box, px: number, py = px): Box => ({ x: b.x - px, y: b.y - py, width: b.width + 2 * px, height: b.height + 2 * py });
export const rect = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });

/**
 * Boxes read off the gridded plates (out/qa/grid-*.png) where the capture's selector missed or
 * the element is a region rather than one node.
 */
export const BX = {
  doseTile: rect(389, 367, 224, 160), // med-due / med-given: today's 08:00 Apoquel tile
  doseFoot: rect(396, 468, 210, 50), // the tile's button row: "Mark as given" -> "Given ... Undo"
  weightAdd: rect(1283, 234, 62, 36), // weight-before: Add
  weightChartNew: { x: 1299, y: 386 }, // weight-after: the newest point
  ledgerRow: rect(367, 735, 979, 58), // weight-after: the 12.6 kg row
  summaryBefore: rect(367, 325, 979, 106), // weight-before tiles
  summaryAfter: rect(367, 217, 979, 106), // weight-after tiles
  visitCard: rect(368, 526, 976, 288), // visit-saved: the visit folio
  rxStrip: rect(393, 738, 930, 56), // visit-saved: Prescribed strip
  cardGap: rect(1040, 357, 336, 194), // owner-two-pets: empty slot right of the cards (covers Miso's card)
};

import { test } from "node:test";
import assert from "node:assert/strict";
import { chartPoints, formatChange, overallChange, sortEntries, withChanges } from "../lib/weights.js";

const e = (id, measured_on, weight_kg) => ({ id, measured_on, weight_kg });

test("sorts newest first; on the same day the later-added entry comes first", () => {
  const sorted = sortEntries([e(1, "2026-01-10", "30.00"), e(3, "2026-03-01", "32.00"), e(2, "2026-03-01", "31.00")]);
  assert.deepEqual(sorted.map((x) => x.id), [3, 2, 1]);
});

test("each entry gets its change from the one before it; the oldest has none", () => {
  const rows = withChanges([e(1, "2026-01-10", "30.00"), e(2, "2026-02-01", "30.40"), e(3, "2026-03-01", "29.20")]);
  assert.deepEqual(rows.map((x) => [x.id, x.change]), [[3, -1.2], [2, 0.4], [1, null]]);
});

test("overall change is latest minus oldest, with a percentage", () => {
  assert.deepEqual(overallChange([e(1, "2026-01-10", "30.00"), e(2, "2026-03-01", "32.00")]), { kg: 2, percent: 6.7 });
  assert.equal(overallChange([e(1, "2026-01-10", "30.00")]), null);
});

test("formats a change with its sign", () => {
  assert.equal(formatChange(0.4), "+0.4 kg");
  assert.equal(formatChange(-1.2), "−1.2 kg");
  assert.equal(formatChange(0), "No change");
});

test("chart points run oldest to newest across the width, heaviest at the top", () => {
  const points = chartPoints([e(2, "2026-03-01", "32.00"), e(1, "2026-01-01", "30.00"), e(3, "2026-02-01", "31.00")], 300, 100, 10);
  assert.deepEqual(points.map((p) => p.entry.id), [1, 3, 2]);
  assert.equal(points[0].x, 10);
  assert.equal(points[2].x, 290);
  assert.equal(points[2].y, 10); // heaviest
  assert.equal(points[0].y, 90); // lightest
});

test("a single entry or a flat line sits in the middle", () => {
  const [only] = chartPoints([e(1, "2026-01-01", "30.00")], 300, 100, 10);
  assert.deepEqual([only.x, only.y], [150, 50]);
  const flat = chartPoints([e(1, "2026-01-01", "30.00"), e(2, "2026-02-01", "30.00")], 300, 100, 10);
  assert.deepEqual(flat.map((p) => p.y), [50, 50]);
});

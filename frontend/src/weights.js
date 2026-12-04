// Weight history helpers: pure functions over entries shaped like the API's
// { id, measured_on: "YYYY-MM-DD", weight_kg: "31.20" }. Tested in weights.test.js.

const round = (value, places) => Math.round(value * 10 ** places) / 10 ** places;
const kg = (entry) => Number(entry.weight_kg);

/** Newest first: by date, and on the same day the later-added (higher id) first — the server's order. */
export function sortEntries(entries) {
  return [...entries].sort((a, b) => b.measured_on.localeCompare(a.measured_on) || b.id - a.id);
}

/** Newest first, each with `change` in kg against the entry before it (null for the oldest). */
export function withChanges(entries) {
  const sorted = sortEntries(entries);
  return sorted.map((entry, i) => {
    const previous = sorted[i + 1];
    return { ...entry, change: previous ? round(kg(entry) - kg(previous), 2) : null };
  });
}

/** Latest minus oldest, in kg and percent; null with fewer than two entries. */
export function overallChange(entries) {
  if (entries.length < 2) return null;
  const sorted = sortEntries(entries);
  const first = kg(sorted[sorted.length - 1]);
  const diff = kg(sorted[0]) - first;
  return { kg: round(diff, 2), percent: round((diff / first) * 100, 1) };
}

/** "+0.4 kg", "−1.2 kg" (a real minus sign) or "No change". */
export function formatChange(change) {
  if (change === 0) return "No change";
  return `${change > 0 ? "+" : "−"}${Math.abs(change)} kg`;
}

/**
 * Chart positions inside a width × height box with `pad` around it, oldest to newest.
 * x follows the date, y the weight (heaviest at the top); a single point or a flat line sits in the middle.
 */
export function chartPoints(entries, width, height, pad) {
  const ordered = sortEntries(entries).reverse();
  const times = ordered.map((entry) => Date.parse(entry.measured_on));
  const weights = ordered.map(kg);
  const [t0, t1] = [Math.min(...times), Math.max(...times)];
  const [w0, w1] = [Math.min(...weights), Math.max(...weights)];
  const scale = (value, lo, hi, from, to) => (hi === lo ? (from + to) / 2 : from + ((value - lo) / (hi - lo)) * (to - from));
  return ordered.map((entry, i) => ({
    entry,
    x: scale(times[i], t0, t1, pad, width - pad),
    y: scale(weights[i], w0, w1, height - pad, pad),
  }));
}

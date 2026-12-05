import React from "react";
import { showDate } from "../lib/petAge";
import { chartPoints } from "../lib/weights";

const WIDTH = 600;
const HEIGHT = 180;
const PAD = 16;

/** A small line chart of the weight history, oldest on the left. Drawn as plain SVG, no chart library. */
export default function WeightChart({ entries }) {
  const points = chartPoints(entries, WIDTH, HEIGHT, PAD);
  const first = points[0].entry;
  const last = points[points.length - 1].entry;
  const label = `Weight from ${Number(first.weight_kg)} kg on ${showDate(first.measured_on)} to ${Number(last.weight_kg)} kg on ${showDate(last.measured_on)}`;

  return (
    <figure className="weight-chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
        <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} />
        {points.map((p) => (
          <circle key={p.entry.id} cx={p.x} cy={p.y} r="5">
            <title>{`${Number(p.entry.weight_kg)} kg · ${showDate(p.entry.measured_on)}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption>
        <span>{showDate(first.measured_on)}</span>
        <span>{showDate(last.measured_on)}</span>
      </figcaption>
    </figure>
  );
}

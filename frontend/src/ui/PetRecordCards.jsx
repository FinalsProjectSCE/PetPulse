import React from "react";
import {
  IconActivity,
  IconCapsule,
  IconChart,
  IconDocument,
  IconShield,
  IconStethoscope,
} from "./Icons";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");

/** Parse "YYYY-MM-DD" (as local parts) or an ISO datetime string into calendar-leaf pieces. */
export function dateParts(iso) {
  if (!iso) return { month: "—", day: "—", year: "", time: "" };
  if (iso.includes("T")) {
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      return {
        month: MONTHS[dt.getMonth()],
        day: pad(dt.getDate()),
        year: String(dt.getFullYear()),
        time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
      };
    }
  }
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return {
    month: MONTHS[(m || 1) - 1] ?? "—",
    day: d ? pad(d) : "—",
    year: y ? String(y) : "",
    time: "",
  };
}

/** Tactile tear-off calendar date leaf used in Vet Visits and Reminders cards. */
export function DateLeaf({ iso, showYear = false, showTime = false, tone = "neutral" }) {
  const { month, day, year, time } = dateParts(iso);
  return (
    <div className={`ppp-leaf tone-${tone}`} aria-hidden="true">
      <span className="ppp-leaf-month">{month}</span>
      <span className="ppp-leaf-day">{day}</span>
      {showTime && time ? (
        <span className="ppp-leaf-sub">{time}</span>
      ) : showYear && year ? (
        <span className="ppp-leaf-sub">{year}</span>
      ) : null}
    </div>
  );
}

const TIMELINE_ICONS = {
  VACCINE: IconShield,
  TREATMENT: IconShield,
  MEDICATION: IconCapsule,
  VET_VISIT: IconStethoscope,
  SYMPTOM: IconActivity,
  DOCUMENT: IconDocument,
  WEIGHT: IconChart,
};

/** Circular icon node sitting on the Medical File vertical timeline spine. */
export function TimelineNode({ type, tone }) {
  const Icon = TIMELINE_ICONS[type] ?? IconDocument;
  return (
    <span className={`ppp-tl-node ${tone}`} aria-hidden="true">
      <Icon />
    </span>
  );
}

/** Initials avatar for Care Team members in Sharing. */
export function PersonAvatar({ name, role }) {
  const parts = (name || "?")
    .replace(/^Dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : (parts[0]?.slice(0, 2) || "?").toUpperCase();
  const tone = role === "VETERINARIAN" ? "is-vet" : "is-family";
  return (
    <span className={`ppp-person-avatar ${tone}`} aria-hidden="true">
      {initials}
    </span>
  );
}

/** Tactile empty-state card so empty tabs look inviting instead of a bare sentence. */
export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="ppp-empty-card">
      {Icon && (
        <span className="ppp-empty-icon" aria-hidden="true">
          <Icon />
        </span>
      )}
      {title && <h4 className="ppp-empty-title">{title}</h4>}
      <p className="ppp-empty-body">{body}</p>
      {action && <div className="ppp-empty-action">{action}</div>}
    </div>
  );
}

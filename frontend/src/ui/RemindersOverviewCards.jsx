import React from "react";
import { relativeDay } from "../lib/dashboard";
import { showDateTime } from "../lib/petAge";
import { KINDS, REPEATS } from "../lib/reminders";
import { DateLeaf } from "./PetRecordCards";
import {
  IconAlert,
  IconArrowRight,
  IconBell,
  IconCapsule,
  IconCheckCircle,
  IconClock,
  IconPaw,
  IconRepeat,
} from "./Icons";

/** Browser notification status pill / one-click enable control in the Reminders header. */
export function NotificationControl({ permission, enableNotifications }) {
  if (permission === "granted") {
    return (
      <span className="ppr-notif-pill is-on" role="status">
        <span className="ppr-notif-dot" aria-hidden="true" />
        Browser alerts active
      </span>
    );
  }
  if (permission === "denied") {
    return (
      <span className="ppr-notif-pill is-blocked" role="status">
        <IconAlert />
        Alerts blocked in browser settings
      </span>
    );
  }
  if (permission === "unsupported") {
    return (
      <span className="ppr-notif-pill is-muted" role="status">
        <IconBell />
        Bell tracks due items in-app
      </span>
    );
  }
  return (
    <button type="button" className="ppr-notif-btn" onClick={enableNotifications}>
      <IconBell />
      Enable browser alerts
    </button>
  );
}

/** Three-tile bento summary at the top of the Reminders tab. */
export function RemindersSummaryStrip({ doseCount, overdueCount, upcomingCount, nextUpcoming, activeScope, onSelectScope }) {
  const needsCount = doseCount + overdueCount;
  return (
    <div className="ppr-summary" role="region" aria-label="Reminders summary">
      <button
        type="button"
        className={`ppr-stat-tile is-doses ${activeScope === "doses" ? "is-selected" : ""}`}
        onClick={() => onSelectScope(activeScope === "doses" ? "all" : "doses")}
      >
        <span className="ppr-stat-icon" aria-hidden="true">
          <IconCapsule />
        </span>
        <div className="ppr-stat-body">
          <span className="ppr-stat-label">Doses due today</span>
          <strong className="ppr-stat-value">{doseCount}</strong>
          <span className="ppr-stat-sub">
            {doseCount === 0 ? "No pending doses right now" : doseCount === 1 ? "1 dose waiting to be logged" : `${doseCount} doses waiting to be logged`}
          </span>
        </div>
      </button>

      <button
        type="button"
        className={`ppr-stat-tile ${overdueCount > 0 ? "is-overdue" : "is-clear"} ${activeScope === "overdue" ? "is-selected" : ""}`}
        onClick={() => onSelectScope(activeScope === "overdue" ? "all" : "overdue")}
      >
        <span className="ppr-stat-icon" aria-hidden="true">
          {overdueCount > 0 ? <IconAlert /> : <IconCheckCircle />}
        </span>
        <div className="ppr-stat-body">
          <span className="ppr-stat-label">Overdue</span>
          <strong className="ppr-stat-value">{overdueCount}</strong>
          <span className="ppr-stat-sub">
            {overdueCount === 0 ? "All caught up on past items" : `${needsCount} total item${needsCount === 1 ? "" : "s"} need attention`}
          </span>
        </div>
      </button>

      <button
        type="button"
        className={`ppr-stat-tile is-upcoming ${activeScope === "upcoming" ? "is-selected" : ""}`}
        onClick={() => onSelectScope(activeScope === "upcoming" ? "all" : "upcoming")}
      >
        <span className="ppr-stat-icon" aria-hidden="true">
          <IconBell />
        </span>
        <div className="ppr-stat-body">
          <span className="ppr-stat-label">Upcoming</span>
          <strong className="ppr-stat-value">{upcomingCount}</strong>
          <span className="ppr-stat-sub">
            {nextUpcoming ? `Next: ${nextUpcoming.title} (${relativeDay(nextUpcoming.due_at)})` : "Nothing scheduled ahead"}
          </span>
        </div>
      </button>
    </div>
  );
}

/** Tactile dose-due tile that jumps straight to that pet's Medications tab. */
export function DoseDueCard({ dose, onOpenPet }) {
  return (
    <li>
      <button type="button" className="ppr-dose-card" onClick={() => onOpenPet(dose.pet, "meds")}>
        <div className="ppr-dose-top">
          <span className="ppr-time-chip">
            <IconClock />
            {dose.time}
          </span>
          <span className="ppr-pet-chip">
            <IconPaw size={13} />
            {dose.pet_name}
          </span>
        </div>

        <div className="ppr-dose-main">
          <strong>{dose.name}</strong>
          <span className="ppr-dose-dosage">{dose.dosage}</span>
        </div>

        <div className="ppr-card-cta">
          <span>Log dose on {dose.pet_name}’s passport</span>
          <span className="ppr-arrow" aria-hidden="true">
            <IconArrowRight />
          </span>
        </div>
      </button>
    </li>
  );
}

/** Calendar date-leaf reminder card that jumps straight to that pet's Reminders tab. */
export function ReminderOverviewCard({ reminder: r, onOpenPet }) {
  const rel = relativeDay(r.due_at);
  return (
    <li>
      <button
        type="button"
        className={r.is_due ? "ppr-rem-card is-overdue" : "ppr-rem-card"}
        onClick={() => onOpenPet(r.pet, "reminders")}
      >
        <div className="ppr-rem-head">
          <DateLeaf iso={r.due_at} showTime tone={r.is_due ? "due" : "teal"} />
          <div className="ppr-rem-info">
            <div className="ppr-rem-tags">
              <span className="ppr-pet-chip">
                <IconPaw size={12} />
                {r.pet_name}
              </span>
              <span className="ppr-kind-chip">{KINDS[r.kind]}</span>
              <span className={`ppr-rel-chip ${r.is_due ? "is-due" : ""}`}>{rel}</span>
            </div>
            <strong className="ppr-rem-title">{r.title}</strong>
            <span className="ppr-rem-time">
              <time dateTime={r.due_at}>{showDateTime(r.due_at)}</time>
              {r.repeat !== "NONE" && (
                <span className="ppr-repeat-chip">
                  <IconRepeat />
                  {REPEATS[r.repeat]}
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="ppr-rem-foot">
          {r.medication_name ? (
            <span className="ppr-link-chip">
              <IconCapsule />
              {r.medication_name}
            </span>
          ) : (
            <span className="ppr-foot-hint">Open to mark done or edit</span>
          )}
          <span className="ppr-arrow" aria-hidden="true">
            <IconArrowRight />
          </span>
        </div>
      </button>
    </li>
  );
}

/** Calm all-clear state when nothing is due or matching the active filter. */
export function RemindersEmptyState({ hasFilter, onResetFilter }) {
  return (
    <div className="ppr-empty">
      <span className="ppr-empty-icon" aria-hidden="true">
        <IconCheckCircle />
      </span>
      <h3>{hasFilter ? "No reminders match this filter" : "All caught up"}</h3>
      <p>
        {hasFilter
          ? "Try switching back to all pets or clearing the status filter."
          : "No open reminders or pending doses across your pets. Add a reminder from any pet’s passport under Reminders."}
      </p>
      {hasFilter && (
        <button type="button" className="ppr-reset-btn" onClick={onResetFilter}>
          Show all reminders
        </button>
      )}
    </div>
  );
}

import React from "react";
import { localToday, showDate } from "../lib/petAge";
import {
  IconAlert,
  IconArrowRight,
  IconCheckCircle,
  IconClock,
} from "./Icons";

const SECTION_LABELS = {
  visits: "Vet visit",
  documents: "Document",
  care: "Care",
  meds: "Medication",
  symptoms: "Symptom",
  weight: "Weight",
  file: "File",
};

const SEVERITY_LABEL = {
  MILD: "Mild",
  MODERATE: "Moderate",
  SEVERE: "Severe",
};

/** Compute overall clinical triage status from the /summary/ payload. */
export function triageStatus(summary) {
  if (!summary) return null;
  const overdue = summary.care_attention.filter((c) => c.due_status === "OVERDUE").length;
  const severe = summary.open_symptoms.filter((s) => s.severity === "SEVERE").length;
  const openSymptoms = summary.open_symptoms.length;
  const dueSoon = summary.care_attention.length - overdue;

  if (overdue > 0 || severe > 0) {
    const count = overdue + severe;
    return {
      tone: "due",
      label: `${count} urgent item${count === 1 ? "" : "s"}`,
      urgent: true,
    };
  }
  if (openSymptoms > 0 || dueSoon > 0) {
    const count = openSymptoms + dueSoon;
    return {
      tone: "soon",
      label: `${count} item${count === 1 ? "" : "s"} to review`,
      urgent: false,
    };
  }
  return {
    tone: "ok",
    label: "Chart clear",
    urgent: false,
  };
}

/** Top-bar clinical status pill in the At a Glance header. */
export function TriageStatusPill({ status }) {
  if (!status) return null;
  return (
    <span className={`ppp-triage-pill tone-${status.tone}`} role="status">
      {status.tone === "ok" ? <IconCheckCircle /> : <IconAlert />}
      {status.label}
    </span>
  );
}

/** One color-coded quadrant card inside the At a Glance triage board. */
export function GlanceQuadrant({ id, title, icon: Icon, tone, count, countLabel, empty, children }) {
  return (
    <section className={`ppp-gq tone-${tone}`} aria-labelledby={`glance-${id}`}>
      <header className="ppp-gq-head">
        <div className="ppp-gq-title-wrap">
          <span className="ppp-gq-icon" aria-hidden="true">
            <Icon />
          </span>
          <h4 id={`glance-${id}`} className="ppp-gq-title">{title}</h4>
        </div>
        <span className={`ppp-gq-count ${count === 0 ? "is-zero" : ""}`}>
          {count === 0 ? "0" : countLabel || count}
        </span>
      </header>

      {count === 0 ? (
        <div className="ppp-gq-empty">
          <span className="ppp-gq-empty-icon" aria-hidden="true">
            <IconCheckCircle />
          </span>
          <span>{empty}</span>
        </div>
      ) : (
        <ul className={`ppp-gq-list ${id === "latest" ? "is-timeline" : ""}`}>
          {children}
        </ul>
      )}
    </section>
  );
}

/** Active medication row: bold drug name + dosage pill + time chips + end date. */
export function MedGlanceRow({ med }) {
  return (
    <li>
      <a className="ppp-gq-row" href="#meds-section">
        <span className="ppp-gq-row-main">
          <span className="ppp-gq-row-top">
            <strong className="ppp-gq-name">{med.name}</strong>
            {med.dosage && <span className="ppp-gq-chip">{med.dosage}</span>}
          </span>
          <span className="ppp-gq-row-meta">
            {med.frequency === "AS_NEEDED" ? (
              <span className="ppp-gq-time">As needed</span>
            ) : (
              med.dose_times.map((t) => (
                <span key={t} className="ppp-gq-time">
                  <IconClock />
                  {t}
                </span>
              ))
            )}
            {med.end_date && <span className="ppp-gq-sub">until {showDate(med.end_date)}</span>}
          </span>
        </span>
        <span className="ppp-gq-arrow" aria-hidden="true">
          <IconArrowRight />
        </span>
      </a>
    </li>
  );
}

/** Care attention row: explicit Overdue/Due soon pill + vaccine name + due date. */
export function CareGlanceRow({ item }) {
  const isOverdue = item.due_status === "OVERDUE";
  return (
    <li>
      <a className={`ppp-gq-row ${isOverdue ? "is-alert" : ""}`} href="#care-section">
        <span className="ppp-gq-row-main">
          <span className="ppp-gq-row-top">
            <span className={`ppp-gq-badge ${isOverdue ? "is-due" : "is-soon"}`}>
              {isOverdue ? "Overdue" : "Due soon"}
            </span>
            <strong className="ppp-gq-name">{item.name}</strong>
          </span>
          <span className="ppp-gq-row-meta">
            <span className="ppp-gq-sub">
              {isOverdue ? `Overdue since ${showDate(item.next_due)}` : `Due ${showDate(item.next_due)}`}
            </span>
          </span>
        </span>
        <span className="ppp-gq-arrow" aria-hidden="true">
          <IconArrowRight />
        </span>
      </a>
    </li>
  );
}

/** Open symptom row: color-coded Mild/Moderate/Severe badge + description + start date. */
export function SymptomGlanceRow({ symptom }) {
  const sevKey = (symptom.severity || "MILD").toLowerCase();
  const since = showDate(localToday(new Date(symptom.occurred_at)));
  return (
    <li>
      <a className={`ppp-gq-row ${sevKey === "severe" ? "is-alert" : ""}`} href="#symptoms-section">
        <span className="ppp-gq-row-main">
          <span className="ppp-gq-row-top">
            <span className={`ppp-gq-badge sev-${sevKey}`}>
              {SEVERITY_LABEL[symptom.severity] || symptom.severity}
            </span>
            <strong className="ppp-gq-name">{symptom.description}</strong>
          </span>
          <span className="ppp-gq-row-meta">
            <span className="ppp-gq-sub">Ongoing since {since}</span>
          </span>
        </span>
        <span className="ppp-gq-arrow" aria-hidden="true">
          <IconArrowRight />
        </span>
      </a>
    </li>
  );
}

/** PET-7: a recent document — type chip, name, and the date on the paper. */
export function DocumentGlanceRow({ doc }) {
  return (
    <li>
      <a className="ppp-gq-row" href="#documents-section">
        <span className="ppp-gq-row-main">
          <span className="ppp-gq-row-top">
            <span className="ppp-gq-chip">{doc.doc_type_label}</span>
            <strong className="ppp-gq-name">{doc.name}</strong>
          </span>
          <span className="ppp-gq-row-meta">
            <span className="ppp-gq-sub">Dated {showDate(doc.document_date)}</span>
          </span>
        </span>
        <span className="ppp-gq-arrow" aria-hidden="true">
          <IconArrowRight />
        </span>
      </a>
    </li>
  );
}

/** Recent file event row inside the mini-timeline quadrant. */
export function RecentGlanceRow({ event }) {
  return (
    <li className="ppp-gq-tl-item">
      <span className="ppp-gq-tl-dot" aria-hidden="true" />
      <a className="ppp-gq-row" href={`#${event.section}-section`}>
        <span className="ppp-gq-row-main">
          <span className="ppp-gq-row-top">
            <time className="ppp-gq-date" dateTime={event.date}>{showDate(event.date)}</time>
            {SECTION_LABELS[event.section] && (
              <span className="ppp-gq-chip">{SECTION_LABELS[event.section]}</span>
            )}
          </span>
          <strong className="ppp-gq-name">{event.title}</strong>
        </span>
        <span className="ppp-gq-arrow" aria-hidden="true">
          <IconArrowRight />
        </span>
      </a>
    </li>
  );
}

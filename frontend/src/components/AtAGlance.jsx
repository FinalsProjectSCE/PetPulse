import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { onRecordsChanged } from "../lib/recordsChanged";
import {
  CareGlanceRow,
  DocumentGlanceRow,
  GlanceQuadrant,
  MedGlanceRow,
  RecentGlanceRow,
  SymptomGlanceRow,
  TriageStatusPill,
  triageStatus,
} from "../ui/AtAGlanceCards";
import {
  IconActivity,
  IconCapsule,
  IconChevronDown,
  IconDocument,
  IconShield,
  IconStethoscope,
  IconTimeline,
} from "../ui/Icons";

/**
 * PET-10 (US-10): the vet's "At a glance" exam-room triage board for one patient:
 * active medicines, vaccinations & treatments due, open symptoms, latest file entries and recent documents (PET-7).
 * Reloads when a record changes; `onAccessLost()` runs when the server answers 404.
 */
export default function AtAGlance({ pet, onAccessLost }) {
  const [summary, setSummary] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const load = () =>
      apiFetch(`/pets/${pet.id}/summary/`)
        .then((data) => {
          setSummary(data);
          setError("");
        })
        .catch((err) => {
          if (err.status === 404) onAccessLost?.();
          setSummary(null); // never show an old summary next to an error
          setError(err.message);
        });
    load();
    return onRecordsChanged(pet.id, load); // a vet with edit access added or changed something below
  }, [pet.id]);

  const status = triageStatus(summary);
  const overdueCount = summary ? summary.care_attention.filter((c) => c.due_status === "OVERDUE").length : 0;

  return (
    <section className="ppp-glance" aria-labelledby="glance-heading">
      <header className="ppp-glance-head">
        <div className="ppp-glance-brand">
          <span className="ppp-glance-emblem" aria-hidden="true">
            <IconStethoscope />
          </span>
          <div>
            <span className="ppp-glance-eyebrow">EXAM-ROOM SUMMARY</span>
            <div className="ppp-glance-title-row">
              <h3 id="glance-heading" className="ppp-glance-title">At a glance</h3>
              <TriageStatusPill status={status} />
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`ppp-glance-toggle ${expanded ? "is-open" : ""}`}
          aria-expanded={expanded}
          aria-controls="ppp-glance-body"
          onClick={() => setExpanded((v) => !v)}
        >
          <span>{expanded ? "Hide summary" : "Show summary"}</span>
          <IconChevronDown />
        </button>
      </header>

      {error && (
        <div className="error-alert" role="alert">
          Couldn't load the summary: {error}
        </div>
      )}

      <div id="ppp-glance-body" className="ppp-glance-body" hidden={!expanded}>
        {!summary && !error && (
          <div className="ppp-glance-skeletons" role="status" aria-label="Loading clinical summary">
            <div className="ppp-glance-skel" />
            <div className="ppp-glance-skel" />
            <div className="ppp-glance-skel" />
            <div className="ppp-glance-skel" />
          </div>
        )}

        {summary && (
          <div className="ppp-glance-grid">
            <GlanceQuadrant
              id="meds"
              title="Active medicines"
              icon={IconCapsule}
              tone="terra"
              count={summary.active_medications.length}
              countLabel={`${summary.active_medications.length} active`}
              empty="No active medicines."
            >
              {summary.active_medications.map((med) => (
                <MedGlanceRow key={med.id} med={med} />
              ))}
            </GlanceQuadrant>

            <GlanceQuadrant
              id="care"
              title="Vaccinations & care due"
              icon={IconShield}
              tone={overdueCount > 0 ? "due" : "soon"}
              count={summary.care_attention.length}
              countLabel={
                overdueCount > 0
                  ? `${overdueCount} overdue`
                  : `${summary.care_attention.length} due soon`
              }
              empty="Nothing overdue or due in the next 30 days."
            >
              {summary.care_attention.map((item) => (
                <CareGlanceRow key={item.id} item={item} />
              ))}
            </GlanceQuadrant>

            <GlanceQuadrant
              id="symptoms"
              title="Open symptoms"
              icon={IconActivity}
              tone={summary.open_symptoms.length > 0 ? "due" : "ok"}
              count={summary.open_symptoms.length}
              countLabel={`${summary.open_symptoms.length} open`}
              empty="No open symptoms reported."
            >
              {summary.open_symptoms.map((symptom) => (
                <SymptomGlanceRow key={symptom.id} symptom={symptom} />
              ))}
            </GlanceQuadrant>

            <GlanceQuadrant
              id="latest"
              title="Latest in the file"
              icon={IconTimeline}
              tone="teal"
              count={summary.recent_events.length}
              countLabel={`${summary.recent_events.length} recent`}
              empty="Nothing recorded yet."
            >
              {summary.recent_events.map((event) => (
                <RecentGlanceRow key={event.id} event={event} />
              ))}
            </GlanceQuadrant>

            <GlanceQuadrant
              id="documents"
              title="Recent documents"
              icon={IconDocument}
              tone="brass"
              count={summary.recent_documents.length}
              countLabel={`${summary.recent_documents.length} newest`}
              empty="No documents uploaded yet."
            >
              {summary.recent_documents.map((doc) => (
                <DocumentGlanceRow key={doc.id} doc={doc} />
              ))}
            </GlanceQuadrant>
          </div>
        )}
      </div>
    </section>
  );
}

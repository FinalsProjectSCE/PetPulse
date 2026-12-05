import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { careLine, medLine, symptomLine } from "../glance";
import { showDate } from "../petAge";
import { onRecordsChanged } from "../recordsChanged";
import { IconActivity, IconCapsule, IconShield, IconTimeline } from "../ui/Icons";

/** One block of the card: a heading with icon, then the lines (each a link to the section that holds the record) or an empty text. */
function GlanceBlock({ id, title, icon: Icon, items, empty }) {
  return (
    <section className="glance-block" aria-labelledby={`glance-${id}`}>
      <h4 id={`glance-${id}`} className="glance-title">
        {Icon && <Icon />}
        {title}
      </h4>
      {items.length === 0 ? (
        <p className="glance-empty">{empty}</p>
      ) : (
        <ul className="glance-list">
          {items.map((item) => (
            <li key={item.key} className={item.alert ? "glance-alert" : undefined}>
              <a href={`#${item.section}-section`}>{item.text}</a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * PET-10 (US-10): the vet's "At a glance" for one patient: active medicines, vaccinations and treatments
 * that need attention, open symptoms and the latest entries in the file. Reloads when a record changes.
 * `onAccessLost()` runs when the server answers 404: the owner removed this vet's access.
 */
export default function AtAGlance({ pet, onAccessLost }) {
  const [summary, setSummary] = useState(null); // null while loading
  const [error, setError] = useState("");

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

  return (
    <section className="med-section glance-card" aria-labelledby="glance-heading">
      <h3 id="glance-heading" className="med-form-title">At a glance</h3>
      {error && <div className="error-alert" role="alert">Couldn't load the summary: {error}</div>}
      {!summary && !error && <p className="glance-empty" role="status">Loading the summary…</p>}
      {summary && (
        <div className="glance-grid">
          <GlanceBlock id="meds" title="Active medicines" icon={IconCapsule} empty="No active medicines."
            items={summary.active_medications.map((m) => ({ key: m.id, section: "meds", text: medLine(m) }))} />
          <GlanceBlock id="care" title="Vaccinations & treatments due" icon={IconShield} empty="Nothing overdue or due in the next 30 days."
            items={summary.care_attention.map((c) => ({
              key: c.id, section: "care", text: careLine(c), alert: c.due_status === "OVERDUE",
            }))} />
          <GlanceBlock id="symptoms" title="Open symptoms" icon={IconActivity} empty="No open symptoms."
            items={summary.open_symptoms.map((s) => ({ key: s.id, section: "symptoms", text: symptomLine(s) }))} />
          <GlanceBlock id="latest" title="Latest in the file" icon={IconTimeline} empty="Nothing recorded yet."
            items={summary.recent_events.map((e) => ({
              key: e.id, section: e.section, text: `${showDate(e.date)} · ${e.title}`,
            }))} />
        </div>
      )}
    </section>
  );
}

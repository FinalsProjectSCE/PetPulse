import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { groupByMonth } from "../lib/medicalFile";
import { showDate } from "../lib/petAge";
import { onRecordsChanged } from "../lib/recordsChanged";
import { sectionLinkLabel } from "../lib/sharing";
import FileEventDetails from "./FileEventDetails";
import RecordSection from "./RecordSection";
import { EmptyState, TimelineNode } from "../ui/PetRecordCards";
import { IconArrowRight, IconTimeline } from "../ui/Icons";

// Event type → [label, badge tone]. Each story adds one timeline source (vet visits: PET-11; documents: PET-7).
const TYPES = {
  VACCINE: ["Vaccine", "file-vaccine"],
  TREATMENT: ["Treatment", "file-treatment"],
  MEDICATION: ["Medication", "file-medication"],
  VET_VISIT: ["Vet visit", "file-visit"],
  SYMPTOM: ["Symptom", "file-symptom"],
  DOCUMENT: ["Document", "file-document"],
  WEIGHT: ["Weight", "file-weight"],
};

const FILTERS = [
  ["", "All"],
  ["VACCINE", "Vaccines"],
  ["TREATMENT", "Treatments"],
  ["MEDICATION", "Medications"],
  ["VET_VISIT", "Vet visits"],
  ["SYMPTOM", "Symptoms"],
  ["DOCUMENT", "Documents"],
  ["WEIGHT", "Weight"],
];

const WHAT = {
  GIVEN: "Given", STARTED: "Started", ENDED: "Ended", NOTED: "Noted", COMPLETED: "Completed", ADDED: "Added", WEIGHED: "Weighed", VISITED: "Visit",
};

const SECTION_NAME = { care: "Vaccinations & treatments", meds: "Medications", symptoms: "Symptoms", weight: "Weight", visits: "Vet visits", documents: "Documents" };

/**
 * PET-2 (US-2) + PET-19 (US-19): the pet's medical file — every medical event on one timeline, by month,
 * filterable by type, newest or oldest first; an event opens its full details in a dialog.
 */
export default function MedicalFilePanel({ pet }) {
  const [events, setEvents] = useState(null); // null until first opened
  const [filter, setFilter] = useState("");
  const [order, setOrder] = useState("newest");
  const [selected, setSelected] = useState(null); // the event shown in the dialog
  const [error, setError] = useState("");
  const opened = useRef(false);
  const dialogRef = useRef(null);

  // Reloaded each time the file opens, and whenever a section changes a record (PET-19 AC5).
  function load() {
    opened.current = true;
    apiFetch(`/pets/${pet.id}/medical-file/`)
      .then((data) => {
        setEvents(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => onRecordsChanged(pet.id, () => opened.current && load()), [pet.id]);

  function showEvent(item) {
    setSelected(item);
    dialogRef.current.showModal();
  }

  const shown = (events ?? []).filter((e) => !filter || e.type === filter);
  const months = groupByMonth(order === "oldest" ? [...shown].reverse() : shown);
  const [selectedType] = selected ? TYPES[selected.type] : [];

  return (
    <RecordSection id="file" title="Medical file" onOpen={load}>
      {error && <div className="error-alert" role="alert">{error}</div>}

      <div className="file-tools">
        <div className="sym-filter" role="group" aria-label="Show in the medical file">
          {FILTERS.map(([value, label]) => (
            <button key={label} type="button" className="btn-line btn-small" aria-pressed={filter === value}
              onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>
        <select className="layer-3-input file-order" aria-label="Order" value={order}
          onChange={(e) => setOrder(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {events && shown.length === 0 && (
        <EmptyState
          icon={IconTimeline}
          title={filter ? `No ${FILTERS.find(([value]) => value === filter)[1].toLowerCase()} yet` : "Your timeline starts here"}
          body={
            filter
              ? `No ${FILTERS.find(([value]) => value === filter)[1].toLowerCase()} in ${pet.name}’s file.`
              : `Nothing in ${pet.name}’s medical file yet. Add a vaccination, medicine or symptom in the tabs above.`
          }
        />
      )}

      {months.length > 0 && (
        <div className="ppp-timeline">
          {months.map((month) => (
            <section key={month.month} className="ppp-tl-month" aria-label={month.label}>
              <div className="ppp-tl-month-head">
                <h4 className="ppp-tl-month-pill">{month.label}</h4>
                <span className="ppp-tl-month-count">
                  {month.events.length} {month.events.length === 1 ? "entry" : "entries"}
                </span>
              </div>
              <ul className="ppp-tl-list">
                {month.events.map((item) => {
                  const [typeLabel, tone] = TYPES[item.type];
                  return (
                    <li key={item.id} className="ppp-tl-item">
                      <TimelineNode type={item.type} tone={tone} />
                      <button type="button" className="ppp-tl-card" aria-haspopup="dialog" onClick={() => showEvent(item)}>
                        <span className="ppp-tl-card-top">
                          <span className="sym-tags">
                            <span className={`sym-badge ${tone}`}>{typeLabel}</span>
                            <span className="sym-status">{WHAT[item.event]}</span>
                          </span>
                          <time className="file-date" dateTime={item.date}>
                            {showDate(item.date)}
                            {item.time && ` · ${item.time}`}
                          </time>
                        </span>
                        <span className="ppp-tl-card-body">
                          <span className="ppp-tl-card-text">
                            <strong>{item.title}</strong>
                            {item.detail && <small className="ppp-tl-detail">{item.detail}</small>}
                          </span>
                          <span className="ppp-tl-arrow" aria-hidden="true">
                            <IconArrowRight />
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <dialog ref={dialogRef} className="pet-dialog file-dialog" aria-labelledby="file-dialog-title"
        onClose={() => setSelected(null)}>
        {selected && (
          <>
            <h3 id="file-dialog-title">{selectedType} details</h3>
            <p className="file-dialog-kind">
              <span className={`sym-badge ${TYPES[selected.type][1]}`}>{selectedType}</span>
              <span className="sym-status">{WHAT[selected.event]}</span>
            </p>
            <p className="file-dialog-name">{selected.title}</p>
            <FileEventDetails key={selected.id} petId={pet.id} item={selected} onGone={load} />
            <div className="form-actions">
              <a className="btn-line file-edit-link" href={`#${selected.section}-section`}
                onClick={() => dialogRef.current.close()}>
                {sectionLinkLabel(pet, SECTION_NAME[selected.section])}
              </a>
              <button type="button" className="btn-line" onClick={() => dialogRef.current.close()}>
                Close
              </button>
            </div>
          </>
        )}
      </dialog>
    </RecordSection>
  );
}

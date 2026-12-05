import React from "react";
import {
  IconActivity,
  IconBell,
  IconCapsule,
  IconChart,
  IconChat,
  IconDocument,
  IconShare,
  IconShield,
  IconStethoscope,
  IconTimeline,
} from "./Icons";

/**
 * Pure presentation metadata for every PetProfile section:
 * gives each folder tab a crisp icon, plain-English description, and tone so users
 * immediately understand what belongs in each section.
 */
export const PET_SECTIONS = [
  {
    id: "file",
    label: "Medical file",
    short: "Timeline",
    description: "Every visit, vaccine, lab, weight, and note in one chronological chart.",
    tone: "teal",
    Icon: IconTimeline,
  },
  {
    id: "visits",
    label: "Vet visits",
    short: "Visits",
    description: "Clinic appointments, exam summaries, diagnoses, and vet prescriptions.",
    tone: "teal",
    Icon: IconStethoscope,
  },
  {
    id: "documents",
    label: "Documents",
    short: "Docs",
    description: "Lab results, X-rays, clinic reports, and certificates, kept as PDFs or photos.",
    tone: "brass",
    Icon: IconDocument,
  },
  {
    id: "consults",
    label: "Consultations",
    short: "Consults",
    description: "Private questions between the owner and a vet, with the pet's documents attached.",
    tone: "teal",
    Icon: IconChat,
    vetOrOwner: true,
  },
  {
    id: "weight",
    label: "Weight",
    short: "Weight",
    description: "Track weigh-ins over time and monitor healthy growth trends.",
    tone: "brass",
    Icon: IconChart,
  },
  {
    id: "care",
    label: "Vaccines & care",
    short: "Vaccines",
    description: "Vaccination boosters, flea & tick protection, and preventive treatments.",
    tone: "terra",
    Icon: IconShield,
  },
  {
    id: "meds",
    label: "Medications",
    short: "Meds",
    description: "Active prescriptions, daily dose times, and marking doses given.",
    tone: "terra",
    Icon: IconCapsule,
  },
  {
    id: "symptoms",
    label: "Symptoms",
    short: "Symptoms",
    description: "Log signs, severity, onset dates, and attach clinic photos or videos.",
    tone: "due",
    Icon: IconActivity,
  },
  {
    id: "reminders",
    label: "Reminders",
    short: "Reminders",
    description: "Schedule upcoming care alerts, recurring reminders, and mark tasks done.",
    tone: "brass",
    Icon: IconBell,
  },
  {
    id: "sharing",
    label: "Sharing",
    short: "Sharing",
    description: "Choose which veterinarians, family members, or sitters can view or edit.",
    tone: "teal",
    Icon: IconShare,
    ownerOnly: true,
  },
];

export function sectionMeta(id) {
  return PET_SECTIONS.find((s) => s.id === id) || PET_SECTIONS[0];
}

/** Accessible keyboard-navigable folder tab dock for PetProfile. */
export default function PetProfileNav({ activeId, onSelect, showSharing, showConsults }) {
  const items = PET_SECTIONS.filter((s) => (!s.ownerOnly || showSharing) && (!s.vetOrOwner || showConsults));

  function handleKeyDown(e, index) {
    let next = null;
    if (e.key === "ArrowRight") next = (index + 1) % items.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    if (next !== null) {
      e.preventDefault();
      onSelect(items[next].id);
      document.getElementById(`ppp-tab-${items[next].id}`)?.focus();
    }
  }

  return (
    <div className="ppp-dock-wrap">
      <div className="ppp-dock" role="tablist" aria-label="Pet passport sections">
        {items.map((sec, idx) => {
          const active = activeId === sec.id;
          const Icon = sec.Icon;
          return (
            <button
              key={sec.id}
              id={`ppp-tab-${sec.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`${sec.id}-section`}
              tabIndex={active ? 0 : -1}
              className={`ppp-tab ppp-tone-${sec.tone} ${active ? "is-active" : ""}`}
              onClick={() => onSelect(sec.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              <span className="ppp-tab-icon" aria-hidden="true">
                <Icon />
              </span>
              <span className="ppp-tab-label">{sec.short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

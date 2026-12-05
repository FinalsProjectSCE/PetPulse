import React from "react";
import { greeting } from "../lib/dashboard";
import { petAge } from "../lib/petAge";
import { levelLabel } from "../lib/sharing";
import { PetAvatar, SPECIES } from "../components/PetList";
import { IconArrowRight, IconClinic, IconShield, IconStethoscope } from "./Icons";

const ACCESS_TONE = {
  EDIT: "is-edit",
  RECORD: "is-record",
  VIEW: "is-view",
};

/** Clinic welcome hero & 3-tile practice summary strip at the top of the Vet Dashboard. */
export function VetClinicHeader({ user, patientCount }) {
  const doctorName = user.last_name || user.first_name || user.username;
  return (
    <section className="ppv-clinic-hero" aria-label="Clinic overview">
      <div className="ppv-hero-head">
        <div>
          <span className="ppv-eyebrow">VETERINARY CLINIC PORTAL</span>
          <h1 className="ppv-hero-title">
            {greeting(new Date().getHours())}, Dr. {doctorName}.
          </h1>
          <p className="ppv-hero-sub">
            Open any shared patient below to review their At a Glance summary, prescriptions, and clinical history.
          </p>
        </div>
        <span className="ppv-vet-seal-lg">
          <IconClinic />
          Veterinarian
        </span>
      </div>

      <div className="ppv-kpi-strip">
        <div className="ppv-kpi-tile is-primary">
          <span className="ppv-kpi-icon" aria-hidden="true">
            <IconStethoscope />
          </span>
          <div className="ppv-kpi-body">
            <span className="ppv-kpi-label">Shared patients</span>
            <strong className="ppv-kpi-value">{patientCount === null ? "—" : patientCount}</strong>
            <span className="ppv-kpi-sub">
              {patientCount === 0
                ? "Waiting for pet owners to share"
                : patientCount === 1
                  ? "1 active patient chart"
                  : `${patientCount ?? 0} active patient charts`}
            </span>
          </div>
        </div>

        <div className="ppv-kpi-tile">
          <span className="ppv-kpi-icon" aria-hidden="true">
            <IconClinic />
          </span>
          <div className="ppv-kpi-body">
            <span className="ppv-kpi-label">Clinic</span>
            <strong className="ppv-kpi-value is-text">{user.clinic_name || "Not specified"}</strong>
            <span className="ppv-kpi-sub">{user.email}</span>
          </div>
        </div>

        <div className="ppv-kpi-tile">
          <span className="ppv-kpi-icon" aria-hidden="true">
            <IconShield />
          </span>
          <div className="ppv-kpi-body">
            <span className="ppv-kpi-label">License number</span>
            <strong className="ppv-kpi-value is-mono">{user.license_number || "Pending"}</strong>
            <span className="ppv-kpi-sub">Verified clinical credential</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** One shared patient card in the Vet Clinic roster grid. */
export function PatientRosterCard({ pet, onOpen }) {
  const speciesKey = (pet.species || "other").toLowerCase();
  const age = pet.birth_date ? petAge(pet.birth_date, pet.birth_date_is_estimate) : null;
  const tone = ACCESS_TONE[pet.my_access] ?? "is-view";

  return (
    <li>
      <button
        type="button"
        className={`ppv-patient-card ppv-species-${speciesKey}`}
        onClick={() => onOpen(pet)}
      >
        <div className="ppv-patient-top">
          <div className="ppv-patient-id">
            <PetAvatar pet={pet} />
            <div className="ppv-patient-info">
              <strong className="ppv-patient-name">{pet.name}</strong>
              <span className="ppv-patient-breed">{pet.breed || SPECIES[pet.species]}</span>
            </div>
          </div>
          <span className={`ppv-access-pill ${tone}`}>{levelLabel(pet.my_access)}</span>
        </div>

        <div className="ppv-patient-facts">
          <span className="ppv-fact-chip">{SPECIES[pet.species]}</span>
          {age && <span className="ppv-fact-chip">{age}</span>}
          {pet.weight_kg != null && <span className="ppv-fact-chip">{Number(pet.weight_kg)}&nbsp;kg</span>}
        </div>

        <div className="ppv-patient-foot">
          <span className="ppv-owner-line">Owner: {pet.owner_name}</span>
          <span className="ppv-open-cue">
            Open chart
            <span className="ppv-arrow" aria-hidden="true">
              <IconArrowRight />
            </span>
          </span>
        </div>
      </button>
    </li>
  );
}

/** Calm empty / no-matches state for the Vet Clinic patient roster. */
export function PatientsEmptyState({ hasQuery, onClear }) {
  return (
    <div className="ppv-empty">
      <span className="ppv-empty-icon" aria-hidden="true">
        <IconStethoscope />
      </span>
      <h3>{hasQuery ? "No matching patients" : "No shared patients yet"}</h3>
      <p>
        {hasQuery
          ? "Try clearing your search or switching back to all species."
          : "When pet owners share their pet’s passport with you, their charts will appear right here."}
      </p>
      {hasQuery && (
        <button type="button" className="ppv-reset-btn" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}

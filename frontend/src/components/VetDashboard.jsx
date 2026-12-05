import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import AccountDetailsCard from "./AccountDetailsCard";
import AtAGlance from "./AtAGlance";
import ChangePasswordCard from "./ChangePasswordCard";
import { PetAvatar } from "./PetList";
import PetProfile from "./PetProfile";
import SharedPatients from "./SharedPatients";
import { PulseMark } from "./ThreeLayerShell";
import UserProfileMenu from "./UserProfileMenu";
import VetConsultations from "./VetConsultations";
import useConsultationInbox from "../hooks/useConsultationInbox";
import { AccountSettingsHeader } from "../ui/AccountCards";
import { IconChat, IconClinic, IconSettings } from "../ui/Icons";
import { VetClinicHeader } from "../ui/VetClinicCards";
import "../styles/vet-dashboard.css";

export default function VetDashboard({ user, onLogout, onUserChanged }) {
  const [activeTab, setActiveTab] = useState("home"); // "home" | "consults" | "settings"
  const [patients, setPatients] = useState(null); // null while loading
  const [loadError, setLoadError] = useState("");
  const [patient, setPatient] = useState(null); // PET-10: the shared pet being viewed, or null for the list
  const [notice, setNotice] = useState("");
  const [patientSection, setPatientSection] = useState("file"); // the tab a patient's chart opens on
  const inbox = useConsultationInbox(); // PET-14: one poll for the inbox and the sidebar count

  useEffect(() => {
    apiFetch("/pets/")
      .then((data) => {
        setPatients(data);
        setLoadError("");
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  function openHome() {
    setActiveTab("home");
    setPatient(null);
    setNotice("");
  }

  function openPatient(pet, section = "file") {
    setActiveTab("home");
    setNotice("");
    setPatientSection(section);
    setPatient(pet);
  }

  /** PET-14: from a consultation to the patient's chart, on its Consultations tab. */
  function openPatientConsults(petId) {
    const pet = patients?.find((p) => p.id === petId);
    if (pet) openPatient(pet, "consults");
  }

  /** Sync updates made inside a patient's chart (e.g. a new weight) back to the sidebar & roster. */
  function handlePatientChanged(updated) {
    setPatient(updated);
    setPatients((prev) => prev && prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  /** The owner removed access while the page was open: back to the list, saying why. */
  function accessLost() {
    const lost = patient;
    setNotice(`${lost.name}’s owner no longer shares this file with you.`);
    setPatient(null);
    setPatients((prev) => prev && prev.filter((p) => p.id !== lost.id));
  }

  return (
    <div className="ppv">
      {/* Left Obsidian Forest Clinical Navigation Rail */}
      <aside className="ppv-sidebar" aria-label="Clinic navigation">
        <div className="ppv-sidebar-brand">
          <span className="ppv-brand">
            <span className="ppv-brand-badge" aria-hidden="true">
              <PulseMark />
            </span>
            PetPulse
          </span>
          <span className="ppv-vet-seal">VET</span>
        </div>

        <nav className="ppv-nav" aria-label="Main sections">
          <span className="ppv-mono ppv-nav-label">CLINIC</span>
          <button
            type="button"
            className={`ppv-nav-item ${activeTab === "home" && !patient ? "is-active" : ""}`}
            onClick={openHome}
          >
            <IconClinic />
            <span>Patients</span>
            {patients && patients.length > 0 && (
              <span className="ppv-nav-count">{patients.length}</span>
            )}
          </button>
          <button
            type="button"
            className={`ppv-nav-item ${activeTab === "consults" ? "is-active" : ""}`}
            onClick={() => setActiveTab("consults")}
          >
            <IconChat />
            <span>Consultations</span>
            {inbox.waitingCount > 0 && (
              <span className="ppv-nav-count" aria-label={`${inbox.waitingCount} waiting for your reply`}>
                {inbox.waitingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`ppv-nav-item ${activeTab === "settings" ? "is-active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <IconSettings />
            <span>Account settings</span>
          </button>
        </nav>

        {/* Quick-Jump Shared Patients Roster */}
        {patients && patients.length > 0 && (
          <div className="ppv-quick-patients">
            <div className="ppv-quick-head">
              <span className="ppv-mono">SHARED CHARTS</span>
            </div>
            {patients.map((p) => {
              const isSelected = activeTab === "home" && patient?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`ppv-quick-pet ${isSelected ? "is-active" : ""}`}
                  onClick={() => openPatient(p)}
                >
                  <PetAvatar pet={p} size="sm" />
                  <span className="ppv-quick-pet-text">
                    <span className="ppv-quick-pet-name">{p.name}</span>
                    <span className="ppv-quick-pet-owner">{p.owner_name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="ppv-sidebar-foot">
          <span className="ppv-mono">LICENSED CLINICIAN</span>
          <strong>Dr. {user.last_name || user.username}</strong>
          <small>Lic. {user.license_number || "pending"}</small>
        </div>
      </aside>

      {/* Right Warm Linen Clinical Workspace */}
      <div className="ppv-workspace">
        <header className="ppv-topbar">
          <div className="ppv-topbar-left">
            <span className="ppv-mobile-brand">
              <span className="ppv-brand-badge" aria-hidden="true">
                <PulseMark />
              </span>
              PetPulse
            </span>
            <div className="ppv-crumb">
              {activeTab === "home" && patient ? (
                <>
                  <span>Clinic</span>
                  <span aria-hidden="true">/</span>
                  <strong>{patient.name}</strong>
                </>
              ) : activeTab === "settings" ? (
                <strong>Account settings</strong>
              ) : activeTab === "consults" ? (
                <strong>Clinic · Consultations</strong>
              ) : (
                <strong>Clinic · Shared patients</strong>
              )}
            </div>
          </div>

          <div className="ppv-topbar-right">
            <UserProfileMenu user={user} onLogout={onLogout} />
          </div>
        </header>

        <main key={`${activeTab}-${patient?.id ?? ""}`} className="ppv-content">
          {activeTab === "home" && patient && (
            <PetProfile
              pet={patient}
              backLabel="Back to patients"
              initialSection={patientSection}
              viewerIsVet
              onBack={() => setPatient(null)}
              onPetChanged={handlePatientChanged}
            >
              <AtAGlance pet={patient} onAccessLost={accessLost} />
            </PetProfile>
          )}

          {activeTab === "home" && !patient && (
            <>
              <VetClinicHeader user={user} patientCount={patients ? patients.length : null} />
              <div role="status">
                {notice && <div className="ppv-notice">{notice}</div>}
              </div>
              <SharedPatients pets={patients} error={loadError} onOpen={openPatient} />
            </>
          )}

          {activeTab === "consults" && <VetConsultations inbox={inbox} onOpenPatient={openPatientConsults} />}

          {activeTab === "settings" && (
            <div className="ppu-stack">
              <AccountSettingsHeader role={user.role} />
              <AccountDetailsCard user={user} onUserChanged={onUserChanged} />
              <ChangePasswordCard role={user.role} />
            </div>
          )}
        </main>
      </div>

      {/* Mobile Sticky Bottom Tab Bar */}
      <nav className="ppv-mobile-bar" aria-label="Mobile navigation">
        <button
          type="button"
          className={`ppv-mobile-tab ${activeTab === "home" ? "is-active" : ""}`}
          onClick={openHome}
        >
          <IconClinic />
          <span>Clinic</span>
        </button>
        <button
          type="button"
          className={`ppv-mobile-tab ${activeTab === "consults" ? "is-active" : ""}`}
          onClick={() => setActiveTab("consults")}
        >
          <IconChat />
          <span>Consults{inbox.waitingCount > 0 ? ` (${inbox.waitingCount})` : ""}</span>
        </button>
        <button
          type="button"
          className={`ppv-mobile-tab ${activeTab === "settings" ? "is-active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          <IconSettings />
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}

import React, { useState } from "react";
import AccountDetailsCard from "./AccountDetailsCard";
import AtAGlance from "./AtAGlance";
import ChangePasswordCard from "./ChangePasswordCard";
import PetProfile from "./PetProfile";
import SharedPatients from "./SharedPatients";
import ThreeLayerShell, { PulseMark } from "./ThreeLayerShell";
import UserProfileMenu from "./UserProfileMenu";
import { AccountSettingsHeader } from "../ui/AccountCards";

export default function VetDashboard({ user, onLogout, onUserChanged }) {
  const [activeTab, setActiveTab] = useState("home"); // "home" | "settings"
  const [patient, setPatient] = useState(null); // PET-10: the shared pet being viewed, or null for the list
  const [notice, setNotice] = useState("");

  function openHome() {
    setActiveTab("home");
    setPatient(null);
    setNotice("");
  }

  function openPatient(pet) {
    setNotice("");
    setPatient(pet);
  }

  /** The owner removed access while the page was open: back to the list, saying why. */
  function accessLost() {
    setNotice(`${patient.name}’s owner no longer shares this file with you.`);
    setPatient(null);
  }

  return (
    <ThreeLayerShell variant="dashboard">
      {/* LAYER 2: Responsive Frosted Glass Stage (Left Sidebar on Desktop, Top Header + Bottom Bar on Mobile) */}
      <div className="layer-2-glass-stage adaptive-dashboard-stage">
        {/* Desktop Sidebar / Mobile Sticky Top Header */}
        <aside className="layer-2-brand-panel adaptive-sidebar">
          <div className="sidebar-top-row">
            <div className="brand-mark"><PulseMark />PetPulse for vets</div>
            <span className="role-badge vet">Veterinarian</span>
          </div>

          <nav className="desktop-side-nav">
            <button
              type="button"
              className={`side-nav-item ${activeTab === "home" ? "active" : ""}`}
              onClick={openHome}
            >
              Clinic
            </button>
            <button
              type="button"
              className={`side-nav-item ${activeTab === "settings" ? "active" : ""}`}
              onClick={() => setActiveTab("settings")}
            >
              Account settings
            </button>
          </nav>

          <div className="sidebar-footer">
            Dr. {user.last_name || user.username}, license {user.license_number || "pending"}
          </div>
        </aside>

        {/* Main Content Area containing Top-Right Profile Dropdown + LAYER 3 Active Tab Card */}
        <section className="adaptive-main-content">
          <div className="workspace-topbar">
            <UserProfileMenu user={user} onLogout={onLogout} />
          </div>

          {activeTab === "home" && patient && (
            <PetProfile pet={patient} backLabel="Back to patients" onBack={() => setPatient(null)} onPetChanged={setPatient}>
              <AtAGlance pet={patient} onAccessLost={accessLost} />
            </PetProfile>
          )}

          {activeTab === "home" && !patient && (
            <>
              <div className="layer-3-card interactive">
                <span className="role-badge vet">
                  Veterinarian (וטרינר)
                </span>
                <h2 className="welcome-heading">
                  Hi, Dr. {user.last_name || user.username}.
                </h2>
                <p className="welcome-body">
                  Pets whose owners gave you access are listed under Shared patients. Open one to see
                  its file at a glance and its full history. Consultations arrive in a later release.
                </p>

                <div className="user-info-grid">
                  <div className="info-pill">
                    <span className="info-label">Veterinarian</span>
                    <strong>
                      Dr. {user.first_name} {user.last_name || user.username}
                    </strong>
                  </div>
                  <div className="info-pill">
                    <span className="info-label">License number</span>
                    <strong>{user.license_number || "—"}</strong>
                  </div>
                  <div className="info-pill">
                    <span className="info-label">Clinic</span>
                    <strong>{user.clinic_name || "Not specified"}</strong>
                  </div>
                  <div className="info-pill">
                    <span className="info-label">Email</span>
                    <strong>{user.email}</strong>
                  </div>
                </div>
              </div>
              <div role="status">{notice && <div className="success-alert-3d">{notice}</div>}</div>
              <SharedPatients onOpen={openPatient} />
            </>
          )}

          {activeTab === "settings" && (
            <div className="ppu-stack">
              <AccountSettingsHeader role={user.role} />
              <AccountDetailsCard user={user} onUserChanged={onUserChanged} />
              <ChangePasswordCard role={user.role} />
            </div>
          )}
        </section>

        {/* Mobile Sticky Bottom Tab Bar (Visible on <768px) */}
        <nav className="mobile-bottom-bar">
          <button
            type="button"
            className={`mobile-tab-item ${activeTab === "home" ? "active" : ""}`}
            onClick={openHome}
          >
            <span>Clinic</span>
          </button>
          <button
            type="button"
            className={`mobile-tab-item ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <span>Settings</span>
          </button>
        </nav>
      </div>
    </ThreeLayerShell>
  );
}

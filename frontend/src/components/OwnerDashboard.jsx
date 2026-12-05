import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { greeting, petStatus } from "../lib/dashboard";
import { splitPets } from "../lib/sharing";
import AccountDetailsCard from "./AccountDetailsCard";
import ChangePasswordCard from "./ChangePasswordCard";
import PetForm from "./PetForm";
import PetList, { PetAvatar } from "./PetList";
import PetProfile from "./PetProfile";
import ReminderBell from "./ReminderBell";
import RemindersOverview from "./RemindersOverview";
import TodaySummary from "./TodaySummary";
import { PulseMark } from "./ThreeLayerShell";
import UserProfileMenu from "./UserProfileMenu";
import useDueAlerts from "../hooks/useDueAlerts";
import useOpenReminders from "../hooks/useOpenReminders";
import { IconBell, IconPaw, IconPlus, IconSettings } from "../ui/Icons";
import { AccountSettingsHeader } from "../ui/AccountCards";
import "../styles/owner-dashboard.css";

export default function OwnerDashboard({ user, onLogout, onUserChanged }) {
  const [activeTab, setActiveTab] = useState("pets"); // "pets" | "reminders" | "settings"
  const [view, setView] = useState("list"); // "list" | "add" | "pet" | "edit"
  const [petId, setPetId] = useState(null);
  const [petSection, setPetSection] = useState("file");
  const [pets, setPets] = useState(null); // null while loading
  const [loadError, setLoadError] = useState("");
  const dueAlerts = useDueAlerts(); // PET-5 (AC3): bell count + browser notifications
  const openReminders = useOpenReminders(dueAlerts.alerts.length); // Today strip + pet cards
  const doseCount = dueAlerts.alerts.filter((a) => a.kind === "dose").length;

  useEffect(() => {
    apiFetch("/pets/")
      .then(setPets)
      .catch((err) => setLoadError(err.message));
  }, []);

  function openTab(tab) {
    setActiveTab(tab);
    setView("list");
  }

  const currentPet = pets?.find((p) => p.id === petId);
  const { mine: myPets, shared: sharedPets } = splitPets(pets); // PET-21: shared pets get their own group

  function openPet(id, section = "file") {
    setActiveTab("pets");
    setPetId(id);
    setPetSection(section);
    setView("pet");
  }

  function handleSaved(pet) {
    setPets((prev) => [...prev.filter((p) => p.id !== pet.id), pet].sort((a, b) => a.name.localeCompare(b.name)));
    openPet(pet.id);
  }

  /** A change made on the pet page (e.g. a new weight): update the pet without leaving the page. */
  function handlePetChanged(pet) {
    setPets((prev) => prev.map((p) => (p.id === pet.id ? pet : p)));
  }

  function handleDeleted(id) {
    setPets((prev) => prev.filter((p) => p.id !== id));
    setView("list");
  }

  const alertCount = dueAlerts.alerts.length;

  return (
    <div className="ppo">
      {/* Left Obsidian Forest Navigation Rail */}
      <aside className="ppo-sidebar" aria-label="Workspace navigation">
        <div className="ppo-sidebar-brand">
          <span className="ppo-brand">
            <span className="ppo-brand-badge" aria-hidden="true">
              <PulseMark />
            </span>
            PetPulse
          </span>
          <span className="ppo-owner-seal">OWNER</span>
        </div>

        <nav className="ppo-nav" aria-label="Main sections">
          <span className="ppo-mono ppo-nav-label">WORKSPACE</span>
          <button
            type="button"
            className={`ppo-nav-item ${activeTab === "pets" && view === "list" ? "is-active" : ""}`}
            onClick={() => openTab("pets")}
          >
            <IconPaw />
            <span>My pets</span>
          </button>
          <button
            type="button"
            className={`ppo-nav-item ${activeTab === "reminders" ? "is-active" : ""}`}
            onClick={() => openTab("reminders")}
          >
            <IconBell />
            <span>Reminders</span>
            {alertCount > 0 && (
              <span className="ppo-nav-badge" aria-label={`${alertCount} due`}>
                {alertCount > 9 ? "9+" : alertCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`ppo-nav-item ${activeTab === "settings" ? "is-active" : ""}`}
            onClick={() => openTab("settings")}
          >
            <IconSettings />
            <span>Account settings</span>
          </button>
        </nav>

        {/* Quick Passport Shortcuts */}
        {pets && (
          <div className="ppo-quick-pets">
            <div className="ppo-quick-head">
              <span className="ppo-mono">PASSPORTS</span>
              <button
                type="button"
                className="ppo-quick-add"
                aria-label="Add a pet"
                title="Add a pet"
                onClick={() => {
                  setActiveTab("pets");
                  setView("add");
                }}
              >
                <IconPlus />
              </button>
            </div>
            {pets.map((p) => {
              const st = petStatus(openReminders, p.id);
              const isSelected = activeTab === "pets" && (view === "pet" || view === "edit") && petId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`ppo-quick-pet ${isSelected ? "is-active" : ""}`}
                  onClick={() => openPet(p.id)}
                >
                  <PetAvatar pet={p} size="sm" />
                  <span className="ppo-quick-pet-name">{p.name}</span>
                  {st.overdue > 0 && <span className="ppo-quick-dot" aria-label={`${st.overdue} overdue`} />}
                </button>
              );
            })}
          </div>
        )}

        <div className="ppo-sidebar-foot">
          <span className="ppo-mono">SIGNED IN</span>
          <strong>@{user.username}</strong>
        </div>
      </aside>

      {/* Right Warm Linen Workspace */}
      <div className="ppo-workspace">
        <header className="ppo-topbar">
          <div className="ppo-topbar-left">
            <span className="ppo-mobile-brand">
              <span className="ppo-brand-badge" aria-hidden="true">
                <PulseMark />
              </span>
              PetPulse
            </span>
            <div className="ppo-crumb">
              {activeTab === "pets" && view === "pet" && currentPet ? (
                <>
                  <span>My pets</span>
                  <span aria-hidden="true">/</span>
                  <strong>{currentPet.name}</strong>
                </>
              ) : activeTab === "pets" && view === "add" ? (
                <>
                  <span>My pets</span>
                  <span aria-hidden="true">/</span>
                  <strong>Add a pet</strong>
                </>
              ) : activeTab === "pets" && view === "edit" && currentPet ? (
                <>
                  <span>My pets</span>
                  <span aria-hidden="true">/</span>
                  <strong>Edit {currentPet.name}</strong>
                </>
              ) : activeTab === "reminders" ? (
                <strong>Reminders</strong>
              ) : activeTab === "settings" ? (
                <strong>Account settings</strong>
              ) : (
                <strong>My pets</strong>
              )}
            </div>
          </div>

          <div className="ppo-topbar-right">
            <ReminderBell count={alertCount} onOpen={() => openTab("reminders")} />
            <UserProfileMenu user={user} onLogout={onLogout} />
          </div>
        </header>

        <main key={`${activeTab}-${view}-${petId ?? ""}`} className="ppo-content">
          {activeTab === "pets" && view === "pet" && currentPet && (
            <PetProfile
              pet={currentPet}
              initialSection={petSection}
              onBack={() => setView("list")}
              onEdit={() => setView("edit")}
              onDeleted={handleDeleted}
              onPetChanged={handlePetChanged}
            />
          )}

          {activeTab === "pets" && view === "edit" && currentPet && (
            <PetForm pet={currentPet} onSaved={handleSaved} onCancel={() => setView("pet")} />
          )}

          {activeTab === "pets" && view === "add" && (
            <PetForm pet={null} onSaved={handleSaved} onCancel={() => setView("list")} />
          )}

          {activeTab === "pets" && view === "list" && (
            <>
              <div className="ppo-hero-bar">
                <div>
                  <span className="ppo-mono ppo-hero-eyebrow">LIVING PET PASSPORTS</span>
                  <h1>
                    {greeting(new Date().getHours())}, {user.first_name || user.username}.
                  </h1>
                  <p className="ppo-hero-sub">Here’s what your pets need today.</p>
                </div>
                {myPets.length > 0 && (
                  <button type="button" className="ppo-btn-primary" onClick={() => setView("add")}>
                    <IconPlus />
                    Add a pet
                  </button>
                )}
              </div>

              {loadError && (
                <div className="error-alert" role="alert">
                  Couldn't load your pets: {loadError}
                </div>
              )}
              {pets === null && !loadError && <p className="ppo-hero-sub">Loading your pets…</p>}

              {pets?.length > 0 && (
                <TodaySummary
                  doseCount={doseCount}
                  reminders={openReminders}
                  onOpenReminders={() => openTab("reminders")}
                  onOpenPet={openPet}
                />
              )}

              {pets && (
                <section className="ppo-section-group" aria-label="My pets">
                  {sharedPets.length > 0 && (
                    <div className="ppo-group-head">
                      <h2 className="ppo-group-title">My pets ({myPets.length})</h2>
                    </div>
                  )}
                  <PetList pets={myPets} reminders={openReminders} onAdd={() => setView("add")} onOpen={openPet} />
                </section>
              )}

              {sharedPets.length > 0 && (
                <section aria-labelledby="shared-pets-title" className="ppo-section-group">
                  <div className="ppo-group-head">
                    <h2 id="shared-pets-title" className="ppo-group-title">
                      Shared with me ({sharedPets.length})
                    </h2>
                  </div>
                  <PetList pets={sharedPets} reminders={openReminders} onOpen={openPet} />
                </section>
              )}
            </>
          )}

          {activeTab === "reminders" && <RemindersOverview onOpenPet={openPet} notifications={dueAlerts} />}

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
      <nav className="ppo-mobile-bar" aria-label="Mobile navigation">
        <button
          type="button"
          className={`ppo-mobile-tab ${activeTab === "pets" ? "is-active" : ""}`}
          onClick={() => openTab("pets")}
        >
          <IconPaw />
          <span>My pets</span>
        </button>
        <button
          type="button"
          className={`ppo-mobile-tab ${activeTab === "reminders" ? "is-active" : ""}`}
          onClick={() => openTab("reminders")}
        >
          <IconBell />
          <span>Reminders</span>
          {alertCount > 0 && <span className="ppo-mobile-dot" aria-hidden="true" />}
        </button>
        <button
          type="button"
          className={`ppo-mobile-tab ${activeTab === "settings" ? "is-active" : ""}`}
          onClick={() => openTab("settings")}
        >
          <IconSettings />
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}

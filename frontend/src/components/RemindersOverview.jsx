import React, { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../lib/api";
import {
  DoseDueCard,
  NotificationControl,
  ReminderOverviewCard,
  RemindersEmptyState,
  RemindersSummaryStrip,
} from "../ui/RemindersOverviewCards";
import "../styles/reminders-overview.css";

const SCOPES = [
  ["all", "All"],
  ["doses", "Doses due"],
  ["overdue", "Overdue"],
  ["upcoming", "Upcoming"],
];

/** PET-5 (AC5): the Reminders tab — due medication doses, overdue items, and upcoming reminders across all pets. */
export default function RemindersOverview({ onOpenPet, notifications }) {
  const [reminders, setReminders] = useState(null); // null while loading
  const [doses, setDoses] = useState([]); // US-4 AC3: today's doses that are due and not given
  const [loadError, setLoadError] = useState("");
  const [petFilter, setPetFilter] = useState("all");
  const [scope, setScope] = useState("all"); // "all" | "doses" | "overdue" | "upcoming"

  useEffect(() => {
    Promise.all([apiFetch("/reminders/"), apiFetch("/medications/due-doses/")])
      .then(([open, due]) => {
        setReminders(open);
        setDoses(due);
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  // Build unique pet filter pills from the currently loaded doses + reminders.
  const petOptions = useMemo(() => {
    const map = new Map();
    for (const d of doses) map.set(d.pet, d.pet_name);
    for (const r of reminders ?? []) map.set(r.pet, r.pet_name);
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [doses, reminders]);

  const byPet = (item) => petFilter === "all" || item.pet === petFilter;
  const filteredDoses = useMemo(() => doses.filter(byPet), [doses, petFilter]);
  const filteredOverdue = useMemo(() => (reminders ?? []).filter((r) => r.is_due && byPet(r)), [reminders, petFilter]);
  const filteredUpcoming = useMemo(() => (reminders ?? []).filter((r) => !r.is_due && byPet(r)), [reminders, petFilter]);

  const showDoses = (scope === "all" || scope === "doses") && filteredDoses.length > 0;
  const showOverdue = (scope === "all" || scope === "overdue") && filteredOverdue.length > 0;
  const showUpcoming = (scope === "all" || scope === "upcoming") && filteredUpcoming.length > 0;
  const hasVisibleItems = showDoses || showOverdue || showUpcoming;
  const hasFilter = petFilter !== "all" || scope !== "all";

  return (
    <div className="ppr">
      <header className="ppr-header">
        <div>
          <span className="ppr-eyebrow">CARE SCHEDULE</span>
          <h1 className="ppr-title">Reminders</h1>
          <p className="ppr-subtitle">
            Everything due or coming up across your pets. Select any card to jump straight to that pet’s passport.
          </p>
        </div>
        <NotificationControl {...notifications} />
      </header>

      {loadError && (
        <div className="error-alert" role="alert">
          Couldn't load your reminders: {loadError}
        </div>
      )}

      {reminders === null && !loadError ? (
        <div className="ppr-loading" aria-label="Loading reminders">
          <div className="ppr-skeleton" />
          <div className="ppr-skeleton" />
          <div className="ppr-skeleton" />
        </div>
      ) : (
        <>
          <RemindersSummaryStrip
            doseCount={filteredDoses.length}
            overdueCount={filteredOverdue.length}
            upcomingCount={filteredUpcoming.length}
            nextUpcoming={filteredUpcoming[0] ?? null}
            activeScope={scope}
            onSelectScope={setScope}
          />

          {(doses.length > 0 || (reminders?.length ?? 0) > 0) && (
            <div className="ppr-filters">
              <div className="ppr-filter-group" role="group" aria-label="Filter by status">
                <span className="ppr-filter-label">View</span>
                {SCOPES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className="ppr-pill"
                    aria-pressed={scope === value}
                    onClick={() => setScope(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {petOptions.length > 1 && (
                <div className="ppr-filter-group" role="group" aria-label="Filter by pet">
                  <span className="ppr-filter-label">Pet</span>
                  <button
                    type="button"
                    className="ppr-pill"
                    aria-pressed={petFilter === "all"}
                    onClick={() => setPetFilter("all")}
                  >
                    All pets
                  </button>
                  {petOptions.map(([id, name]) => (
                    <button
                      key={id}
                      type="button"
                      className="ppr-pill"
                      aria-pressed={petFilter === id}
                      onClick={() => setPetFilter(id)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!hasVisibleItems && (
            <RemindersEmptyState
              hasFilter={hasFilter}
              onResetFilter={() => {
                setPetFilter("all");
                setScope("all");
              }}
            />
          )}

          {showDoses && (
            <section className="ppr-group is-doses" aria-labelledby="ppr-doses-heading">
              <div className="ppr-group-head">
                <h2 id="ppr-doses-heading" className="ppr-group-title">Doses due today</h2>
                <span className="ppr-group-count">{filteredDoses.length}</span>
              </div>
              <ul className="ppr-dose-grid">
                {filteredDoses.map((d) => (
                  <DoseDueCard key={`${d.medication}-${d.time}`} dose={d} onOpenPet={onOpenPet} />
                ))}
              </ul>
            </section>
          )}

          {showOverdue && (
            <section className="ppr-group is-overdue" aria-labelledby="ppr-overdue-heading">
              <div className="ppr-group-head">
                <h2 id="ppr-overdue-heading" className="ppr-group-title">Overdue</h2>
                <span className="ppr-group-count">{filteredOverdue.length}</span>
              </div>
              <ul className="ppr-card-grid">
                {filteredOverdue.map((r) => (
                  <ReminderOverviewCard key={r.id} reminder={r} onOpenPet={onOpenPet} />
                ))}
              </ul>
            </section>
          )}

          {showUpcoming && (
            <section className="ppr-group is-upcoming" aria-labelledby="ppr-upcoming-heading">
              <div className="ppr-group-head">
                <h2 id="ppr-upcoming-heading" className="ppr-group-title">Upcoming</h2>
                <span className="ppr-group-count">{filteredUpcoming.length}</span>
              </div>
              <ul className="ppr-card-grid">
                {filteredUpcoming.map((r) => (
                  <ReminderOverviewCard key={r.id} reminder={r} onOpenPet={onOpenPet} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

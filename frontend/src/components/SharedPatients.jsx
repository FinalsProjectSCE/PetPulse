import React, { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../lib/api";
import { SPECIES } from "./PetList";
import { IconSearch } from "../ui/Icons";
import { PatientRosterCard, PatientsEmptyState } from "../ui/VetClinicCards";

/**
 * PET-16: the vet portal's roster of pets whose owners gave this vet access.
 * PET-10: a card opens the patient (`onOpen(pet)`).
 * Accepts `pets` / `error` from VetDashboard, or fetches `/pets/` if used standalone.
 */
export default function SharedPatients({ pets: externalPets, error: externalError = "", onOpen }) {
  const [localPets, setLocalPets] = useState(null);
  const [localError, setLocalError] = useState("");
  const [query, setQuery] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState("all");

  const isControlled = externalPets !== undefined;
  const pets = isControlled ? externalPets : localPets;
  const error = isControlled ? externalError : localError;

  useEffect(() => {
    if (isControlled) return;
    apiFetch("/pets/")
      .then(setLocalPets)
      .catch((err) => setLocalError(err.message));
  }, [isControlled]);

  const speciesOptions = useMemo(() => {
    const keys = [...new Set((pets ?? []).map((p) => p.species))];
    return keys.sort((a, b) => (SPECIES[a] || a).localeCompare(SPECIES[b] || b));
  }, [pets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (pets ?? []).filter((pet) => {
      if (speciesFilter !== "all" && pet.species !== speciesFilter) return false;
      if (!q) return true;
      return (
        pet.name.toLowerCase().includes(q) ||
        (pet.breed || "").toLowerCase().includes(q) ||
        (pet.owner_name || "").toLowerCase().includes(q) ||
        (SPECIES[pet.species] || "").toLowerCase().includes(q)
      );
    });
  }, [pets, query, speciesFilter]);

  const hasQuery = query.trim().length > 0 || speciesFilter !== "all";

  return (
    <section className="ppv-roster" aria-labelledby="ppv-roster-heading">
      <div className="ppv-roster-head">
        <div className="ppv-roster-title-wrap">
          <h2 id="ppv-roster-heading" className="ppv-roster-title">Shared patients</h2>
          {pets && <span className="ppv-roster-count">{filtered.length}</span>}
        </div>
      </div>

      {error && <div className="error-alert" role="alert">{error}</div>}

      {!pets && !error && (
        <div className="ppv-skeleton-grid" role="status" aria-label="Loading patients">
          <div className="ppv-skeleton" />
          <div className="ppv-skeleton" />
        </div>
      )}

      {pets && pets.length > 0 && (
        <div className="ppv-roster-tools">
          <div className="ppv-search-wrap">
            <span className="ppv-search-icon" aria-hidden="true">
              <IconSearch />
            </span>
            <input
              type="search"
              className="ppv-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patients, breeds, or owners…"
              aria-label="Search shared patients"
            />
          </div>

          {speciesOptions.length > 1 && (
            <div className="ppv-filter-pills" role="group" aria-label="Filter by species">
              <button
                type="button"
                className="ppv-pill"
                aria-pressed={speciesFilter === "all"}
                onClick={() => setSpeciesFilter("all")}
              >
                All
              </button>
              {speciesOptions.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  className="ppv-pill"
                  aria-pressed={speciesFilter === sp}
                  onClick={() => setSpeciesFilter(sp)}
                >
                  {SPECIES[sp] || sp}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {pets && filtered.length === 0 && (
        <PatientsEmptyState
          hasQuery={hasQuery}
          onClear={() => {
            setQuery("");
            setSpeciesFilter("all");
          }}
        />
      )}

      {pets && filtered.length > 0 && (
        <ul className="ppv-patient-grid">
          {filtered.map((pet) => (
            <PatientRosterCard key={pet.id} pet={pet} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </section>
  );
}

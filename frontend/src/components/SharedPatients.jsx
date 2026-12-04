import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { levelLabel } from "../vetAccess";
import { PetAvatar, SPECIES } from "./PetList";

/**
 * PET-16: the vet portal's list of pets whose owners gave this vet access.
 * Opening a patient's file comes in PET-10.
 */
export default function SharedPatients() {
  const [pets, setPets] = useState(null); // null while loading
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/pets/")
      .then(setPets)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="layer-3-card">
      <h3 className="med-form-title">Shared patients</h3>
      {error && <div className="error-alert" role="alert">{error}</div>}
      {!pets && !error && <p className="med-empty" role="status">Loading patients…</p>}
      {pets && pets.length === 0 && (
        <p className="med-empty">No patients yet. Owners share a pet with you from its page.</p>
      )}
      {pets && pets.length > 0 && (
        <ul className="med-list">
          {pets.map((pet) => (
            <li key={pet.id} className="med-card shared-patient">
              <PetAvatar pet={pet} />
              <div className="med-card-main">
                <strong>{pet.name}</strong>
                <small>{pet.breed || SPECIES[pet.species]} · Owner: {pet.owner_name}</small>
              </div>
              <span className="sym-badge access-badge">{levelLabel(pet.my_access)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

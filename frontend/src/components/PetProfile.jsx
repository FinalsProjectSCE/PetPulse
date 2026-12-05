import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { petTag } from "../lib/fx3d";
import { petAge, showDate } from "../lib/petAge";
import { isOwner, levelLabel, sharedBy } from "../lib/sharing";
import CarePanel from "./CarePanel";
import ConsultationsPanel from "./ConsultationsPanel";
import DocumentsPanel from "./DocumentsPanel";
import MedicalFilePanel from "./MedicalFilePanel";
import VisitsPanel from "./VisitsPanel";
import MedicationsPanel from "./MedicationsPanel";
import RemindersPanel from "./RemindersPanel";
import SymptomsPanel from "./SymptomsPanel";
import SharingPanel from "./SharingPanel";
import WeightPanel from "./WeightPanel";
import { PetAvatar, SPECIES } from "./PetList";
import { PetSectionContext } from "./RecordSection";
import PetProfileNav from "../ui/PetProfileNav";
import { IconArrowLeft, IconEdit, IconTrash } from "../ui/Icons";
import "../styles/pet-profile.css";

// The landing page's three.js collar tag, loaded only when a pet page opens; without WebGL it renders nothing.
const CollarTag3D = lazy(() => import("./CollarTag3D").catch(() => ({ default: () => null })));

/** Structured passport fact chips for the hero header. */
function facts(pet) {
  return [
    pet.breed || SPECIES[pet.species],
    petAge(pet.birth_date, pet.birth_date_is_estimate),
    pet.weight_kg != null && `${Number(pet.weight_kg)}\u00a0kg`,
    `Born ${pet.birth_date_is_estimate ? "about " : ""}${showDate(pet.birth_date)}`,
  ].filter(Boolean);
}

/**
 * `backLabel` names where Back goes; `children` (e.g. the vet's At a glance, PET-10) sit between the hero and the folder.
 * `viewerIsVet` (the vet portal) shows the Consultations tab, which only the owner and vets see (PET-14).
 */
export default function PetProfile({ pet, initialSection = "file", onBack, onEdit, onDeleted, onPetChanged, backLabel = "Back to my pets", viewerIsVet = false, children }) {
  // Rebuilt only when what's engraved changes; a new object every render would make the tag spin.
  const tag = useMemo(() => petTag(pet), [pet.id, pet.name, pet.species]);
  const [activeSection, setActiveSection] = useState(initialSection);
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  // Sync active tab when switching pets or jumping directly to a section (e.g. from Reminders).
  useEffect(() => {
    setActiveSection(initialSection);
  }, [pet.id, initialSection]);

  function askToDelete() {
    dialogRef.current.showModal();
    cancelRef.current.focus(); // safe default: Enter must not delete
  }

  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      await apiFetch(`/pets/${pet.id}/`, { method: "DELETE" });
      dialogRef.current.close();
      onDeleted(pet.id);
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  const sectionCtx = useMemo(
    () => ({ activeId: activeSection, selectSection: setActiveSection }),
    [activeSection]
  );

  const owner = isOwner(pet);
  const showConsults = owner || viewerIsVet;

  return (
    <div className="ppp">
      <button type="button" className="ppp-back-btn" onClick={onBack}>
        <IconArrowLeft />
        {backLabel}
      </button>

      <header className={`ppp-hero ppp-species-${pet.species.toLowerCase()}`}>
        <div className="ppp-hero-main">
          <PetAvatar pet={pet} size="lg" />
          <div className="ppp-hero-info">
            <span className="ppp-hero-kicker">
              <span className="ppp-hero-kicker-dot" aria-hidden="true" />
              {tag.tagLine} · {SPECIES[pet.species]} PASSPORT
            </span>
            <h2 className="ppp-hero-name">{pet.name}</h2>

            <ul className="ppp-fact-pills" aria-label="Pet summary">
              {facts(pet).map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>

            {owner ? (
              <div className="ppp-hero-actions">
                <button type="button" className="ppp-hero-btn" onClick={onEdit}>
                  <IconEdit />
                  Edit profile
                </button>
                <button type="button" className="ppp-hero-btn is-danger" onClick={askToDelete}>
                  <IconTrash />
                  Delete
                </button>
              </div>
            ) : (
              <span className="ppp-shared-badge">
                {sharedBy(pet)} · {levelLabel(pet.my_access)}
              </span>
            )}
          </div>
        </div>

        <div className="ppp-hero-tag">
          <Suspense fallback={<div className="pp-tag-canvas" />}>
            <CollarTag3D pet={tag} />
          </Suspense>
          <p className="ppp-hero-hint">Drag to spin {pet.name}’s tag</p>
        </div>
      </header>

      {children}

      <PetProfileNav activeId={activeSection} onSelect={setActiveSection} showSharing={owner} showConsults={showConsults} />

      <PetSectionContext.Provider value={sectionCtx}>
        <div className="ppp-sheets">
          <MedicalFilePanel pet={pet} />
          <VisitsPanel pet={pet} />
          <DocumentsPanel pet={pet} />
          {showConsults && <ConsultationsPanel pet={pet} />}
          <WeightPanel pet={pet} onWeightChanged={(weight_kg) => onPetChanged({ ...pet, weight_kg })} />
          <CarePanel pet={pet} />
          <MedicationsPanel pet={pet} />
          <SymptomsPanel pet={pet} />
          <RemindersPanel pet={pet} />
          {owner && <SharingPanel pet={pet} />}
        </div>
      </PetSectionContext.Provider>

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="delete-title" onClose={() => setError("")}>
        <h3 id="delete-title">Delete {pet.name}?</h3>
        <p>This removes {pet.name}’s profile for good. You can’t undo it.</p>
        {error && <div className="error-alert" role="alert">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? "Deleting…" : `Delete ${pet.name}`}
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </div>
  );
}

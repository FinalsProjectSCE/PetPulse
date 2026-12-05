import React, { useContext, useState } from "react";
import { apiFetch } from "../lib/api";
import { isOwner } from "../lib/sharing";
import usePolling from "../hooks/usePolling";
import ConsultationForm from "./ConsultationForm";
import ConsultationThread from "./ConsultationThread";
import RecordSection, { PetSectionContext } from "./RecordSection";
import { ThreadCard } from "../ui/ConsultationCards";
import { EmptyState } from "../ui/PetRecordCards";
import { IconChat } from "../ui/Icons";

/**
 * PET-14 (US-14): the Consultations tab of a pet — private threads between the owner and a vet.
 * The owner sees all of the pet's threads and starts new ones; a vet sees only theirs.
 * Shown only to the owner and to vets (PetProfile decides).
 */
export default function ConsultationsPanel({ pet }) {
  const owner = isOwner(pet);
  const ctx = useContext(PetSectionContext);
  const active = !ctx || ctx.activeId === "consults";
  const [threads, setThreads] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [view, setView] = useState({ mode: "list" }); // list | new | thread (+ id)

  function load() {
    return apiFetch(`/pets/${pet.id}/consultations/`)
      .then((data) => {
        setThreads(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  usePolling(load, [pet.id], { enabled: active && view.mode === "list" });

  const newButton = (label, className) =>
    owner && (
      <button type="button" className={className} onClick={() => setView({ mode: "new" })}>
        {label}
      </button>
    );

  return (
    <RecordSection id="consults" title="Consultations" action={view.mode === "list" && newButton("New consultation", "btn-line btn-small")}>
      {error && <div className="error-alert" role="alert">{error}</div>}

      {view.mode === "new" && (
        <ConsultationForm
          pet={pet}
          onCancel={() => setView({ mode: "list" })}
          onSaved={(thread) => setView({ mode: "thread", id: thread.id })}
          onGoToSharing={() => ctx?.selectSection("sharing")}
        />
      )}

      {view.mode === "thread" && (
        <ConsultationThread
          petId={pet.id}
          threadId={view.id}
          viewerIsOwner={owner}
          onBack={() => setView({ mode: "list" })}
        />
      )}

      {view.mode === "list" &&
        (threads && threads.length === 0 ? (
          <EmptyState
            icon={IconChat}
            title="No consultations yet"
            body={
              owner
                ? `Ask one of ${pet.name}’s vets a question. Only you and that vet can read the conversation.`
                : `${pet.name}’s owner hasn’t asked you anything yet.`
            }
            action={newButton("Ask a vet", "btn-3d btn-inline")}
          />
        ) : (
          <ul className="ppp-consult-list">
            {(threads ?? []).map((thread) => (
              <ThreadCard
                key={thread.id}
                thread={thread}
                otherParty={owner ? thread.vet_name : thread.owner_name}
                onOpen={() => setView({ mode: "thread", id: thread.id })}
              />
            ))}
          </ul>
        ))}
    </RecordSection>
  );
}

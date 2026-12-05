import React, { useState } from "react";
import ConsultationThread from "./ConsultationThread";
import { ThreadCard } from "../ui/ConsultationCards";
import { EmptyState } from "../ui/PetRecordCards";
import { IconChat } from "../ui/Icons";

const FILTERS = [
  { value: "waiting", label: "Waiting for me" },
  { value: "all", label: "All" },
];

/**
 * PET-14 (AC4): the vet's Consultations inbox across patients — questions waiting for a reply first.
 * A thread opens right here; "Open patient" goes to the pet's chart.
 * `inbox` comes from useConsultationInbox (the dashboard polls once for the list and the sidebar count).
 */
export default function VetConsultations({ inbox, onOpenPatient }) {
  const [filter, setFilter] = useState("waiting");
  const [open, setOpen] = useState(null); // the thread being read, or null

  if (open) {
    return (
      <div className="ppv-consult">
        <div className="ppv-consult-thread-bar">
          <button type="button" className="btn-line btn-small" onClick={() => onOpenPatient(open.pet_id)}>
            Open {open.pet_name}’s chart
          </button>
        </div>
        <ConsultationThread
          petId={open.pet_id}
          threadId={open.id}
          viewerIsOwner={false}
          onBack={() => setOpen(null)}
          onChanged={inbox.reload}
        />
      </div>
    );
  }

  const threads = inbox.threads ?? [];
  const shown = filter === "waiting" ? threads.filter((t) => t.waiting_on_me) : threads;

  return (
    <section className="ppv-consult" aria-labelledby="ppv-consult-title">
      <header className="ppv-consult-head">
        <span className="ppv-mono">CLINIC INBOX</span>
        <h2 id="ppv-consult-title" className="ppv-consult-title">Consultations</h2>
        <p className="ppv-consult-sub">Private questions from owners about the patients they share with you.</p>
      </header>

      {inbox.error && <div className="error-alert" role="alert">{inbox.error}</div>}

      <div className="sym-filter" role="group" aria-label="Show consultations">
        {FILTERS.map(({ value, label }) => (
          <button key={value} type="button" className="btn-line btn-small" aria-pressed={filter === value}
            onClick={() => setFilter(value)}>
            {label}
            {value === "waiting" && ` (${inbox.waitingCount})`}
          </button>
        ))}
      </div>

      {inbox.threads && shown.length === 0 ? (
        <EmptyState
          icon={IconChat}
          title={filter === "waiting" ? "No one is waiting for you" : "No consultations yet"}
          body={
            filter === "waiting"
              ? "Every question has an answer. New ones from owners appear here first."
              : "When an owner asks you about a shared patient, the conversation appears here."
          }
        />
      ) : (
        <ul className="ppp-consult-list">
          {shown.map((thread) => (
            <ThreadCard key={thread.id} thread={thread} otherParty={thread.owner_name} withPet onOpen={() => setOpen(thread)} />
          ))}
        </ul>
      )}
    </section>
  );
}

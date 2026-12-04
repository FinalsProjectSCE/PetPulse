// PET-19 (AC5): sections tell the medical file that a pet's records changed, without knowing about each other.

const bus = new EventTarget();

/** Call after a record of this pet is saved, deleted or changes status. */
export function notifyRecordsChanged(petId) {
  bus.dispatchEvent(new CustomEvent("records-changed", { detail: petId }));
}

/** Runs `callback` whenever this pet's records change; returns the function that stops listening. */
export function onRecordsChanged(petId, callback) {
  const listener = (event) => {
    if (event.detail === petId) callback();
  };
  bus.addEventListener("records-changed", listener);
  return () => bus.removeEventListener("records-changed", listener);
}

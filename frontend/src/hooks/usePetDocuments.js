import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

/** PET-14: the pet's documents (PET-7), to attach to a consultation message. Loads once per pet. */
export default function usePetDocuments(petId) {
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/pets/${petId}/documents/`)
      .then((docs) => !cancelled && setDocuments(docs))
      .catch(() => !cancelled && setDocuments([]));
    return () => {
      cancelled = true;
    };
  }, [petId]);

  return documents;
}

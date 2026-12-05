import { useState } from "react";
import { apiFetch } from "../lib/api";
import { sortInbox } from "../lib/consultations";
import usePolling from "./usePolling";

/**
 * PET-14: every consultation the signed-in user is in (the vet's inbox), waiting-on-me first,
 * refreshed every 30 s. `waitingCount` feeds the sidebar badge.
 */
export default function useConsultationInbox() {
  const [threads, setThreads] = useState(null); // null while loading
  const [error, setError] = useState("");

  function reload() {
    return apiFetch("/consultations/")
      .then((data) => {
        setThreads(sortInbox(data));
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  usePolling(reload);

  const waitingCount = threads ? threads.filter((t) => t.waiting_on_me).length : 0;
  return { threads, error, waitingCount, reload };
}

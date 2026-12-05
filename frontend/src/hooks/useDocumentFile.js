import { useEffect, useState } from "react";
import { apiBlob } from "../lib/api";
import { documentFileUrl, downloadName } from "../lib/documents";

const REVOKE_AFTER_MS = 60_000; // long enough for the new tab or the save to read the blob

/**
 * PET-7: opens or saves a document's file with the sign-in token.
 * Used by the Documents section and the medical file's event details.
 */
export default function useDocumentFile(petId) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function run(doc, work) {
    setBusyId(doc.id);
    setError("");
    try {
      await work();
    } catch {
      setError(`Couldn’t open “${doc.name}”. Try again.`);
    } finally {
      setBusyId(null);
    }
  }

  /** Opens the file in a new tab. The tab opens on the click itself, so pop-up blockers allow it. */
  function view(doc) {
    const tab = window.open("", "_blank");
    return run(doc, async () => {
      try {
        const url = URL.createObjectURL(await apiBlob(documentFileUrl(petId, doc.id)));
        if (tab) tab.location.href = url;
        else window.location.assign(url);
        setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
      } catch (err) {
        tab?.close();
        throw err;
      }
    });
  }

  /** Saves the file under the document's name. */
  function download(doc) {
    return run(doc, async () => {
      const url = URL.createObjectURL(await apiBlob(documentFileUrl(petId, doc.id, true)));
      const link = document.createElement("a");
      link.href = url;
      link.download = downloadName(doc);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
    });
  }

  return { view, download, busyId, error };
}

/** A local blob URL for a protected file (photo thumbnails), freed when the component goes away. */
export function useFileUrl(endpoint) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!endpoint) return undefined;
    let objectUrl = null;
    let cancelled = false;
    apiBlob(endpoint)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [endpoint]);

  return { src, failed };
}

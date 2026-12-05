import { useEffect, useRef } from "react";
import { POLL_MS } from "../lib/consultations";

/**
 * PET-14: runs `load` now and then every `ms` while `enabled` and the browser tab is visible
 * (no live connection needed). `deps` restart it, e.g. when another thread is opened.
 */
export default function usePolling(load, deps = [], { enabled = true, ms = POLL_MS } = {}) {
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (!enabled) return undefined;
    loadRef.current();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") loadRef.current();
    }, ms);
    const onVisible = () => document.visibilityState === "visible" && loadRef.current();
    document.addEventListener("visibilitychange", onVisible); // catch up as soon as the tab is back
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [...deps, enabled, ms]);
}

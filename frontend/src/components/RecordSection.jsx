import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { sectionMeta } from "../ui/PetProfileNav";

export const PetSectionContext = createContext(null);

/**
 * A section of the pet page.
 * Inside PetProfile's tabbed passport folder (`PetSectionContext`), displays as an animated
 * sheet when selected—showing its icon, title, plain-English description, and action button.
 * Standalone fallback preserves expandable accordion behavior.
 * Links to `#<id>-section` (from MedicalFilePanel or AtAGlance) open the section and scroll to it.
 */
export default function RecordSection({ id, title, action, onOpen, children }) {
  const ctx = useContext(PetSectionContext);
  const [localOpen, setLocalOpen] = useState(false);
  const sectionRef = useRef(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const isTabbed = Boolean(ctx);
  const open = isTabbed ? ctx.activeId === id : localOpen;

  // Fire `onOpen` whenever this section becomes active (including initial load for the default tab).
  useEffect(() => {
    if (open) onOpenRef.current?.();
  }, [open]);

  // Hash navigation from MedicalFilePanel details modal or Vet AtAGlance links (`#<id>-section`).
  useEffect(() => {
    function openFromLink() {
      if (window.location.hash !== `#${id}-section`) return;
      if (ctx) {
        ctx.selectSection(id);
      } else {
        setLocalOpen(true);
      }
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
    window.addEventListener("hashchange", openFromLink);
    return () => window.removeEventListener("hashchange", openFromLink);
  }, [id, ctx]);

  if (isTabbed) {
    const meta = sectionMeta(id);
    const Icon = meta.Icon;
    return (
      <section
        ref={sectionRef}
        id={`${id}-section`}
        role="tabpanel"
        aria-labelledby={`ppp-tab-${id}`}
        className={`ppp-sheet ${open ? "is-active" : ""}`}
        hidden={!open}
      >
        <div className="ppp-sheet-head">
          <div className="ppp-sheet-title-wrap">
            <span className={`ppp-sheet-icon tone-${meta.tone}`} aria-hidden="true">
              <Icon />
            </span>
            <div>
              <h3 id={`${id}-title`} className="ppp-sheet-title">
                {title}
              </h3>
              <p className="ppp-sheet-desc">{meta.description}</p>
            </div>
          </div>
          {open && action && <div className="ppp-sheet-action">{action}</div>}
        </div>
        <div id={`${id}-body`}>{children}</div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} id={`${id}-section`} className="med-section" aria-labelledby={`${id}-title`}>
      <div className="med-head">
        <h3 id={`${id}-title`} className="pet-records-title">
          <button
            type="button"
            className="section-toggle"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            onClick={() => setLocalOpen((v) => !v)}
          >
            <span className="section-chevron" aria-hidden="true" />
            {title}
          </button>
        </h3>
        {open && action}
      </div>
      <div id={`${id}-body`} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

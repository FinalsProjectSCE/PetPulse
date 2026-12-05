import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { PulseMark } from "./ThreeLayerShell";
import useLandingScroll from "../ui/useLandingScroll";
import {
  IconArrowRight,
  IconCheck,
  IconChevronDown,
  IconFlip,
  IconScan,
  Sparkline,
} from "../ui/Icons";
import "../styles/landing.css";

// three.js is ~500 kB; only the landing page pays for it.
// If the chunk fails to download, render nothing instead of crashing the whole page.
const CollarTag3D = lazy(() => import("./CollarTag3D").catch(() => ({ default: () => null })));

const PETS = {
  milo: {
    name: "Milo",
    species: "Dog",
    breed: "Golden retriever",
    age: "2 yrs",
    tagShape: "bone",
    enamel: 0xc85a32,
    tagLine: "ID PP-4821",
    microchip: "985-112-004-821",
    allergies: "None reported",
    clinic: "Dr. Alon Cohen · Green Valley Vet",
    weight: 28.4,
    weightNote: "+0.2 kg this month",
    weights: [26.8, 27.2, 27.9, 28.2, 28.4],
    vaccine: "Rabies booster",
    vaccineDue: "Due in 14 days",
    urgency: "soon",
    medication: "NexGard Spectra",
    visit: "Annual checkup with Dr. Cohen, tomorrow at 10:30",
    symptomExample: "Mild ear scratching after park",
    labs: [
      ["ALT", "42 U/L", "ok"],
      ["Creatinine", "1.1 mg/dL", "ok"],
      ["Glucose", "96 mg/dL", "ok"],
    ],
  },
  luna: {
    name: "Luna",
    species: "Cat",
    breed: "Siamese",
    age: "1 yr 8 mos",
    tagShape: "round",
    enamel: 0x0d9488,
    tagLine: "ID PP-5170",
    microchip: "985-112-005-170",
    allergies: "Chicken protein",
    clinic: "Dr. Maya Levi · Harbor Cat Clinic",
    weight: 4.1,
    weightNote: "Stable",
    weights: [3.8, 3.9, 4.0, 4.1, 4.1],
    vaccine: "FVRCP core",
    vaccineDue: "Valid until 2027",
    urgency: "ok",
    medication: "Revolution Plus",
    visit: "Dental cleaning, Dec 4 at 14:00",
    symptomExample: "Skipped breakfast, normal energy",
    labs: [
      ["ALT", "55 U/L", "ok"],
      ["Creatinine", "1.9 mg/dL", "ok"],
      ["T4", "2.8 µg/dL", "ok"],
    ],
  },
  rocky: {
    name: "Rocky",
    species: "Puppy",
    breed: "French bulldog",
    age: "8 mos",
    tagShape: "bone",
    enamel: 0x2b4570,
    tagLine: "ID PP-6033",
    microchip: "985-112-006-033",
    allergies: "Sensitive stomach",
    clinic: "Dr. Alon Cohen · Green Valley Vet",
    weight: 11.2,
    weightNote: "+0.8 kg, still growing",
    weights: [7.5, 8.8, 9.6, 10.4, 11.2],
    vaccine: "DHPP dose 3",
    vaccineDue: "Due in 3 days",
    urgency: "due",
    medication: "Heartgard Plus",
    visit: "Puppy vaccination, Thursday at 16:15",
    symptomExample: "Soft stool after new treats",
    labs: [
      ["ALT", "38 U/L", "ok"],
      ["Creatinine", "0.6 mg/dL", "ok"],
      ["Glucose", "118 mg/dL", "high"],
    ],
  },
};

const SECTIONS = [
  { id: "hero", label: "Passport", num: "01" },
  { id: "record", label: "Medical folder", num: "02" },
  { id: "sync", label: "Owner & Vet", num: "03" },
  { id: "roadmap", label: "Roadmap", num: "04" },
  { id: "start", label: "Get started", num: "05" },
];

const ROADMAP = [
  {
    code: "01",
    title: "Accounts and roles",
    body: "Sign up as a pet owner or a vet, sign in, and manage your account security.",
    done: true,
  },
  {
    code: "02",
    title: "Pet profiles and medical file",
    body: "Vaccines, treatments, medication, weight and symptom logs for every pet.",
  },
  {
    code: "03",
    title: "Sharing and export",
    body: "Give a partner or sitter scoped access, and export summaries for boarding or travel.",
  },
  {
    code: "04",
    title: "Vet collaboration",
    body: "Vets review the full file, add findings, issue prescriptions and answer questions.",
  },
  {
    code: "05",
    title: "Documents, scanning and map",
    body: "Turn paper clinic reports into structured records, and find clinics and parks nearby.",
  },
];

export default function LandingPage({ onGoToAuth }) {
  const [petId, setPetId] = useState("milo");
  const [tagFlipped, setTagFlipped] = useState(false);
  const [given, setGiven] = useState({});
  const [symptomLogged, setSymptomLogged] = useState({});
  const [vetShared, setVetShared] = useState({ milo: true, luna: true, rocky: true });
  const [activeTab, setActiveTab] = useState("vax");
  const [scan, setScan] = useState("idle"); // idle | scanning | done
  const scanTimerRef = useRef(null);
  const pet = PETS[petId];

  const { scrollerRef, scrolled, activeSection, motionReady, scrollToSection } =
    useLandingScroll(SECTIONS);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    };
  }, []);

  function runScan() {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) {
      setScan("done");
      setActiveTab("scan");
      return;
    }
    setScan("scanning");
    scanTimerRef.current = setTimeout(() => {
      setScan("done");
      setActiveTab("scan");
      scanTimerRef.current = null;
    }, 1450);
  }

  function resetScan() {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    setScan("idle");
    if (activeTab === "scan") setActiveTab("vax");
  }

  const folderTabs = [
    {
      key: "vax",
      label: "Vaccines",
      tag: "IMMUNIZATION",
      title: "Vaccination certificate",
      lines: [
        [pet.vaccine, pet.vaccineDue, pet.urgency],
        ["Previous dose", "Nov 2025", "neutral"],
        ["Signed by", pet.clinic.split("·")[0].trim(), "neutral"],
      ],
    },
    {
      key: "lab",
      label: "Blood panel",
      tag: "DIAGNOSTICS",
      title: "Recent blood panel",
      lines: pet.labs.map(([k, v, st]) => [k, v, st]),
    },
    {
      key: "weight",
      label: "Weight log",
      tag: "GROWTH CURVE",
      title: "Weight progression",
      lines: [
        ["Latest weigh-in", `${pet.weight} kg`, "neutral"],
        ["Trend", pet.weightNote, "ok"],
        ["Entries logged", `${pet.weights.length} visits`, "neutral"],
      ],
      spark: true,
    },
    {
      key: "rx",
      label: "Prescription",
      tag: "ACTIVE RX",
      title: "Active prescription",
      lines: [
        [pet.medication, "Monthly", "neutral"],
        ["Status today", given[petId] ? "Given today" : "Due today", given[petId] ? "ok" : "soon"],
        ["Refills remaining", "3 refills", "neutral"],
      ],
    },
  ];

  if (scan === "done") {
    folderTabs.push({
      key: "scan",
      label: "Scanned report",
      tag: "OCR EXTRACTED",
      title: "Paper report, digitized",
      scanned: true,
      lines: [
        ["Vaccine", "Rabies, 3-year", "ok"],
        ["Next booster", "Nov 2029", "ok"],
        ["Clinician", "Dr. Alon Cohen", "neutral"],
      ],
    });
  }

  const currentSheet = folderTabs.find((t) => t.key === activeTab) || folderTabs[0];

  function handleTabKeyDown(e, index) {
    let next = null;
    if (e.key === "ArrowRight") next = (index + 1) % folderTabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + folderTabs.length) % folderTabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = folderTabs.length - 1;
    if (next !== null) {
      e.preventDefault();
      setActiveTab(folderTabs[next].key);
      document.getElementById(`pp-tab-${folderTabs[next].key}`)?.focus();
    }
  }

  const isGiven = Boolean(given[petId]);
  const hasSymptom = Boolean(symptomLogged[petId]);
  const isShared = Boolean(vetShared[petId]);
  const isDarkNav = activeSection === "record" || activeSection === "start";
  const activeIdx = Math.max(0, SECTIONS.findIndex((s) => s.id === activeSection));

  return (
    <div
      ref={scrollerRef}
      className={`pp ${motionReady ? "pp-motion" : ""} ${isDarkNav ? "is-dark-section" : ""}`}
    >
      {/* Floating Modern Glass Pill Navigation */}
      <div className={`pp-nav-wrap ${scrolled ? "is-scrolled" : ""} ${isDarkNav ? "is-dark" : ""}`}>
        <header className="pp-nav">
          <a
            className="pp-brand"
            href="#hero"
            aria-label="PetPulse home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("hero");
            }}
          >
            <span className="pp-brand-badge" aria-hidden="true">
              <PulseMark />
            </span>
            PetPulse
          </a>

          <nav className="pp-nav-links" aria-label="Primary sections">
            {SECTIONS.slice(0, 4).map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={activeSection === sec.id ? "is-active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(sec.id);
                }}
              >
                {sec.label}
              </a>
            ))}
          </nav>

          <div className="pp-nav-actions">
            <button type="button" className="pp-btn pp-btn-ghost" onClick={() => onGoToAuth("login")}>
              Sign in
            </button>
            <button type="button" className="pp-btn pp-btn-primary" onClick={() => onGoToAuth("register")}>
              Create account
            </button>
          </div>
          <div className="pp-scroll-bar" aria-hidden="true" />
        </header>
      </div>

      {/* Right-Edge Section Snap Rail */}
      <nav className={`pp-rail ${isDarkNav ? "is-dark" : ""}`} aria-label="Section navigation">
        <span className="pp-rail-count pp-mono">
          {SECTIONS[activeIdx]?.num} / 0{SECTIONS.length}
        </span>
        <ul>
          {SECTIONS.map((sec) => {
            const on = activeSection === sec.id;
            return (
              <li key={sec.id}>
                <button
                  type="button"
                  className={`pp-rail-dot ${on ? "is-active" : ""}`}
                  aria-label={`Jump to ${sec.label}`}
                  aria-current={on ? "true" : undefined}
                  onClick={() => scrollToSection(sec.id)}
                >
                  <span className="pp-rail-tip">{sec.label}</span>
                  <span className="pp-rail-pip" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <main className="pp-main">
        {/* SECTION 01: Full-Viewport Hero — Editorial Pitch + Live Passport Stage */}
        <section id="hero" className="pp-snap pp-hero-section" data-active={activeSection === "hero"}>
          <div className="pp-ambient pp-ambient-hero" aria-hidden="true" />
          <div className="pp-container pp-hero">
            <div className="pp-hero-copy" data-reveal="up">
              <p className="pp-eyebrow">
                <span className="pp-dot" aria-hidden="true" />
                DIGITAL PET PASSPORT · OWNER + CLINIC
              </p>
              <h1>
                Their whole health record, <em>behind the tag</em> they wear.
              </h1>
              <p className="pp-lede">
                PetPulse unifies vaccines, weights, prescriptions and clinic visits into one living
                passport—kept current by you at home and your vet in the exam room.
              </p>

              <div className="pp-cta-row">
                <button
                  type="button"
                  className="pp-btn pp-btn-primary pp-btn-lg"
                  onClick={() => onGoToAuth("register")}
                >
                  Create a free account
                  <IconArrowRight />
                </button>
                <button
                  type="button"
                  className="pp-btn pp-btn-outline pp-btn-lg"
                  onClick={() => onGoToAuth("login")}
                >
                  Sign in
                </button>
              </div>

              <ul className="pp-hero-signals" aria-label="Key capabilities">
                <li>
                  <span className="pp-mono">01</span>
                  Instant QR collar triage
                </li>
                <li>
                  <span className="pp-mono">02</span>
                  Paper-to-chart OCR scan
                </li>
                <li>
                  <span className="pp-mono">03</span>
                  Real-time vet sync
                </li>
              </ul>
            </div>

            {/* Right Column: Live Pet Switcher ABOVE Tag + Bento Passport */}
            <div className="pp-stage-col" aria-label={`Interactive passport preview for ${pet.name}`}>
              <div
                className="pp-pet-bar"
                role="radiogroup"
                aria-labelledby="pp-pet-bar-label"
                data-reveal="up"
                style={{ "--pp-delay": "50ms" }}
              >
                <span id="pp-pet-bar-label" className="pp-pet-bar-label pp-mono">
                  Preview a live pet passport
                </span>
                <div className="pp-pet-pills">
                  {Object.entries(PETS).map(([id, p]) => (
                    <label key={id} className={petId === id ? "is-on" : ""}>
                      <input
                        type="radio"
                        name="pet"
                        value={id}
                        checked={petId === id}
                        onChange={() => setPetId(id)}
                      />
                      <span
                        className="pp-swatch"
                        style={{ background: `#${p.enamel.toString(16).padStart(6, "0")}` }}
                        aria-hidden="true"
                      />
                      <span className="pp-pill-name">{p.name}</span>
                      <small>{p.species}</small>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pp-bento-grid">
                {/* Tile 1: 3D Collar Tag Studio */}
                <div className="pp-tile pp-tile-tag" data-reveal="up" style={{ "--pp-delay": "110ms" }}>
                  <div className="pp-tile-head">
                    <span className="pp-mono">{pet.tagLine}</span>
                    <button
                      type="button"
                      className="pp-flip-btn"
                      aria-pressed={tagFlipped}
                      onClick={() => setTagFlipped((f) => !f)}
                    >
                      <IconFlip />
                      {tagFlipped ? "Owner view" : "Preview QR scan"}
                    </button>
                  </div>

                  <div className="pp-tag-stage">
                    <Suspense fallback={<div className="pp-tag-canvas" />}>
                      <CollarTag3D pet={pet} />
                    </Suspense>
                  </div>

                  <p className="pp-tile-foot">Drag the tag or use arrow keys to turn it over</p>
                </div>

                {/* Tile 2: Morphing Passport Card (Owner <-> QR Triage) */}
                <div
                  className={`pp-tile pp-tile-passport ${tagFlipped ? "is-scan-mode" : ""}`}
                  data-reveal="up"
                  style={{ "--pp-delay": "180ms" }}
                  aria-live="polite"
                >
                  {!tagFlipped ? (
                    <div key={`${petId}-owner`} className="pp-passport-inner pp-panel-enter">
                      <div className="pp-passport-head">
                        <div>
                          <span className="pp-mono pp-mode-tag">OWNER PASSPORT</span>
                          <h2>{pet.name}</h2>
                          <p className="pp-meta">
                            {pet.breed} · {pet.age}
                          </p>
                        </div>
                        <span className="pp-stamp-mini">ACTIVE</span>
                      </div>

                      <dl className="pp-vitals">
                        <div>
                          <dt>WEIGHT</dt>
                          <dd className="pp-vital-val">
                            <span>{pet.weight} kg</span>
                            <Sparkline values={pet.weights} />
                          </dd>
                        </div>
                        <div>
                          <dt>NEXT VACCINE</dt>
                          <dd className="pp-vital-val">
                            <span>{pet.vaccine}</span>
                            <span className={`pp-pill pp-pill-${pet.urgency}`}>{pet.vaccineDue}</span>
                          </dd>
                        </div>
                      </dl>

                      <div className="pp-dose-bar">
                        <span className="pp-dose-text">
                          {isGiven ? `${pet.medication} logged today.` : `${pet.medication} due today.`}
                        </span>
                        <button
                          type="button"
                          className={`pp-btn pp-btn-sm ${isGiven ? "pp-btn-done" : "pp-btn-outline"}`}
                          aria-pressed={isGiven}
                          onClick={() => setGiven((prev) => ({ ...prev, [petId]: !prev[petId] }))}
                        >
                          {isGiven ? (
                            <>
                              <IconCheck />
                              Given
                            </>
                          ) : (
                            "Mark given"
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div key={`${petId}-scan`} className="pp-passport-inner pp-panel-enter">
                      <div className="pp-passport-head">
                        <div>
                          <span className="pp-mono pp-mode-tag is-teal">QR SCANNED · TRIAGE</span>
                          <h2>{pet.name}</h2>
                          <p className="pp-meta">Chip {pet.microchip}</p>
                        </div>
                        <span className="pp-stamp-mini is-teal">VERIFIED</span>
                      </div>

                      <dl className="pp-triage-list">
                        <div>
                          <dt>RABIES &amp; CORE</dt>
                          <dd>
                            {pet.vaccine}{" "}
                            <span className={`pp-pill pp-pill-${pet.urgency}`}>{pet.vaccineDue}</span>
                          </dd>
                        </div>
                        <div>
                          <dt>ALLERGIES</dt>
                          <dd>{pet.allergies}</dd>
                        </div>
                        <div>
                          <dt>PRIMARY CLINIC</dt>
                          <dd>{pet.clinic}</dd>
                        </div>
                      </dl>

                      <div className="pp-dose-bar">
                        <span className="pp-dose-text">Owner phone masked until sign-in.</span>
                        <button
                          type="button"
                          className="pp-btn pp-btn-sm pp-btn-outline"
                          onClick={() => setTagFlipped(false)}
                        >
                          Owner view
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tile 3: Full-Width Next Visit Pulse Strip */}
                <div className="pp-tile pp-tile-strip" data-reveal="up" style={{ "--pp-delay": "240ms" }}>
                  <span className="pp-strip-icon" aria-hidden="true">
                    <PulseMark />
                  </span>
                  <p className="pp-strip-copy">
                    <strong>Next up:</strong> {pet.visit}
                  </p>
                  <button
                    type="button"
                    className="pp-strip-link"
                    onClick={() => scrollToSection("record")}
                  >
                    Open folder
                    <IconArrowRight />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="pp-scroll-cue pp-mono"
            onClick={() => scrollToSection("record")}
          >
            Scroll to medical folder
            <IconChevronDown />
          </button>
        </section>

        {/* SECTION 02: Full-Viewport Clinical Folder Drawer + Live Paper OCR Scanner */}
        <section id="record" className="pp-snap pp-folder-band" data-active={activeSection === "record"}>
          <div className="pp-ambient pp-ambient-dark" aria-hidden="true" />
          <div className="pp-container pp-snap-inner">
            <div className="pp-section-head is-dark" data-reveal="up">
              <p className="pp-mono pp-eyebrow-dark">02 · THE LIVING MEDICAL FOLDER</p>
              <h2>One folder, every visit.</h2>
              <p>
                Vaccination certificates, blood panels, weigh-ins and prescriptions stay filed
                inside {pet.name}’s chart. Handed a paper printout at the clinic? Scan it and
                PetPulse pulls dates, doses and clinician details straight into the folder.
              </p>
            </div>

            <div className="pp-folder-grid">
              <div className="pp-folder" data-reveal="up" style={{ "--pp-delay": "90ms" }}>
                <div className="pp-folder-tabs" role="tablist" aria-label={`${pet.name}'s medical sections`}>
                  {folderTabs.map((tab, idx) => {
                    const selected = currentSheet.key === tab.key;
                    return (
                      <button
                        key={tab.key}
                        id={`pp-tab-${tab.key}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`pp-panel-${tab.key}`}
                        tabIndex={selected ? 0 : -1}
                        className={`pp-folder-tab ${tab.scanned ? "is-new" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <article
                  key={`${petId}-${currentSheet.key}`}
                  id={`pp-panel-${currentSheet.key}`}
                  role="tabpanel"
                  aria-labelledby={`pp-tab-${currentSheet.key}`}
                  className="pp-folder-sheet pp-panel-enter"
                >
                  <header className="pp-sheet-head">
                    <div>
                      <span className="pp-mono pp-sheet-tag">{currentSheet.tag}</span>
                      <h3>{currentSheet.title}</h3>
                    </div>
                    <span className="pp-sheet-pet">
                      {pet.name} · {pet.tagLine}
                    </span>
                  </header>

                  <dl className="pp-sheet-rows">
                    {currentSheet.lines.map(([label, value, status]) => (
                      <div key={label} className={currentSheet.scanned ? "is-extracted" : ""}>
                        <dt>{label}</dt>
                        <dd>
                          <span>{value}</span>
                          {status === "high" && (
                            <span className="pp-pill pp-pill-due">Above range</span>
                          )}
                          {status === "ok" && currentSheet.key === "lab" && (
                            <span className="pp-pill pp-pill-ok">Normal</span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {currentSheet.spark && (
                    <div className="pp-sheet-chart">
                      <Sparkline values={pet.weights} />
                      <div className="pp-chart-axis pp-mono">
                        <span>{pet.weights[0]} kg</span>
                        <span>Last 5 weigh-ins</span>
                        <span>{pet.weight} kg</span>
                      </div>
                    </div>
                  )}
                </article>
              </div>

              <aside className="pp-scanner" data-reveal="up" style={{ "--pp-delay": "180ms" }} aria-label="Paper report OCR demo">
                <div className="pp-scanner-head">
                  <span className="pp-mono">PAPER TO RECORD</span>
                  <span className={`pp-scan-state ${scan === "done" ? "is-done" : ""}`}>
                    {scan === "idle" && "Ready"}
                    {scan === "scanning" && "Reading slip…"}
                    {scan === "done" && "3 fields filed"}
                  </span>
                </div>

                <div className={`pp-receipt ${scan === "scanning" ? "is-scanning" : ""} ${scan === "done" ? "is-done" : ""}`}>
                  <div className="pp-receipt-top">
                    <strong>Green Valley Vet Clinic</strong>
                    <span className="pp-mono">CERT #GV-904</span>
                  </div>
                  <ul>
                    <li>
                      <span>Vaccine</span>
                      <mark>Rabies, 3-year</mark>
                    </li>
                    <li>
                      <span>Next booster</span>
                      <mark>Nov 2029</mark>
                    </li>
                    <li>
                      <span>Signed</span>
                      <mark>Dr. Alon Cohen</mark>
                    </li>
                  </ul>
                  {scan === "scanning" && <div className="pp-laser" aria-hidden="true" />}
                </div>

                <div className="pp-scanner-actions">
                  {scan !== "done" ? (
                    <button
                      type="button"
                      className="pp-btn pp-btn-primary"
                      disabled={scan === "scanning"}
                      onClick={runScan}
                    >
                      <IconScan />
                      {scan === "scanning" ? "Extracting details…" : "Scan this paper report"}
                    </button>
                  ) : (
                    <button type="button" className="pp-btn pp-btn-light-outline" onClick={resetScan}>
                      Remove scanned report
                    </button>
                  )}
                </div>

                <p className="pp-scan-status" role="status">
                  {scan === "done"
                    ? `Added "Scanned report" to ${pet.name}'s folder with 3 verified fields.`
                    : "Try scanning to watch structured fields land in the folder."}
                </p>
              </aside>
            </div>
          </div>
        </section>

        {/* SECTION 03: Full-Viewport Live Synchronized Split-Screen (Owner <-> Vet) */}
        <section id="sync" className="pp-snap pp-sync-section" data-active={activeSection === "sync"}>
          <div className="pp-container pp-snap-inner">
            <div className="pp-section-head" data-reveal="up">
              <p className="pp-mono pp-eyebrow-plain">03 · LIVE OWNER &amp; VET SYNC</p>
              <h2>Two sides of the exact same file.</h2>
              <p>
                Toggle any action on the owner side below and watch {pet.name}’s veterinary chart
                update immediately—no screenshots, no forgotten dates in the exam room.
              </p>
            </div>

            <div className="pp-sync-board">
              <div className="pp-role-card pp-role-owner" data-reveal="left">
                <header className="pp-role-head">
                  <span className="pp-mono pp-role-kicker">FOR PET OWNERS</span>
                  <h3>At home with {pet.name}</h3>
                </header>

                <div className="pp-live-actions" aria-label="Try owner actions">
                  <button
                    type="button"
                    className={`pp-action-chip ${isGiven ? "is-active" : ""}`}
                    aria-pressed={isGiven}
                    onClick={() => setGiven((prev) => ({ ...prev, [petId]: !prev[petId] }))}
                  >
                    <span className="pp-chip-box" aria-hidden="true">
                      {isGiven && <IconCheck />}
                    </span>
                    <span>Mark {pet.medication} given today</span>
                  </button>

                  <button
                    type="button"
                    className={`pp-action-chip ${hasSymptom ? "is-active" : ""}`}
                    aria-pressed={hasSymptom}
                    onClick={() =>
                      setSymptomLogged((prev) => ({ ...prev, [petId]: !prev[petId] }))
                    }
                  >
                    <span className="pp-chip-box" aria-hidden="true">
                      {hasSymptom && <IconCheck />}
                    </span>
                    <span>Log symptom: {pet.symptomExample}</span>
                  </button>

                  <button
                    type="button"
                    className={`pp-action-chip ${isShared ? "is-active" : ""}`}
                    aria-pressed={isShared}
                    onClick={() => setVetShared((prev) => ({ ...prev, [petId]: !prev[petId] }))}
                  >
                    <span className="pp-chip-box" aria-hidden="true">
                      {isShared && <IconCheck />}
                    </span>
                    <span>Share live file with {pet.clinic.split("·")[0].trim()}</span>
                  </button>
                </div>

                <ul className="pp-role-list">
                  <li>All your dogs and cats in one calm dashboard.</li>
                  <li>Schedule-aware reminders for vaccines, flea/worm care and daily meds.</li>
                  <li>Share scoped access with partners, sitters or boarding clinics.</li>
                </ul>

                <button
                  type="button"
                  className="pp-btn pp-btn-primary"
                  onClick={() => onGoToAuth("register")}
                >
                  Sign up as a pet owner
                </button>
              </div>

              <div className="pp-sync-bridge" data-reveal="scale" style={{ "--pp-delay": "120ms" }} aria-hidden="true">
                <span className="pp-bridge-line" />
                <span className={`pp-bridge-pill pp-mono ${isShared ? "is-live" : ""}`}>
                  {isShared ? "SYNCED LIVE" : "PRIVATE"}
                </span>
                <span className="pp-bridge-line" />
              </div>

              <div className="pp-role-card pp-role-vet" data-reveal="right" style={{ "--pp-delay": "160ms" }} aria-live="polite">
                <header className="pp-role-head">
                  <span className="pp-mono pp-role-kicker is-teal">FOR VETERINARIANS</span>
                  <h3>Exam-room chart</h3>
                </header>

                <div className={`pp-vet-feed ${!isShared ? "is-locked" : ""}`}>
                  {!isShared ? (
                    <p className="pp-locked-msg">
                      Owner sharing is currently paused for {pet.name}. Re-enable sharing on the
                      left to preview live clinic access.
                    </p>
                  ) : (
                    <ul>
                      <li className={isGiven ? "is-fresh" : ""}>
                        <div>
                          <strong>{pet.medication}</strong>
                          <span>
                            {isGiven ? "Administered by owner today" : "Pending scheduled dose"}
                          </span>
                        </div>
                        <span className={`pp-pill ${isGiven ? "pp-pill-ok" : "pp-pill-soon"}`}>
                          {isGiven ? "Synced" : "Due"}
                        </span>
                      </li>

                      {hasSymptom && (
                        <li className="is-fresh">
                          <div>
                            <strong>Pre-visit symptom note</strong>
                            <span>{pet.symptomExample}</span>
                          </div>
                          <span className="pp-pill pp-pill-teal">New note</span>
                        </li>
                      )}

                      <li>
                        <div>
                          <strong>{pet.vaccine}</strong>
                          <span>{pet.vaccineDue}</span>
                        </div>
                        <span className={`pp-pill pp-pill-${pet.urgency}`}>
                          {pet.urgency === "ok" ? "Current" : "Action"}
                        </span>
                      </li>
                    </ul>
                  )}
                </div>

                <ul className="pp-role-list">
                  <li>Complete vaccine, lab and symptom timeline before the pet walks in.</li>
                  <li>Issue or adjust prescriptions straight into the owner’s checklist.</li>
                  <li>Answer non-urgent owner questions without an unnecessary clinic visit.</li>
                </ul>

                <button
                  type="button"
                  className="pp-btn pp-btn-teal"
                  onClick={() => onGoToAuth("register")}
                >
                  Sign up as a vet
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 04: Full-Viewport Passport-Stamped Roadmap */}
        <section id="roadmap" className="pp-snap pp-roadmap-section" data-active={activeSection === "roadmap"}>
          <div className="pp-container pp-snap-inner">
            <div className="pp-section-head" data-reveal="up">
              <p className="pp-mono pp-eyebrow-plain">04 · PASSPORT MILESTONES</p>
              <h2>What’s stamped in, and what’s next.</h2>
              <p>
                Built step by step as a complete pet health platform—from secure role-based
                accounts to clinic collaboration and paper record scanning.
              </p>
            </div>

            <ol className="pp-stamps">
              {ROADMAP.map((m, idx) => (
                <li
                  key={m.code}
                  className={`pp-stamp-card ${m.done ? "is-done" : ""}`}
                  data-reveal="stamp"
                  style={{ "--pp-delay": `${idx * 75}ms` }}
                >
                  <div className="pp-stamp-top">
                    <span className="pp-mono pp-stamp-num">STAMP {m.code}</span>
                    <span className={`pp-stamp-seal pp-mono ${m.done ? "is-done" : ""}`}>
                      {m.done ? "AVAILABLE" : "PLANNED"}
                    </span>
                  </div>
                  <h3>{m.title}</h3>
                  <p>{m.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* SECTION 05: Full-Viewport Dark Closing Showcase + Integrated Footer */}
        <section id="start" className="pp-snap pp-closing-section" data-active={activeSection === "start"}>
          <div className="pp-ambient pp-ambient-closing" aria-hidden="true" />
          <div className="pp-container pp-closing-wrap">
            <div className="pp-closing-card" data-reveal="scale">
              <span className="pp-mono pp-closing-kicker">
                PASSPORT {pet.tagLine} · READY IN 60 SECONDS
              </span>
              <h2>Start {pet.name}’s living passport today.</h2>
              <p className="pp-closing-sub">
                Free for pet owners and veterinarians. Keep every vaccine, lab result, and visit
                note behind one calm, shareable file.
              </p>
              <div className="pp-cta-row">
                <button
                  type="button"
                  className="pp-btn pp-btn-primary pp-btn-lg"
                  onClick={() => onGoToAuth("register")}
                >
                  Create a free account
                  <IconArrowRight />
                </button>
                <button
                  type="button"
                  className="pp-btn pp-btn-light-outline pp-btn-lg"
                  onClick={() => onGoToAuth("login")}
                >
                  Sign in
                </button>
              </div>
            </div>

            <footer className="pp-footer">
              <span>PetPulse, a software engineering final project, SCE 2026</span>
              <div className="pp-footer-links">
                <a
                  href="https://www.figma.com/design/NkLufMj4YqGbBicbFeb2VW/PetPulse"
                  target="_blank"
                  rel="noreferrer"
                >
                  Figma file
                </a>
                <a
                  href="https://www.figma.com/board/uknTrmLpiTSjHbnctsbPa6"
                  target="_blank"
                  rel="noreferrer"
                >
                  Screen flow
                </a>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}

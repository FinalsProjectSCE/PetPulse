import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { PulseMark } from "./ThreeLayerShell";
import "./landing.css";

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

function IconFlip() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10a7 7 0 0 1 12.2-4.6L17 7.2" />
      <path d="M17 3.5v3.7h-3.7" />
      <path d="M17 10a7 7 0 0 1-12.2 4.6L3 12.8" />
      <path d="M3 16.5v-3.7h3.7" />
    </svg>
  );
}

function IconScan() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6.5V4.5A1.5 1.5 0 0 1 4.5 3h2" />
      <path d="M13.5 3h2A1.5 1.5 0 0 1 17 4.5v2" />
      <path d="M17 13.5v2a1.5 1.5 0 0 1-1.5 1.5h-2" />
      <path d="M6.5 17h-2A1.5 1.5 0 0 1 3 15.5v-2" />
      <path d="M4.5 10h11" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h12" />
      <path d="M11 5l5 5-5 5" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" />
    </svg>
  );
}

function Sparkline({ values }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const coords = values.map((v, i) => [
    (i / (values.length - 1)) * 100,
    27 - ((v - min) / (max - min || 1)) * 21,
  ]);
  const pts = coords.map(([x, y]) => `${x},${y}`).join(" ");
  const [lastX, lastY] = coords[coords.length - 1];
  return (
    <svg className="pp-spark" viewBox="0 0 104 32" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
      <circle cx={lastX} cy={lastY} r="3" fill="currentColor" />
    </svg>
  );
}

export default function LandingPage({ onGoToAuth }) {
  const [petId, setPetId] = useState("milo");
  const [tagFlipped, setTagFlipped] = useState(false);
  const [given, setGiven] = useState({});
  const [symptomLogged, setSymptomLogged] = useState({});
  const [vetShared, setVetShared] = useState({ milo: true, luna: true, rocky: true });
  const [activeTab, setActiveTab] = useState("vax");
  const [scan, setScan] = useState("idle"); // idle | scanning | done
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [motionReady, setMotionReady] = useState(false);
  const scrollerRef = useRef(null);
  const scanTimerRef = useRef(null);
  const scrollDirRef = useRef("down");
  const glideRef = useRef({
    raf: null,
    animating: false,
    index: 0,
    dir: 0,
    startedAt: 0,
    cooldownUntil: 0,
    wheelAccum: 0,
    wheelResetTimer: null,
  });
  const pet = PETS[petId];

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function isDesktopSnapMode() {
    const scroller = scrollerRef.current;
    return Boolean(
      scroller &&
        scroller.scrollHeight > scroller.clientHeight + 4 &&
        window.innerWidth > 960 &&
        window.innerHeight >= 680
    );
  }

  function getNearestSectionIndex() {
    const scroller = scrollerRef.current;
    if (!scroller) return 0;
    const top = scroller.scrollTop;
    let bestIdx = 0;
    let bestDist = Infinity;
    SECTIONS.forEach((sec, i) => {
      const el = document.getElementById(sec.id);
      if (!el) return;
      const dist = Math.abs(el.offsetTop - top);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    });
    return bestIdx;
  }

  function glideToIndex(nextIndex) {
    const scroller = scrollerRef.current;
    const clamped = Math.max(0, Math.min(SECTIONS.length - 1, nextIndex));
    const targetSec = SECTIONS[clamped];
    const targetEl = document.getElementById(targetSec.id);
    if (!scroller || !targetEl) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const g = glideRef.current;
    const currentIdx = isDesktopSnapMode() ? getNearestSectionIndex() : g.index;

    if (clamped !== currentIdx) {
      scrollDirRef.current = clamped > currentIdx ? "down" : "up";
    }

    if (!isDesktopSnapMode() || reduceMotion) {
      g.index = clamped;
      setActiveSection(targetSec.id);
      targetEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      return;
    }

    if (g.raf !== null) {
      cancelAnimationFrame(g.raf);
      g.raf = null;
    }

    const startY = scroller.scrollTop;
    const targetY = targetEl.offsetTop;
    const distance = targetY - startY;
    const jumps = Math.max(1, Math.abs(clamped - currentIdx));

    g.index = clamped;
    g.dir = Math.sign(distance);
    setActiveSection(targetSec.id);

    if (Math.abs(distance) < 2) {
      scroller.scrollTop = targetY;
      g.animating = false;
      return;
    }

    // Weighted cinematic glide: 780ms for 1 section, capped at 1020ms for multi-section jumps
    const duration = Math.min(1020, 780 + (jumps - 1) * 100);
    const startTime = performance.now();
    g.animating = true;
    g.startedAt = startTime;
    g.cooldownUntil = startTime + duration + 110;

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      scroller.scrollTop = startY + distance * easeInOutCubic(t);
      if (t < 1) {
        g.raf = requestAnimationFrame(step);
      } else {
        scroller.scrollTop = targetY;
        if (!targetEl.dataset.enter) targetEl.dataset.enter = scrollDirRef.current;
        g.raf = null;
        g.animating = false;
      }
    }
    g.raf = requestAnimationFrame(step);
  }

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
      if (glideRef.current.raf !== null) cancelAnimationFrame(glideRef.current.raf);
      if (glideRef.current.wheelResetTimer) clearTimeout(glideRef.current.wheelResetTimer);
    };
  }, []);

  // Scroll choreography: smooth custom eased section glide, progress bar, active nav spy,
  // and directional viewport-entry reveals (`data-enter="down"|"up"`, cleared ONLY when 100% offscreen).
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const isContainerScrollable = () => scroller.scrollHeight > scroller.clientHeight + 4;

    let rafId = null;
    let lastTop = scroller.scrollTop || window.scrollY;
    function updateScroll() {
      rafId = null;
      if (isContainerScrollable()) {
        const cur = scroller.scrollTop;
        if (!glideRef.current.animating && Math.abs(cur - lastTop) > 2) {
          scrollDirRef.current = cur > lastTop ? "down" : "up";
        }
        lastTop = cur;
        const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
        const progress = Math.min(1, Math.max(0, cur / max));
        scroller.style.setProperty("--pp-scroll", progress.toFixed(4));
        setScrolled(cur > 20);
      } else {
        const cur = window.scrollY;
        if (Math.abs(cur - lastTop) > 2) {
          scrollDirRef.current = cur > lastTop ? "down" : "up";
        }
        lastTop = cur;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, cur / max));
        scroller.style.setProperty("--pp-scroll", progress.toFixed(4));
        setScrolled(cur > 20);
      }
    }
    function onScroll() {
      if (rafId === null) rafId = requestAnimationFrame(updateScroll);
    }
    updateScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    // Keep desktop container aligned cleanly if the viewport is resized
    function onResize() {
      onScroll();
      if (isDesktopSnapMode() && !glideRef.current.animating) {
        const sec = SECTIONS[glideRef.current.index];
        const el = sec && document.getElementById(sec.id);
        if (el) scroller.scrollTop = el.offsetTop;
      }
    }
    window.addEventListener("resize", onResize, { passive: true });

    // Custom silky wheel handler for desktop full-viewport mode
    function onWheel(e) {
      if (e.ctrlKey || reduceMotion || !isDesktopSnapMode()) return;
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;

      e.preventDefault();
      // Normalize line/page wheel deltas so every Windows mouse & trackpad responds consistently
      const dy =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
          ? e.deltaY * window.innerHeight
          : e.deltaY;
      const dir = Math.sign(dy);
      if (!dir) return;

      const g = glideRef.current;
      const now = performance.now();

      // Absorb trackpad momentum while gliding, but allow deliberate direction reversal after 320ms
      if (g.animating || now < g.cooldownUntil) {
        const reversing = dir !== g.dir && now - g.startedAt > 320 && Math.abs(dy) > 16;
        if (!reversing) return;
      }

      g.wheelAccum += dy;
      if (g.wheelResetTimer) clearTimeout(g.wheelResetTimer);
      g.wheelResetTimer = setTimeout(() => {
        g.wheelAccum = 0;
      }, 150);

      if (Math.abs(g.wheelAccum) >= 24) {
        const stepDir = Math.sign(g.wheelAccum);
        g.wheelAccum = 0;
        const baseIdx = g.animating ? g.index : getNearestSectionIndex();
        const target = Math.max(0, Math.min(SECTIONS.length - 1, baseIdx + stepDir));
        if (target !== baseIdx) {
          glideToIndex(target);
        }
      }
    }
    scroller.addEventListener("wheel", onWheel, { passive: false });

    // Smooth keyboard section navigation (PageDown/PageUp & ArrowDown/ArrowUp outside widgets)
    function onKeyDown(e) {
      if (reduceMotion || !isDesktopSnapMode()) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (document.activeElement?.getAttribute("role") === "tab") return;

      const baseIdx = glideRef.current.animating ? glideRef.current.index : getNearestSectionIndex();
      if (e.key === "PageDown" || (e.key === "ArrowDown" && !document.activeElement?.classList.contains("pp-tag-canvas"))) {
        if (baseIdx < SECTIONS.length - 1) {
          e.preventDefault();
          glideToIndex(baseIdx + 1);
        }
      } else if (e.key === "PageUp" || (e.key === "ArrowUp" && !document.activeElement?.classList.contains("pp-tag-canvas"))) {
        if (baseIdx > 0) {
          e.preventDefault();
          glideToIndex(baseIdx - 1);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);

    // Observe sections for active nav spy AND directional viewport-entry reveals.
    // Crucial: `data-enter` is stamped when a section enters >=20% onscreen and cleared ONLY when 100% offscreen,
    // so the outgoing section NEVER vanishes while still visible.
    const obsRoot = isContainerScrollable() ? scroller : null;
    const sectionEls = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);

    if (reduceMotion) {
      sectionEls.forEach((el) => {
        el.dataset.enter = "down";
      });
    } else {
      setMotionReady(true);
      const heroEl = document.getElementById("hero");
      if (heroEl) heroEl.dataset.enter = "down";
    }

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const minRatio = isDesktopSnapMode() ? 0.2 : 0.06;
        entries.forEach((entry) => {
          const el = entry.target;
          if (!reduceMotion) {
            if (entry.isIntersecting && entry.intersectionRatio >= minRatio) {
              if (!el.dataset.enter) {
                el.dataset.enter = scrollDirRef.current;
              }
            } else if (!entry.isIntersecting) {
              // Only reset once completely offscreen so leaving sections stay 100% intact
              delete el.dataset.enter;
            }
          }
        });

        if (glideRef.current.animating) return;
        const visible = entries
          .filter((e) => e.isIntersecting && e.intersectionRatio >= 0.45)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          const id = visible[0].target.id;
          const idx = SECTIONS.findIndex((s) => s.id === id);
          if (idx !== -1) glideRef.current.index = idx;
          setActiveSection(id);
        }
      },
      { root: obsRoot, threshold: [0, 0.06, 0.2, 0.45, 0.7] }
    );
    sectionEls.forEach((s) => sectionObserver.observe(s));

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      sectionObserver.disconnect();
    };
  }, []);

  function scrollToSection(id) {
    const idx = SECTIONS.findIndex((s) => s.id === id);
    if (idx !== -1) glideToIndex(idx);
  }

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
                      {tagFlipped ? "Show front" : "Flip to QR"}
                    </button>
                  </div>

                  <div className="pp-tag-stage">
                    <Suspense fallback={<div className="pp-tag-canvas" />}>
                      <CollarTag3D pet={pet} flipped={tagFlipped} onFaceChange={setTagFlipped} />
                    </Suspense>
                  </div>

                  <p className="pp-tile-foot">
                    {tagFlipped
                      ? "Back face active — instant clinic QR view"
                      : "Drag, flip, or use arrow keys"}
                  </p>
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

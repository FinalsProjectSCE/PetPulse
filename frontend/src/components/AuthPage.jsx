import React, { useEffect, useRef, useState } from "react";
import { apiFetch, setStoredAuth } from "../api";
import ForgotPasswordForm from "./ForgotPasswordForm";
import { PulseMark } from "./ThreeLayerShell";
import "../styles/auth.css";

const FIELD_META = {
  first_name: { id: "auth-first-name", label: "First name" },
  last_name: { id: "auth-last-name", label: "Last name" },
  email: { id: "auth-email", label: "Email" },
  phone_number: { id: "auth-phone", label: "Phone" },
  license_number: { id: "auth-license", label: "Vet license number" },
  clinic_name: { id: "auth-clinic", label: "Clinic name" },
  username: { id: "auth-username", label: "Username" },
  password: { id: "auth-password", label: "Password" },
  password_confirm: { id: "auth-password-confirm", label: "Confirm password" },
};

function IconArrowLeft() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 10H4" />
      <path d="M9 5l-5 5 5 5" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h12" />
      <path d="M11 5l5 5-5 5" />
    </svg>
  );
}

function IconEye({ open }) {
  return open ? (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
      <circle cx="10" cy="10" r="2.5" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3l14 14" />
      <path d="M8.5 8.6a2.5 2.5 0 0 0 3 3" />
      <path d="M5.6 5.8C3.5 7.2 2 10 2 10s3 5.5 8 5.5c1.5 0 2.9-.4 4.1-1.1" />
      <path d="M17.2 12.1C17.7 11.2 18 10 18 10s-3-5.5-8-5.5c-.6 0-1.2.1-1.8.2" />
    </svg>
  );
}

function IconPaw() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true">
      <circle cx="6.2" cy="7.2" r="1.7" />
      <circle cx="10" cy="5.4" r="1.7" />
      <circle cx="13.8" cy="7.2" r="1.7" />
      <path d="M10 9.4c-2.5 0-4.4 1.9-4.4 4.1 0 1.3 1 2.2 2.3 2.2.8 0 1.4-.3 2.1-.3s1.3.3 2.1.3c1.3 0 2.3-.9 2.3-2.2 0-2.2-1.9-4.1-4.4-4.1z" />
    </svg>
  );
}

function IconClinic() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="13" height="13" rx="3.2" />
      <path d="M10 7v6" />
      <path d="M7 10h6" />
    </svg>
  );
}

function IconAlert() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M10 6.5v4.2" />
      <circle cx="10" cy="13.8" r="0.6" fill="currentColor" />
    </svg>
  );
}

function IconCheckCircle() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M6.8 10.2l2.2 2.2 4.4-4.8" />
    </svg>
  );
}

export default function AuthPage({ onAuthSuccess, initialMode = "login", notice = "", onBackToLanding }) {
  const [mode, setMode] = useState(initialMode); // "login" | "register" | "forgot"
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const alertRef = useRef(null);
  const splitRef = useRef(null);
  const canvasRef = useRef(null);
  const spineRef = useRef(null);
  const targetsRef = useRef({});
  const particleSysRef = useRef({
    particles: [],
    sparks: [],
    filaments: [],
    raf: null,
    lastEmit: 0,
  });

  // High-DPI 60fps canvas particle stream: arcs luminous particles from the active input across the seam to the exact target slot.
  // Automatically sleeps when idle (0% CPU) and respects prefers-reduced-motion.
  useEffect(() => {
    const split = splitRef.current;
    const canvas = canvasRef.current;
    if (!split || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      const rect = split.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(split);
    resize();

    return () => {
      ro.disconnect();
      const sys = particleSysRef.current;
      if (sys.raf !== null) {
        cancelAnimationFrame(sys.raf);
        sys.raf = null;
      }
      sys.particles = [];
      sys.sparks = [];
      sys.filaments = [];
    };
  }, []);

  function runParticleLoop() {
    const sys = particleSysRef.current;
    if (sys.raf !== null) return;
    const canvas = canvasRef.current;
    const split = splitRef.current;
    if (!canvas || !split) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function tick(now) {
      const rect = split.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      // 1. Subtle glowing bezier filaments linking input -> target
      for (let i = sys.filaments.length - 1; i >= 0; i--) {
        const f = sys.filaments[i];
        const age = (now - f.born) / f.life;
        if (age >= 1) {
          sys.filaments.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(age * Math.PI) * 0.22;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(f.sx, f.sy);
        ctx.quadraticCurveTo(f.cx, f.cy, f.ex, f.ey);
        const grad = ctx.createLinearGradient(f.sx, f.sy, f.ex, f.ey);
        grad.addColorStop(0, f.colorA);
        grad.addColorStop(0.5, f.colorB);
        grad.addColorStop(1, f.colorA);
        ctx.strokeStyle = grad;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Traveling bezier particles with luminous comet tails
      for (let i = sys.particles.length - 1; i >= 0; i--) {
        const p = sys.particles[i];
        if (now < p.start) continue;
        const rawT = (now - p.start) / p.duration;
        if (rawT >= 1) {
          // Spawn micro landing sparks & pulse target text
          for (let s = 0; s < 4; s++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.7 + Math.random() * 1.4;
            sys.sparks.push({
              x: p.ex,
              y: p.ey,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              born: now,
              life: 280 + Math.random() * 140,
              color: p.color,
              r: 1.5 + Math.random() * 1.1,
            });
          }
          if (p.isLead && p.targetEl?.animate) {
            p.targetEl.animate(
              [
                { filter: "brightness(1)", textShadow: "0 0 0 transparent" },
                { filter: "brightness(1.38)", textShadow: `0 0 14px ${p.glow}` },
                { filter: "brightness(1)", textShadow: "0 0 0 transparent" },
              ],
              { duration: 420, easing: "ease-out" }
            );
          }
          sys.particles.splice(i, 1);
          continue;
        }

        // Smooth cubic ease-in-out
        const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        const inv = 1 - t;
        const x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.ex;
        const y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ey;

        p.trail.push({ x, y });
        if (p.trail.length > 7) p.trail.shift();

        // Draw smooth fading comet trail
        for (let k = 1; k < p.trail.length; k++) {
          const prev = p.trail[k - 1];
          const curr = p.trail[k];
          const frac = k / p.trail.length;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = frac * 0.52 * Math.sin(rawT * Math.PI);
          ctx.lineWidth = p.size * frac * 1.3;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        // Draw glowing particle core
        ctx.save();
        ctx.globalAlpha = Math.min(1, Math.sin(rawT * Math.PI) * 1.8);
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Landing micro-sparks
      for (let i = sys.sparks.length - 1; i >= 0; i--) {
        const sp = sys.sparks[i];
        const age = (now - sp.born) / sp.life;
        if (age >= 1) {
          sys.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        ctx.save();
        ctx.globalAlpha = (1 - age) * 0.85;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * (1 - age * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (sys.particles.length > 0 || sys.sparks.length > 0 || sys.filaments.length > 0) {
        sys.raf = requestAnimationFrame(tick);
      } else {
        sys.raf = null;
        spineRef.current?.classList.remove("is-streaming");
      }
    }

    sys.raf = requestAnimationFrame(tick);
  }

  function emitFieldParticles(field, sourceEl, nextRole) {
    if (window.innerWidth <= 980) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const split = splitRef.current;
    if (!split || !sourceEl) return;

    const sys = particleSysRef.current;
    const now = performance.now();
    if (field !== "role" && now - sys.lastEmit < 45) return;
    sys.lastEmit = now;

    const vetMode =
      mode === "register" &&
      ((nextRole ?? formData.role) === "VETERINARIAN");

    // Map each form field to its exact visual destination on the left account preview card
    let targetKey = "name";
    if (field === "first_name" || field === "last_name") targetKey = "name";
    else if (field === "clinic_name") targetKey = "meta";
    else if (field === "username") targetKey = mode === "register" ? "meta" : "name";
    else if (field === "license_number") targetKey = "row1";
    else if (field === "role") targetKey = "seal";
    else if (field === "email") targetKey = "row2";
    else if (field === "phone_number") targetKey = "contact";
    else if (field === "password" || field === "password_confirm") targetKey = "security";

    const targetEl = targetsRef.current[targetKey] || targetsRef.current.name;
    if (!targetEl) return;

    const stageRect = split.getBoundingClientRect();
    const fromRect = sourceEl.getBoundingClientRect();
    const toRect = targetEl.getBoundingClientRect();

    const sx = fromRect.left - stageRect.left + 10;
    const sy = fromRect.top - stageRect.top + fromRect.height * 0.5;
    const ex = toRect.left - stageRect.left + Math.min(toRect.width * 0.55, 110);
    const ey = toRect.top - stageRect.top + toRect.height * 0.5;

    const midX = (sx + ex) * 0.5;
    const baseArc = (sy + ey) * 0.5 - 38;

    const palette = vetMode || field === "license_number" || field === "clinic_name"
      ? [
          { color: "#5eead4", glow: "rgba(94, 234, 212, 0.85)" },
          { color: "#f3d58c", glow: "rgba(243, 213, 140, 0.8)" },
        ]
      : [
          { color: "#f3d58c", glow: "rgba(243, 213, 140, 0.85)" },
          { color: "#e8784e", glow: "rgba(232, 120, 78, 0.8)" },
        ];

    // Add a delicate fading curved filament guide
    sys.filaments.push({
      sx,
      sy,
      cx: midX,
      cy: baseArc,
      ex,
      ey,
      born: now,
      life: 620,
      colorA: palette[0].color,
      colorB: palette[1].color,
    });

    const count = field === "role" ? 9 : 4;
    for (let i = 0; i < count; i++) {
      const swatch = palette[i % palette.length];
      sys.particles.push({
        sx: sx + (Math.random() - 0.5) * 10,
        sy: sy + (Math.random() - 0.5) * 14,
        cx: midX + (Math.random() - 0.5) * 56,
        cy: baseArc + (Math.random() - 0.5) * 68,
        ex: ex + (Math.random() - 0.5) * 18,
        ey: ey + (Math.random() - 0.5) * 10,
        start: now + i * 24,
        duration: 540 + Math.random() * 190,
        size: i === 0 ? 3.2 : 1.9 + Math.random() * 1.4,
        color: swatch.color,
        glow: swatch.glow,
        trail: [],
        isLead: i === 0,
        targetEl,
      });
    }

    spineRef.current?.classList.add("is-streaming");
    runParticleLoop();
  }

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    password_confirm: "",
    first_name: "",
    last_name: "",
    role: "PET_OWNER",
    phone_number: "",
    license_number: "",
    clinic_name: "",
  });

  function updateField(field, value, sourceEl) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (sourceEl && value !== formData[field]) {
      emitFieldParticles(field, sourceEl, field === "role" ? value : undefined);
    }
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setFieldErrors({});
    setShowPassword(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);

    try {
      if (mode === "login") {
        const data = await apiFetch("/auth/login/", {
          method: "POST",
          body: JSON.stringify({
            username: formData.username,
            password: formData.password,
          }),
        });
        setStoredAuth(data.tokens, data.user);
        onAuthSuccess(data.user);
      } else {
        const data = await apiFetch("/auth/register/", {
          method: "POST",
          body: JSON.stringify(formData),
        });
        setStoredAuth(data.tokens, data.user);
        onAuthSuccess(data.user);
      }
    } catch (err) {
      const fields = err.fields && typeof err.fields === "object" ? err.fields : {};
      const perField = {};
      const general = [];
      for (const [key, val] of Object.entries(fields)) {
        const text = [].concat(val).join(" ");
        if (FIELD_META[key]) perField[key] = text;
        else if (text) general.push(text);
      }
      setFieldErrors(perField);
      setError(general.join(" ") || (Object.keys(perField).length ? "" : err.message));
      requestAnimationFrame(() => alertRef.current?.focus());
    } finally {
      setLoading(false);
    }
  }

  const isVet = mode === "register" && formData.role === "VETERINARIAN";
  const fullName = [formData.first_name.trim(), formData.last_name.trim()].filter(Boolean).join(" ");
  const hasFieldErrorList = Object.entries(fieldErrors);
  const showErrorBanner = Boolean(error) || hasFieldErrorList.length > 0;
  const passwordsMatch =
    mode === "register" && formData.password_confirm.length > 0
      ? formData.password === formData.password_confirm
      : null;

  // Live registration completion counter for the account preview card
  const requiredChecks =
    mode === "register"
      ? [
          Boolean(formData.first_name.trim()),
          Boolean(formData.last_name.trim()),
          Boolean(formData.email.trim()),
          Boolean(formData.username.trim()),
          Boolean(formData.password && formData.password === formData.password_confirm),
          ...(isVet ? [Boolean(formData.license_number.trim())] : []),
        ]
      : [];
  const completedCount = requiredChecks.filter(Boolean).length;
  const totalRequired = requiredChecks.length;
  const completionPct = totalRequired ? Math.round((completedCount / totalRequired) * 100) : 0;

  const passwordStatusText =
    mode === "register"
      ? passwordsMatch === true
        ? "Matched & ready"
        : passwordsMatch === false
        ? "Mismatch"
        : formData.password.length >= 8
        ? "Entered"
        : formData.password.length > 0
        ? "Typing…"
        : "Not set"
      : formData.password.length > 0
      ? "Entered"
      : "Waiting";

  function renderFieldError(name) {
    if (!fieldErrors[name]) return null;
    return (
      <p className="ppa-field-err" id={`${FIELD_META[name].id}-error`}>
        {fieldErrors[name]}
      </p>
    );
  }

  return (
    <div className="ppa">
      <main ref={splitRef} className="ppa-split">
        <canvas ref={canvasRef} className="ppa-particle-canvas" aria-hidden="true" />

        {/* LEFT HALF: Full-Bleed Obsidian Forest Living Stage */}
        <aside className="ppa-stage">
          <div className="ppa-stage-bg" aria-hidden="true" />

          {/* Curved Passport Spine merging both halves (softly illuminates as particles stream across) */}
          <svg
            ref={spineRef}
            className={`ppa-seam-curve ${isVet ? "is-vet" : ""}`}
            viewBox="0 0 48 1000"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M48,0 L48,1000 L18,1000 C42,760 2,580 18,500 C34,420 2,240 18,0 Z"
              fill="var(--ppa-linen)"
            />
            <path
              className="ppa-spine-line"
              d="M18,1000 C42,760 2,580 18,500 C34,420 2,240 18,0"
              fill="none"
              strokeWidth="1.75"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className="ppa-brand-row ppa-stagger" style={{ "--ppa-delay": "30ms" }}>
            <span className="ppa-brand">
              <span className="ppa-brand-badge" aria-hidden="true">
                <PulseMark />
              </span>
              PetPulse
            </span>
            <span className="ppa-mono ppa-serial">PASSPORT · 2026</span>
          </div>

          <div className="ppa-stage-inner">
            <div key={`copy-${mode}-${isVet}`} className="ppa-stagger" style={{ "--ppa-delay": "75ms" }}>
              <p className="ppa-mono ppa-kicker">
                <span className="ppa-kicker-dot" aria-hidden="true" />
                {mode === "forgot"
                  ? "ACCOUNT RECOVERY"
                  : isVet
                  ? "CLINIC ACCESS · VETERINARIAN"
                  : mode === "register"
                  ? "NEW PET PASSPORT"
                  : "OWNER + CLINIC PORTAL"}
              </p>

              <h1>
                {mode === "forgot" ? (
                  <>
                    Regain access to your <em>living file</em>.
                  </>
                ) : mode === "login" ? (
                  <>
                    Welcome back to their <em>living chart</em>.
                  </>
                ) : isVet ? (
                  <>
                    Every patient’s timeline, <em>ready on arrival</em>.
                  </>
                ) : (
                  <>
                    Open your pet’s <em>living passport</em> today.
                  </>
                )}
              </h1>

              <p className="ppa-hero-sub">
                {isVet
                  ? "Review complete vaccine histories, lab panels, symptom notes, and issue prescriptions directly into the owner’s checklist."
                  : "Vaccines, weights, medications, and visit summaries—kept current together by you at home and your vet in the exam room."}
              </p>
            </div>

            {/* Live Account Credential Card (100% focused on the active auth flow) */}
            <div className="ppa-bento" aria-hidden="true">
              <div
                key={`preview-${mode}-${isVet}`}
                className={`ppa-preview-card is-sheen ppa-stagger ${isVet ? "is-vet" : ""}`}
                style={{ "--ppa-delay": "140ms" }}
              >
                {mode === "register" ? (
                  <>
                    <div className="ppa-preview-top">
                      <div>
                        <span className="ppa-mono ppa-preview-type">
                          {isVet ? "CLINIC CREDENTIAL" : "OWNER ACCOUNT"}
                        </span>
                        <div
                          ref={(el) => (targetsRef.current.name = el)}
                          className={`ppa-preview-name ${!fullName ? "is-placeholder" : ""}`}
                        >
                          {isVet
                            ? fullName
                              ? `Dr. ${fullName}`
                              : "Your full name"
                            : fullName || "Your full name"}
                        </div>
                        <div
                          ref={(el) => (targetsRef.current.meta = el)}
                          className="ppa-preview-meta"
                        >
                          {isVet
                            ? [
                                formData.clinic_name.trim() || "Clinic name",
                                formData.username.trim() ? `@${formData.username.trim()}` : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : formData.username.trim()
                            ? `@${formData.username.trim()}`
                            : "@username"}
                        </div>
                      </div>
                      <span ref={(el) => (targetsRef.current.seal = el)} className="ppa-seal">
                        {isVet ? "VET" : "OWNER"}
                      </span>
                    </div>

                    <dl className="ppa-preview-rows">
                      <div>
                        <dt>{isVet ? "LICENSE" : "ROLE"}</dt>
                        <dd
                          ref={(el) => (targetsRef.current.row1 = el)}
                          className={isVet && !formData.license_number.trim() ? "is-placeholder" : ""}
                        >
                          {isVet ? formData.license_number.trim() || "Required for vets" : "Pet owner"}
                        </dd>
                      </div>
                      <div>
                        <dt>EMAIL</dt>
                        <dd
                          ref={(el) => (targetsRef.current.row2 = el)}
                          className={!formData.email.trim() ? "is-placeholder" : ""}
                        >
                          {formData.email.trim() || "name@example.com"}
                        </dd>
                      </div>
                      <div>
                        <dt>PHONE</dt>
                        <dd
                          ref={(el) => (targetsRef.current.contact = el)}
                          className={!formData.phone_number.trim() ? "is-placeholder" : ""}
                        >
                          {formData.phone_number.trim() || "Optional"}
                        </dd>
                      </div>
                      <div>
                        <dt>PASSWORD</dt>
                        <dd
                          ref={(el) => (targetsRef.current.security = el)}
                          className={!formData.password ? "is-placeholder" : ""}
                        >
                          {passwordStatusText}
                        </dd>
                      </div>
                    </dl>

                    <div className="ppa-progress">
                      <div className="ppa-progress-head">
                        <span className="ppa-mono">ACCOUNT SETUP</span>
                        <span className="ppa-mono">
                          {completedCount} / {totalRequired} READY
                        </span>
                      </div>
                      <div className="ppa-progress-track">
                        <div
                          className={`ppa-progress-fill ${isVet ? "is-vet" : ""}`}
                          style={{ width: `${completionPct}%` }}
                        />
                      </div>
                    </div>
                  </>
                ) : mode === "forgot" ? (
                  <>
                    <div className="ppa-preview-top">
                      <div>
                        <span className="ppa-mono ppa-preview-type">PASSWORD RECOVERY</span>
                        <div className="ppa-preview-name">Reset your access</div>
                        <div className="ppa-preview-meta">One-time verification link</div>
                      </div>
                      <span className="ppa-seal">1 HR</span>
                    </div>
                    <dl className="ppa-preview-rows">
                      <div>
                        <dt>DELIVERY</dt>
                        <dd>Registered email</dd>
                      </div>
                      <div>
                        <dt>SECURITY</dt>
                        <dd>Single-use token</dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <>
                    <div className="ppa-preview-top">
                      <div>
                        <span className="ppa-mono ppa-preview-type">ACCOUNT PORTAL</span>
                        <div
                          ref={(el) => (targetsRef.current.name = el)}
                          className={`ppa-preview-name ${!formData.username.trim() ? "is-placeholder" : ""}`}
                        >
                          {formData.username.trim() || "Your PetPulse account"}
                        </div>
                        <div
                          ref={(el) => (targetsRef.current.meta = el)}
                          className="ppa-preview-meta"
                        >
                          Sign in as pet owner or veterinarian
                        </div>
                      </div>
                      <span ref={(el) => (targetsRef.current.seal = el)} className="ppa-seal">
                        ACCESS
                      </span>
                    </div>
                    <dl className="ppa-preview-rows">
                      <div>
                        <dt>SESSION</dt>
                        <dd ref={(el) => (targetsRef.current.row1 = el)}>Encrypted JWT</dd>
                      </div>
                      <div>
                        <dt>PASSWORD</dt>
                        <dd
                          ref={(el) => (targetsRef.current.security = el)}
                          className={!formData.password ? "is-placeholder" : ""}
                        >
                          {passwordStatusText}
                        </dd>
                      </div>
                    </dl>
                  </>
                )}
              </div>
            </div>
          </div>

          <ul className="ppa-telemetry ppa-stagger" style={{ "--ppa-delay": "310ms" }}>
            <li>
              <span className="ppa-telemetry-dot" aria-hidden="true" />
              Encrypted JWT sessions
            </li>
            <li>
              <span className="ppa-telemetry-dot" aria-hidden="true" />
              Role-scoped pet sharing
            </li>
            <li>
              <span className="ppa-telemetry-dot" aria-hidden="true" />
              Owner ↔ Clinic sync
            </li>
          </ul>
        </aside>

        {/* RIGHT HALF: Full-Bleed Warm Linen Form Studio */}
        <section className="ppa-studio" aria-label="Authentication">
          <div className="ppa-studio-top">
            {onBackToLanding ? (
              <button type="button" className="ppa-back-btn" onClick={onBackToLanding}>
                <IconArrowLeft />
                Back to home
              </button>
            ) : (
              <span />
            )}

            {mode !== "forgot" && (
              <div
                className={`ppa-mode-switch ${mode === "register" ? "is-register" : ""}`}
                role="group"
                aria-label="Authentication mode"
              >
                <span className="ppa-mode-thumb" aria-hidden="true" />
                <button
                  type="button"
                  className={`ppa-mode-btn ${mode === "login" ? "is-active" : ""}`}
                  aria-pressed={mode === "login"}
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={`ppa-mode-btn ${mode === "register" ? "is-active" : ""}`}
                  aria-pressed={mode === "register"}
                  onClick={() => switchMode("register")}
                >
                  Create account
                </button>
              </div>
            )}
          </div>

          <div className="ppa-studio-center">
            <div className="ppa-form-card">
              {mode === "forgot" ? (
                <ForgotPasswordForm
                  initialEmail={formData.username.includes("@") ? formData.username : ""}
                  onBack={() => switchMode("login")}
                />
              ) : (
                <div key={mode} className="ppa-panel-fade">
              <div className="ppa-form-head">
                <h2>{mode === "login" ? "Sign in" : "Create your account"}</h2>
                <p>
                  {mode === "login"
                    ? "Enter your username or email to open your dashboard."
                    : "Choose your role below—it takes under a minute."}
                </p>
              </div>

              {mode === "login" && notice && !showErrorBanner && (
                <div className="ppa-alert ppa-alert-ok" role="status">
                  <IconCheckCircle />
                  <span>{notice}</span>
                </div>
              )}

              {showErrorBanner && (
                <div ref={alertRef} className="ppa-alert ppa-alert-err" role="alert" tabIndex={-1}>
                  <IconAlert />
                  <div>
                    {error && <span>{error}</span>}
                    {hasFieldErrorList.length > 0 && (
                      <>
                        {!error && <strong>Please check the highlighted fields:</strong>}
                        <ul className="ppa-alert-list">
                          {hasFieldErrorList.map(([key, msg]) => (
                            <li key={key}>
                              <a href={`#${FIELD_META[key].id}`}>{FIELD_META[key].label}</a>: {msg}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              )}

              <form className="ppa-form" onSubmit={handleSubmit}>
                {mode === "register" && (
                  <>
                    <div className="ppa-role-group">
                      <span className="ppa-label" id="auth-role-label">
                        I am joining as
                      </span>
                      <div className="ppa-role-grid" role="group" aria-labelledby="auth-role-label">
                        <button
                          type="button"
                          className={`ppa-role-tile is-owner ${
                            formData.role === "PET_OWNER" ? "is-selected" : ""
                          }`}
                          aria-pressed={formData.role === "PET_OWNER"}
                          onClick={(e) => updateField("role", "PET_OWNER", e.currentTarget)}
                        >
                          <span className="ppa-role-icon" aria-hidden="true">
                            <IconPaw />
                          </span>
                          <span>
                            <strong>Pet owner</strong>
                            <span className="ppa-role-sub">בעל חיית מחמד</span>
                          </span>
                        </button>

                        <button
                          type="button"
                          className={`ppa-role-tile is-vet ${
                            formData.role === "VETERINARIAN" ? "is-selected" : ""
                          }`}
                          aria-pressed={formData.role === "VETERINARIAN"}
                          onClick={(e) => updateField("role", "VETERINARIAN", e.currentTarget)}
                        >
                          <span className="ppa-role-icon" aria-hidden="true">
                            <IconClinic />
                          </span>
                          <span>
                            <strong>Veterinarian</strong>
                            <span className="ppa-role-sub">וטרינר / צוות מרפאה</span>
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="ppa-row-2">
                      <div className="ppa-field">
                        <label className="ppa-label" htmlFor="auth-first-name">
                          First name
                        </label>
                        <input
                          id="auth-first-name"
                          className="ppa-input"
                          value={formData.first_name}
                          onChange={(e) => updateField("first_name", e.target.value, e.target)}
                          placeholder="Noa"
                          autoComplete="given-name"
                          aria-invalid={Boolean(fieldErrors.first_name)}
                          aria-describedby={fieldErrors.first_name ? "auth-first-name-error" : undefined}
                          required
                        />
                        {renderFieldError("first_name")}
                      </div>

                      <div className="ppa-field">
                        <label className="ppa-label" htmlFor="auth-last-name">
                          Last name
                        </label>
                        <input
                          id="auth-last-name"
                          className="ppa-input"
                          value={formData.last_name}
                          onChange={(e) => updateField("last_name", e.target.value, e.target)}
                          placeholder="Cohen"
                          autoComplete="family-name"
                          aria-invalid={Boolean(fieldErrors.last_name)}
                          aria-describedby={fieldErrors.last_name ? "auth-last-name-error" : undefined}
                          required
                        />
                        {renderFieldError("last_name")}
                      </div>
                    </div>

                    <div className="ppa-row-2">
                      <div className="ppa-field">
                        <label className="ppa-label" htmlFor="auth-email">
                          Email
                        </label>
                        <input
                          id="auth-email"
                          type="email"
                          className="ppa-input"
                          value={formData.email}
                          onChange={(e) => updateField("email", e.target.value, e.target)}
                          placeholder="name@example.com"
                          autoComplete="email"
                          aria-invalid={Boolean(fieldErrors.email)}
                          aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
                          required
                        />
                        {renderFieldError("email")}
                      </div>

                      <div className="ppa-field">
                        <label className="ppa-label" htmlFor="auth-phone">
                          Phone <span className="ppa-opt">(optional)</span>
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          className="ppa-input"
                          value={formData.phone_number}
                          onChange={(e) => updateField("phone_number", e.target.value, e.target)}
                          placeholder="054-000-0000"
                          autoComplete="tel"
                          aria-invalid={Boolean(fieldErrors.phone_number)}
                          aria-describedby={fieldErrors.phone_number ? "auth-phone-error" : undefined}
                        />
                        {renderFieldError("phone_number")}
                      </div>
                    </div>

                    {formData.role === "VETERINARIAN" && (
                      <div className="ppa-clinic-box ppa-panel-fade">
                        <span className="ppa-mono ppa-clinic-tag">VETERINARY CREDENTIALS</span>
                        <div className="ppa-row-2">
                          <div className="ppa-field">
                            <label className="ppa-label" htmlFor="auth-license">
                              Vet license number
                            </label>
                            <input
                              id="auth-license"
                              className="ppa-input"
                              value={formData.license_number}
                              onChange={(e) => updateField("license_number", e.target.value, e.target)}
                              placeholder="VET-IL-8842"
                              aria-invalid={Boolean(fieldErrors.license_number)}
                              aria-describedby={
                                fieldErrors.license_number ? "auth-license-error" : undefined
                              }
                              required
                            />
                            {renderFieldError("license_number")}
                          </div>

                          <div className="ppa-field">
                            <label className="ppa-label" htmlFor="auth-clinic">
                              Clinic name <span className="ppa-opt">(optional)</span>
                            </label>
                            <input
                              id="auth-clinic"
                              className="ppa-input"
                              value={formData.clinic_name}
                              onChange={(e) => updateField("clinic_name", e.target.value, e.target)}
                              placeholder="Central Vet Clinic"
                              autoComplete="organization"
                              aria-invalid={Boolean(fieldErrors.clinic_name)}
                              aria-describedby={
                                fieldErrors.clinic_name ? "auth-clinic-error" : undefined
                              }
                            />
                            {renderFieldError("clinic_name")}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="ppa-field">
                  <label className="ppa-label" htmlFor="auth-username">
                    {mode === "login" ? "Username or email" : "Username"}
                  </label>
                  <input
                    id="auth-username"
                    className="ppa-input"
                    value={formData.username}
                    onChange={(e) => updateField("username", e.target.value, e.target)}
                    placeholder={mode === "login" ? "Enter your username or email" : "Choose a username"}
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.username)}
                    aria-describedby={fieldErrors.username ? "auth-username-error" : undefined}
                    required
                  />
                  {renderFieldError("username")}
                </div>

                {mode === "login" ? (
                  <div className="ppa-field">
                    <div className="ppa-label-row">
                      <label className="ppa-label" htmlFor="auth-password">
                        Password
                      </label>
                      <button
                        type="button"
                        className="ppa-inline-link"
                        onClick={() => switchMode("forgot")}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="ppa-input-wrap">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        className="ppa-input ppa-input-has-btn"
                        value={formData.password}
                        onChange={(e) => updateField("password", e.target.value, e.target)}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
                        required
                      />
                      <button
                        type="button"
                        className="ppa-eye-btn"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        <IconEye open={showPassword} />
                      </button>
                    </div>
                    {renderFieldError("password")}
                  </div>
                ) : (
                  <div className="ppa-row-2">
                    <div className="ppa-field">
                      <label className="ppa-label" htmlFor="auth-password">
                        Password
                      </label>
                      <div className="ppa-input-wrap">
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          className="ppa-input ppa-input-has-btn"
                          value={formData.password}
                          onChange={(e) => updateField("password", e.target.value, e.target)}
                          placeholder="Create a password"
                          autoComplete="new-password"
                          aria-invalid={Boolean(fieldErrors.password)}
                          aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
                          required
                        />
                        <button
                          type="button"
                          className="ppa-eye-btn"
                          aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                          aria-pressed={showPassword}
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          <IconEye open={showPassword} />
                        </button>
                      </div>
                      {renderFieldError("password")}
                    </div>

                    <div className="ppa-field">
                      <label className="ppa-label" htmlFor="auth-password-confirm">
                        Confirm password
                      </label>
                      <input
                        id="auth-password-confirm"
                        type={showPassword ? "text" : "password"}
                        className="ppa-input"
                        value={formData.password_confirm}
                        onChange={(e) => updateField("password_confirm", e.target.value, e.target)}
                        placeholder="Repeat password"
                        autoComplete="new-password"
                        aria-invalid={Boolean(fieldErrors.password_confirm) || passwordsMatch === false}
                        aria-describedby={
                          fieldErrors.password_confirm ? "auth-password-confirm-error" : undefined
                        }
                        required
                      />
                      {renderFieldError("password_confirm")}
                      {!fieldErrors.password_confirm && passwordsMatch !== null && (
                        <p className={`ppa-match-hint ${passwordsMatch ? "is-ok" : "is-bad"}`}>
                          {passwordsMatch ? "Passwords match" : "Passwords do not match yet"}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className={`ppa-submit ${isVet ? "is-vet" : ""}`}
                  disabled={loading}
                >
                  {loading
                    ? mode === "login"
                      ? "Signing in…"
                      : "Creating account…"
                    : mode === "login"
                    ? "Sign in"
                    : isVet
                    ? "Create vet account"
                    : "Create free account"}
                  {!loading && <IconArrowRight />}
                </button>
              </form>

                <p className="ppa-foot-switch">
                  {mode === "login" ? (
                    <>
                      New to PetPulse?{" "}
                      <button type="button" onClick={() => switchMode("register")}>
                        Create a free account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button type="button" onClick={() => switchMode("login")}>
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </div>
            )}
            </div>
          </div>

          <footer className="ppa-studio-foot">
            <span>PetPulse · Smart Pet Health</span>
            <span className="ppa-mono">SCE 2026</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

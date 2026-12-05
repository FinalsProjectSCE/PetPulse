import React from "react";
import { PulseMark } from "../components/ThreeLayerShell";

/**
 * Purely presentational left obsidian-forest showcase panel for AuthPage.
 * Displays the curved passport spine, contextual headline, live credential card,
 * and registration setup progress meter.
 */
export default function AuthShowcase({
  mode,
  isVet,
  formData,
  passwordsMatch,
  spineRef,
  targetsRef,
}) {
  const fullName = [formData.first_name.trim(), formData.last_name.trim()].filter(Boolean).join(" ");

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

  return (
    <aside className="ppa-stage">
      <div className="ppa-stage-bg" aria-hidden="true" />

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
                    <div ref={(el) => (targetsRef.current.meta = el)} className="ppa-preview-meta">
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
                    <div ref={(el) => (targetsRef.current.meta = el)} className="ppa-preview-meta">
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
  );
}

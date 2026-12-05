import React, { useRef, useState } from "react";
import { apiFetch, setStoredAuth } from "../api";
import ForgotPasswordForm from "./ForgotPasswordForm";
import { PulseMark } from "./ThreeLayerShell";
import "./auth.css";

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

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
      <div className="ppa-ambient" aria-hidden="true" />

      <main className="ppa-frame">
        {/* LEFT: Obsidian Forest Living Passport Showcase */}
        <aside className="ppa-showcase">
          <div>
            <div className="ppa-brand-row ppa-stagger" style={{ "--ppa-delay": "30ms" }}>
              <span className="ppa-brand">
                <span className="ppa-brand-badge" aria-hidden="true">
                  <PulseMark />
                </span>
                PetPulse
              </span>
              <span className="ppa-mono ppa-serial">PASSPORT · 2026</span>
            </div>

            <div key={`copy-${mode}-${isVet}`} className="ppa-hero-copy ppa-stagger" style={{ "--ppa-delay": "80ms" }}>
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

            {/* Live Credential / Passport Preview Card */}
            <div
              key={`preview-${mode}-${isVet}`}
              className={`ppa-preview-card is-sheen ppa-stagger ${isVet ? "is-vet" : ""}`}
              style={{ "--ppa-delay": "150ms" }}
              aria-hidden="true"
            >
              {mode === "register" ? (
                <>
                  <div className="ppa-preview-top">
                    <div>
                      <span className="ppa-mono ppa-preview-type">
                        {isVet ? "CLINIC CREDENTIAL" : "OWNER PASSPORT"}
                      </span>
                      <div className="ppa-preview-name">
                        {isVet
                          ? fullName
                            ? `Dr. ${fullName}`
                            : "Dr. Noa Cohen"
                          : fullName || "Noa Cohen"}
                      </div>
                      <div className="ppa-preview-meta">
                        {isVet
                          ? formData.clinic_name.trim() || "Central Vet Clinic"
                          : formData.username.trim()
                          ? `@${formData.username.trim()}`
                          : "Ready to add your first pet"}
                      </div>
                    </div>
                    <span className="ppa-seal">{isVet ? "VET" : "OWNER"}</span>
                  </div>

                  <dl className="ppa-preview-rows">
                    <div>
                      <dt>{isVet ? "LICENSE" : "ROLE"}</dt>
                      <dd>{isVet ? formData.license_number.trim() || "VET-IL-8842" : "Pet owner"}</dd>
                    </div>
                    <div>
                      <dt>ACCESS</dt>
                      <dd>{isVet ? "Shared charts + Rx" : "Full pet records"}</dd>
                    </div>
                  </dl>
                </>
              ) : (
                <>
                  <div className="ppa-preview-top">
                    <div>
                      <span className="ppa-mono ppa-preview-type">SAMPLE LIVE RECORD</span>
                      <div className="ppa-preview-name">Milo</div>
                      <div className="ppa-preview-meta">Golden retriever · ID PP-4821</div>
                    </div>
                    <span className="ppa-seal">SYNCED</span>
                  </div>
                  <dl className="ppa-preview-rows">
                    <div>
                      <dt>NEXT VACCINE</dt>
                      <dd>Rabies · 14 days</dd>
                    </div>
                    <div>
                      <dt>CLINIC CHART</dt>
                      <dd>Dr. Alon Cohen</dd>
                    </div>
                  </dl>
                </>
              )}
            </div>
          </div>

          <ul className="ppa-trust-list ppa-stagger" style={{ "--ppa-delay": "220ms" }}>
            <li>
              <strong>Complete medical timeline</strong>
              Visits, vaccines, labs, and prescriptions in one order.
            </li>
            <li>
              <strong>Role-scoped sharing</strong>
              Owners control who views or edits each pet’s file.
            </li>
          </ul>
        </aside>

        {/* RIGHT: Crisp Tactile Form Sheet */}
        <section className="ppa-sheet" aria-label="Authentication">
          <div className="ppa-sheet-top">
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
                          onClick={() => updateField("role", "PET_OWNER")}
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
                          onClick={() => updateField("role", "VETERINARIAN")}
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
                          onChange={(e) => updateField("first_name", e.target.value)}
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
                          onChange={(e) => updateField("last_name", e.target.value)}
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
                          onChange={(e) => updateField("email", e.target.value)}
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
                          onChange={(e) => updateField("phone_number", e.target.value)}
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
                              onChange={(e) => updateField("license_number", e.target.value)}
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
                              onChange={(e) => updateField("clinic_name", e.target.value)}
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
                    onChange={(e) => updateField("username", e.target.value)}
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
                        onChange={(e) => updateField("password", e.target.value)}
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
                          onChange={(e) => updateField("password", e.target.value)}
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
                        onChange={(e) => updateField("password_confirm", e.target.value)}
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
        </section>
      </main>
    </div>
  );
}

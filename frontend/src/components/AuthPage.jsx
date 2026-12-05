import React, { useRef, useState } from "react";
import { apiFetch, setStoredAuth } from "../lib/api";
import ForgotPasswordForm from "./ForgotPasswordForm";
import AuthShowcase from "../ui/AuthShowcase";
import useAuthParticles from "../ui/useAuthParticles";
import {
  IconAlert,
  IconArrowLeft,
  IconArrowRight,
  IconCheckCircle,
  IconClinic,
  IconEye,
  IconPaw,
} from "../ui/Icons";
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

  const { splitRef, canvasRef, spineRef, targetsRef, emitFieldParticles } = useAuthParticles({
    mode,
    role: formData.role,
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
      const endpoint = mode === "login" ? "/auth/login/" : "/auth/register/";
      const payload =
        mode === "login"
          ? { username: formData.username, password: formData.password }
          : formData;
      const data = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(payload) });
      setStoredAuth(data.tokens, data.user);
      onAuthSuccess(data.user);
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
  const fieldErrorList = Object.entries(fieldErrors);
  const showErrorBanner = Boolean(error) || fieldErrorList.length > 0;
  const passwordsMatch =
    mode === "register" && formData.password_confirm.length > 0
      ? formData.password === formData.password_confirm
      : null;

  const renderFieldError = (name) =>
    fieldErrors[name] ? (
      <p className="ppa-field-err" id={`${FIELD_META[name].id}-error`}>
        {fieldErrors[name]}
      </p>
    ) : null;

  return (
    <div className="ppa">
      <main ref={splitRef} className="ppa-split">
        <canvas ref={canvasRef} className="ppa-particle-canvas" aria-hidden="true" />

        <AuthShowcase
          mode={mode}
          isVet={isVet}
          formData={formData}
          passwordsMatch={passwordsMatch}
          spineRef={spineRef}
          targetsRef={targetsRef}
        />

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
                        {fieldErrorList.length > 0 && (
                          <>
                            {!error && <strong>Please check the highlighted fields:</strong>}
                            <ul className="ppa-alert-list">
                              {fieldErrorList.map(([key, msg]) => (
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
                                <IconPaw size={17} />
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
                            <label className="ppa-label" htmlFor="auth-first-name">First name</label>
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
                            <label className="ppa-label" htmlFor="auth-last-name">Last name</label>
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
                            <label className="ppa-label" htmlFor="auth-email">Email</label>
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
                                <label className="ppa-label" htmlFor="auth-license">Vet license number</label>
                                <input
                                  id="auth-license"
                                  className="ppa-input"
                                  value={formData.license_number}
                                  onChange={(e) => updateField("license_number", e.target.value, e.target)}
                                  placeholder="VET-IL-8842"
                                  aria-invalid={Boolean(fieldErrors.license_number)}
                                  aria-describedby={fieldErrors.license_number ? "auth-license-error" : undefined}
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
                                  aria-describedby={fieldErrors.clinic_name ? "auth-clinic-error" : undefined}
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
                          <label className="ppa-label" htmlFor="auth-password">Password</label>
                          <button type="button" className="ppa-inline-link" onClick={() => switchMode("forgot")}>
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
                          <label className="ppa-label" htmlFor="auth-password">Password</label>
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
                          <label className="ppa-label" htmlFor="auth-password-confirm">Confirm password</label>
                          <input
                            id="auth-password-confirm"
                            type={showPassword ? "text" : "password"}
                            className="ppa-input"
                            value={formData.password_confirm}
                            onChange={(e) => updateField("password_confirm", e.target.value, e.target)}
                            placeholder="Repeat password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(fieldErrors.password_confirm) || passwordsMatch === false}
                            aria-describedby={fieldErrors.password_confirm ? "auth-password-confirm-error" : undefined}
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

                    <button type="submit" className={`ppa-submit ${isVet ? "is-vet" : ""}`} disabled={loading}>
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

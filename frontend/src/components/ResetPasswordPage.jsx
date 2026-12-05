import React, { useState } from "react";
import { apiFetch } from "../api";
import { PulseMark } from "./ThreeLayerShell";
import "./auth.css";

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

function IconAlert() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M10 6.5v4.2" />
      <circle cx="10" cy="13.8" r="0.6" fill="currentColor" />
    </svg>
  );
}

function IconArrowLeft() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 10H4" />
      <path d="M9 5l-5 5 5 5" />
    </svg>
  );
}

/** US-22 (AC4–AC6): set a new password from the emailed link (/reset-password?uid=…&token=…). */
export default function ResetPasswordPage({ uid, token, onDone, onRequestNewLink, onBackToSignIn }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      await apiFetch("/auth/password-reset/confirm/", {
        method: "POST",
        body: JSON.stringify({ uid, token, new_password: password, new_password_confirm: confirm }),
      });
      onDone();
    } catch (err) {
      const fields = err.fields || {};
      const known = fields.token || fields.new_password || fields.new_password_confirm;
      setErrors(known ? fields : { detail: err.message });
      setSaving(false);
    }
  }

  const linkError = errors.token?.[0];
  const fieldError = (name) =>
    errors[name] && (
      <p className="ppa-field-err" id={`${name}-error`}>
        {[].concat(errors[name]).join(" ")}
      </p>
    );

  return (
    <div className="ppa">
      <div className="ppa-ambient" aria-hidden="true" />
      <main className="ppa-frame ppa-frame-compact">
        <section className="ppa-sheet">
          <div className="ppa-sheet-top">
            <span className="ppa-brand ppa-brand-light">
              <span className="ppa-brand-badge" aria-hidden="true">
                <PulseMark />
              </span>
              PetPulse
            </span>
            <span className="ppa-mono" style={{ color: "var(--ppa-ink-2)" }}>
              PASSWORD RECOVERY
            </span>
          </div>

          <div className="ppa-form-head">
            <h2>Set a new password</h2>
            <p>Choose a strong password to secure your PetPulse passport.</p>
          </div>

          {linkError ? (
            <>
              <div className="ppa-alert ppa-alert-err" role="alert">
                <IconAlert />
                <span>{linkError}</span>
              </div>
              <button type="button" className="ppa-submit" onClick={onRequestNewLink}>
                Request a new link
              </button>
            </>
          ) : (
            <form className="ppa-form" onSubmit={handleSubmit}>
              {errors.detail && (
                <div className="ppa-alert ppa-alert-err" role="alert">
                  <IconAlert />
                  <span>{errors.detail}</span>
                </div>
              )}

              <div className="ppa-field">
                <label className="ppa-label" htmlFor="new-password">
                  New password
                </label>
                <div className="ppa-input-wrap">
                  <input
                    id="new-password"
                    type={showPw ? "text" : "password"}
                    className="ppa-input ppa-input-has-btn"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.new_password)}
                    aria-describedby={errors.new_password ? "new_password-error" : undefined}
                    required
                  />
                  <button
                    type="button"
                    className="ppa-eye-btn"
                    aria-label={showPw ? "Hide passwords" : "Show passwords"}
                    aria-pressed={showPw}
                    onClick={() => setShowPw((v) => !v)}
                  >
                    <IconEye open={showPw} />
                  </button>
                </div>
                {fieldError("new_password")}
              </div>

              <div className="ppa-field">
                <label className="ppa-label" htmlFor="new-password-confirm">
                  Confirm new password
                </label>
                <input
                  id="new-password-confirm"
                  type={showPw ? "text" : "password"}
                  className="ppa-input"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat new password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.new_password_confirm)}
                  aria-describedby={errors.new_password_confirm ? "new_password_confirm-error" : undefined}
                  required
                />
                {fieldError("new_password_confirm")}
              </div>

              <button type="submit" className="ppa-submit" disabled={saving}>
                {saving ? "Saving password…" : "Save new password"}
              </button>
            </form>
          )}

          <div className="ppa-foot-switch">
            <button type="button" className="ppa-back-btn" onClick={onBackToSignIn} style={{ margin: "0 auto" }}>
              <IconArrowLeft />
              Back to sign in
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

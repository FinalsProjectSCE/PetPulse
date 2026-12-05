import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { PulseMark } from "./ThreeLayerShell";
import { IconAlert, IconArrowLeft, IconEye } from "../ui/Icons";
import "../styles/auth.css";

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
    <div className="ppa ppa-centered">
      <div className="ppa-ambient" aria-hidden="true" />
      <main className="ppa-frame">
        <section className="ppa-sheet">
          <div className="ppa-sheet-top">
            <span className="ppa-brand ppa-brand-light">
              <span className="ppa-brand-badge" aria-hidden="true">
                <PulseMark />
              </span>
              PetPulse
            </span>
            <span className="ppa-mono ppa-recovery-tag">PASSWORD RECOVERY</span>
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
                <label className="ppa-label" htmlFor="new-password">New password</label>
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
                <label className="ppa-label" htmlFor="new-password-confirm">Confirm new password</label>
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
            <button type="button" className="ppa-back-btn ppa-back-center" onClick={onBackToSignIn}>
              <IconArrowLeft />
              Back to sign in
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

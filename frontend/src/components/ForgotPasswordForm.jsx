import React, { useState } from "react";
import { apiFetch } from "../api";

function IconCheckCircle() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M6.8 10.2l2.2 2.2 4.4-4.8" />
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

/** US-22 (AC1, AC2, AC6): ask for a password reset link by email. */
export default function ForgotPasswordForm({ initialEmail = "", onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const data = await apiFetch("/auth/password-reset/", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSent(data.detail);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="ppa-panel-fade">
      <div className="ppa-form-head">
        <h2>Reset your password</h2>
        <p>Enter the email you signed up with and we’ll send a one-time reset link.</p>
      </div>

      {sent ? (
        <div className="ppa-alert ppa-alert-ok" role="status">
          <IconCheckCircle />
          <span>{sent} The link works once and expires in 1 hour.</span>
        </div>
      ) : (
        <form className="ppa-form" onSubmit={handleSubmit}>
          {error && (
            <div className="ppa-alert ppa-alert-err" role="alert">
              <IconAlert />
              <span>{error}</span>
            </div>
          )}

          <div className="ppa-field">
            <label className="ppa-label" htmlFor="reset-email">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              className="ppa-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" className="ppa-submit" disabled={sending}>
            {sending ? "Sending link…" : "Send reset link"}
          </button>
        </form>
      )}

      <div className="ppa-foot-switch">
        <button type="button" className="ppa-back-btn" onClick={onBack} style={{ margin: "0 auto" }}>
          <IconArrowLeft />
          Back to sign in
        </button>
      </div>
    </div>
  );
}

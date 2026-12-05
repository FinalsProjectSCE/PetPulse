import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { IconAlert, IconArrowLeft, IconCheckCircle } from "../ui/Icons";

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
        <button type="button" className="ppa-back-btn ppa-back-center" onClick={onBack}>
          <IconArrowLeft />
          Back to sign in
        </button>
      </div>
    </div>
  );
}

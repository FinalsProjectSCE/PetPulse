import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { PasswordInput, PasswordRuleChecklist } from "../ui/AccountCards";
import { IconAlert, IconCheckCircle, IconLock } from "../ui/Icons";
import "../styles/account.css";

/**
 * Security & Password card inside Account Settings (US-23 AC1–AC4).
 * Shared by OwnerDashboard and VetDashboard.
 */
export default function ChangePasswordCard({ role }) {
  const [formData, setFormData] = useState({
    current_password: "",
    new_password: "",
    new_password_confirm: "",
  });
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const isVet = role === "VETERINARIAN";

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    try {
      await apiFetch("/auth/change-password/", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      setFormData({
        current_password: "",
        new_password: "",
        new_password_confirm: "",
      });
      setSuccessMsg("Password changed. Use the new one next time you sign in.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="ppu-card" aria-labelledby="ppu-pw-heading">
      <div className="ppu-card-accent is-security" aria-hidden="true" />

      <div className="ppu-section-head">
        <span className="ppu-section-icon" aria-hidden="true">
          <IconLock />
        </span>
        <div>
          <h2 id="ppu-pw-heading" className="ppu-section-title">Change password</h2>
          <p className="ppu-section-desc">
            Use at least 8 characters. Avoid common passwords and passwords made only of numbers.
          </p>
        </div>
      </div>

      {error && (
        <div className="ppu-alert is-err" role="alert">
          <IconAlert />
          <span>{error}</span>
        </div>
      )}

      <div role="status">
        {successMsg && (
          <div className="ppu-alert is-ok">
            <IconCheckCircle />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      <form className="ppu-form" onSubmit={handleSubmit}>
        <PasswordInput
          id="cp-current"
          label="Current password"
          value={formData.current_password}
          onChange={(e) => updateField("current_password", e.target.value)}
          placeholder="Enter current password"
          autoComplete="current-password"
          required
        />

        <div className="ppu-form-grid">
          <PasswordInput
            id="cp-new"
            label="New password"
            value={formData.new_password}
            onChange={(e) => updateField("new_password", e.target.value)}
            placeholder="Enter new password"
            autoComplete="new-password"
            required
          />

          <PasswordInput
            id="cp-confirm"
            label="Confirm new password"
            value={formData.new_password_confirm}
            onChange={(e) => updateField("new_password_confirm", e.target.value)}
            placeholder="Confirm new password"
            autoComplete="new-password"
            required
          />
        </div>

        <PasswordRuleChecklist
          newPassword={formData.new_password}
          confirmPassword={formData.new_password_confirm}
        />

        <div className="ppu-actions">
          <button type="submit" className={`ppu-btn-primary ${isVet ? "is-vet" : ""}`} disabled={loading}>
            {loading ? "Changing password…" : "Change password"}
          </button>
        </div>
      </form>
    </section>
  );
}

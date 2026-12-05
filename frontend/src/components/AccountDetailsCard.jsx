import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { changedFields, clearError, editableFields, formFrom, needsPassword } from "../lib/account";
import { AccountIdentityBanner, PasswordInput } from "../ui/AccountCards";
import { IconAlert, IconCheckCircle } from "../ui/Icons";
import "../styles/account.css";

const LABELS = {
  first_name: "First name",
  last_name: "Last name",
  email: "Email",
  phone_number: "Phone (optional)",
  license_number: "License number",
  clinic_name: "Clinic (optional)",
};

const INPUT = {
  email: { type: "email", autoComplete: "email", maxLength: 254 },
  phone_number: { type: "tel", autoComplete: "tel", maxLength: 20 },
  first_name: { autoComplete: "given-name", maxLength: 150 },
  last_name: { autoComplete: "family-name", maxLength: 150 },
  license_number: { maxLength: 64 },
  clinic_name: { maxLength: 150 },
};

/** The details shown in view mode, as [label, value, isMuted] tuples. */
function shownDetails(user) {
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
  const rows = [
    ["Name", fullName || "Not provided", !fullName],
    ["Username", `@${user.username}`, false],
    ["Email", user.email, false],
    ["Phone", user.phone_number || "Not provided", !user.phone_number],
  ];
  if (user.role === "VETERINARIAN") {
    rows.push(
      ["License number", user.license_number || "—", !user.license_number],
      ["Clinic", user.clinic_name || "Not specified", !user.clinic_name]
    );
  }
  return rows;
}

/** PET-20 (US-20): view and edit your own account details. Owners and vets share it. */
export default function AccountDetailsCard({ user, onUserChanged }) {
  const [form, setForm] = useState(null); // null = view mode
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const editButtonRef = useRef(null);
  const firstInputRef = useRef(null);
  const editing = form !== null;
  const wasEditing = useRef(false);
  const isVet = user.role === "VETERINARIAN";

  // Keyboard and screen-reader users keep their place: the form starts at its first field,
  // and after Save or Cancel focus goes back to "Edit details" instead of being lost.
  useEffect(() => {
    if (editing) firstInputRef.current?.focus();
    else if (wasEditing.current) editButtonRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  function startEditing() {
    setForm(formFrom(user)); // always from the saved values, so Cancel throws edits away
    setPassword("");
    setErrors({});
    setError("");
    setSaved(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const changes = changedFields(user, form);
    if (Object.keys(changes).length === 0) return setForm(null);
    if (needsPassword(user, form)) changes.current_password = password;

    setSaving(true);
    setErrors({});
    setError("");
    try {
      const updated = await apiFetch("/auth/me/", { method: "PATCH", body: JSON.stringify(changes) });
      onUserChanged(updated);
      setForm(null);
      setSaved(true);
    } catch (err) {
      const fields = err.fields || {};
      setErrors(fields);
      // Messages that belong to no field on screen go above the form.
      const shown = [...editableFields(user), "current_password"];
      if (!Object.keys(fields).some((field) => shown.includes(field))) setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const fieldError = (name) =>
    errors[name] && <p className="ppu-field-error" id={`account-${name}-error`}>{[].concat(errors[name]).join(" ")}</p>;

  const inputProps = (name) => ({
    id: `account-${name}`,
    className: "ppu-input",
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `account-${name}-error` : undefined,
  });

  return (
    <section className="ppu-card" aria-label="Account details">
      <div className={`ppu-card-accent ${isVet ? "is-vet" : ""}`} aria-hidden="true" />

      <AccountIdentityBanner
        user={user}
        editing={editing}
        onEdit={startEditing}
        editButtonRef={editButtonRef}
      />

      {/* Always present, so screen readers announce the message when it appears inside. */}
      <div role="status">
        {saved && (
          <div className="ppu-alert is-ok">
            <IconCheckCircle />
            <span>Details saved.</span>
          </div>
        )}
      </div>

      {!editing ? (
        <div className="ppu-detail-grid">
          {shownDetails(user).map(([label, value, isMuted]) => (
            <div key={label} className="ppu-detail-tile">
              <span className="ppu-detail-label">{label}</span>
              <strong className={`ppu-detail-value ${isMuted ? "is-muted" : ""}`}>{value}</strong>
            </div>
          ))}
        </div>
      ) : (
        <form className="ppu-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="ppu-alert is-err" role="alert">
              <IconAlert />
              <span>{error}</span>
            </div>
          )}

          <div className="ppu-form-grid">
            {editableFields(user).map((name, i) => (
              <div key={name} className="ppu-field">
                <label className="ppu-label" htmlFor={`account-${name}`}>
                  {LABELS[name]}
                </label>
                <input
                  {...inputProps(name)}
                  {...INPUT[name]}
                  value={form[name]}
                  ref={i === 0 ? firstInputRef : undefined}
                  onChange={(e) => {
                    setForm({ ...form, [name]: e.target.value });
                    setErrors((prev) => clearError(prev, name));
                  }}
                  required={name === "email" || name === "license_number"}
                />
                {fieldError(name)}
              </div>
            ))}
          </div>

          {needsPassword(user, form) && (
            <div className="ppu-email-verify">
              <PasswordInput
                id="account-current_password"
                label="Current password"
                hint="Needed to change your email, because password reset links go to it."
                value={password}
                autoComplete="current-password"
                placeholder="Enter your current password"
                ariaInvalid={Boolean(errors.current_password)}
                errorId={errors.current_password ? "account-current_password-error" : undefined}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => clearError(prev, "current_password"));
                }}
              />
              {fieldError("current_password")}
            </div>
          )}

          <p className="ppu-hint">Your username @{user.username} is permanent and can’t be changed.</p>

          <div className="ppu-actions">
            <button type="submit" className={`ppu-btn-primary ${isVet ? "is-vet" : ""}`} disabled={saving}>
              {saving ? "Saving…" : "Save details"}
            </button>
            <button type="button" className="ppu-btn-outline" onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

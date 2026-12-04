import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import { changedFields, clearError, editableFields, formFrom, needsPassword } from "../account";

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

/** The details shown in view mode, as [label, value] pairs. */
function shownDetails(user) {
  const rows = [
    ["Name", [user.first_name, user.last_name].filter(Boolean).join(" ") || "Not provided"],
    ["Username", `@${user.username}`],
    ["Email", user.email],
    ["Phone", user.phone_number || "Not provided"],
  ];
  if (user.role === "VETERINARIAN") {
    rows.push(["License number", user.license_number || "—"], ["Clinic", user.clinic_name || "Not specified"]);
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
    errors[name] && <p className="field-error" id={`account-${name}-error`}>{[].concat(errors[name]).join(" ")}</p>;

  // `hint` is the id of help text the screen reader should read with the input, as well as any error.
  const inputProps = (name, hint) => ({
    id: `account-${name}`,
    className: "layer-3-input",
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": [hint, errors[name] && `account-${name}-error`].filter(Boolean).join(" ") || undefined,
  });

  return (
    <div className="layer-3-card">
      <h2 className="welcome-heading">Your details</h2>
      {/* Always present, so screen readers announce the message when it appears inside. */}
      <div role="status">{saved && <div className="success-alert-3d">Details saved.</div>}</div>

      {!editing ? (
        <>
          <div className="user-info-grid">
            {shownDetails(user).map(([label, value]) => (
              <div key={label} className="info-pill">
                <span className="info-label">{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div className="form-actions">
            <button type="button" className="btn-line" onClick={startEditing} ref={editButtonRef}>
              Edit details
            </button>
          </div>
        </>
      ) : (
        <form className="account-form" onSubmit={handleSubmit} noValidate>
          {error && <div className="error-alert" role="alert">{error}</div>}

          {editableFields(user).map((name, i) => (
            <div key={name}>
              <label htmlFor={`account-${name}`}>{LABELS[name]}</label>
              <input {...inputProps(name)} {...INPUT[name]} value={form[name]} ref={i === 0 ? firstInputRef : undefined}
                onChange={(e) => {
                  setForm({ ...form, [name]: e.target.value });
                  setErrors((prev) => clearError(prev, name));
                }}
                required={name === "email" || name === "license_number"} />
              {fieldError(name)}
            </div>
          ))}

          {needsPassword(user, form) && (
            <div>
              <label htmlFor="account-current_password">Current password</label>
              <p className="field-hint" id="account-password-hint">
                Needed to change your email, because password reset links go to it.
              </p>
              <input {...inputProps("current_password", "account-password-hint")} type="password"
                autoComplete="current-password" value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => clearError(prev, "current_password"));
                }} />
              {fieldError("current_password")}
            </div>
          )}

          <p className="field-hint">Your username @{user.username} can’t be changed.</p>

          <div className="form-actions">
            <button type="submit" className="btn-3d btn-inline" disabled={saving}>
              {saving ? "Saving…" : "Save details"}
            </button>
            <button type="button" className="btn-line" onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

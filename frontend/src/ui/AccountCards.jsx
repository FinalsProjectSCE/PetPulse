import React, { useState } from "react";
import { IconCheck, IconEdit, IconEye } from "./Icons";

/** Top-level header for the Account Settings tab (shared by OwnerDashboard and VetDashboard). */
export function AccountSettingsHeader({ role }) {
  const isVet = role === "VETERINARIAN";
  return (
    <header className="ppu-page-header">
      <span className={`ppu-eyebrow ${isVet ? "is-vet" : "is-owner"}`}>ACCOUNT &amp; SECURITY</span>
      <h1 className="ppu-page-title">Account settings</h1>
      <p className="ppu-page-sub">
        {isVet
          ? "Manage your clinic identity, contact details, and sign-in security."
          : "Keep your passport holder profile, contact info, and password up to date."}
      </p>
    </header>
  );
}

/** Member passport identity banner rendered at the top of AccountDetailsCard. */
export function AccountIdentityBanner({ user, editing, onEdit, editButtonRef }) {
  const isVet = user.role === "VETERINARIAN";
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;
  const displayName = isVet && user.last_name && !/^dr\.?\s/i.test(fullName) ? `Dr. ${fullName}` : fullName;
  const initials = (
    (user.first_name?.[0] || "") + (user.last_name?.[0] || "") ||
    user.username?.slice(0, 2) ||
    "U"
  ).toUpperCase();

  return (
    <div className={`ppu-identity ${isVet ? "is-vet" : "is-owner"}`}>
      <div className="ppu-identity-main">
        <span className={`ppu-avatar ${isVet ? "is-vet" : "is-owner"}`} aria-hidden="true">
          {initials}
        </span>
        <div className="ppu-identity-info">
          <div className="ppu-identity-badges">
            <span className={`ppu-role-pill ${isVet ? "is-vet" : "is-owner"}`}>
              {isVet ? "Veterinarian" : "Pet owner"}
            </span>
            <span className="ppu-handle">@{user.username}</span>
          </div>
          <h2 className="ppu-identity-name">{displayName}</h2>
          <span className="ppu-identity-email">{user.email}</span>
        </div>
      </div>

      {!editing && (
        <button
          type="button"
          className="ppu-btn-outline"
          onClick={onEdit}
          ref={editButtonRef}
        >
          <IconEdit />
          Edit details
        </button>
      )}
    </div>
  );
}

/** Accessible password field with integrated show/hide toggle button. */
export function PasswordInput({ id, label, value, onChange, placeholder, autoComplete, required, hint, errorId, ariaInvalid }) {
  const [visible, setVisible] = useState(false);
  const describedBy = [hint && `${id}-hint`, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="ppu-field">
      <label className="ppu-label" htmlFor={id}>
        {label}
      </label>
      {hint && (
        <p className="ppu-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <div className="ppu-pw-wrap">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="ppu-input"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={ariaInvalid || undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="ppu-pw-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          <IconEye open={visible} />
        </button>
      </div>
    </div>
  );
}

/** Real-time visual checklist for the new password inside ChangePasswordCard. */
export function PasswordRuleChecklist({ newPassword, confirmPassword }) {
  const hasMinLen = newPassword.length >= 8;
  const notAllNumeric = newPassword.length > 0 && !/^\d+$/.test(newPassword);
  const matches = confirmPassword.length > 0 && newPassword === confirmPassword;
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <ul className="ppu-pw-rules" aria-label="Password requirements">
      <li className={hasMinLen ? "is-ok" : ""}>
        <span className="ppu-pw-dot" aria-hidden="true">
          {hasMinLen && <IconCheck />}
        </span>
        At least 8 characters
      </li>
      <li className={notAllNumeric ? "is-ok" : ""}>
        <span className="ppu-pw-dot" aria-hidden="true">
          {notAllNumeric && <IconCheck />}
        </span>
        Not numbers only
      </li>
      <li className={matches ? "is-ok" : mismatch ? "is-err" : ""}>
        <span className="ppu-pw-dot" aria-hidden="true">
          {matches && <IconCheck />}
        </span>
        {mismatch ? "Passwords do not match" : "Passwords match"}
      </li>
    </ul>
  );
}

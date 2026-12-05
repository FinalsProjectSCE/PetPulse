import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { LEVELS, personLabel, roleLabel } from "../lib/sharing";

/** First message the server gave for one field, e.g. err.fields.email → "No PetPulse account uses this email." */
function fieldError(err, field) {
  const messages = err.fields?.[field];
  return Array.isArray(messages) ? messages[0] : messages || "";
}

/**
 * PET-16 / PET-21: share this pet with one person (a vet, family member or caregiver). The owner types their email,
 * sees who it is, picks a level and confirms. There is no search: only an exact email finds someone.
 */
export default function ShareForm({ pet, onShared, onCancel }) {
  const [email, setEmail] = useState("");
  const [person, setPerson] = useState(null); // the account found, shown for confirmation
  const [level, setLevel] = useState("VIEW");
  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/pets/${pet.id}/access/`;

  function changeEmail(e) {
    setEmail(e.target.value);
    setPerson(null); // a different email must be found again before sharing
    setEmailError("");
  }

  async function handleFind(e) {
    e.preventDefault();
    setError("");
    setEmailError("");
    setBusy(true);
    try {
      setPerson(await apiFetch(`${base}lookup/?email=${encodeURIComponent(email.trim())}`));
    } catch (err) {
      fieldError(err, "email") ? setEmailError(fieldError(err, "email")) : setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleShare() {
    setError("");
    setBusy(true);
    try {
      const row = await apiFetch(base, { method: "POST", body: JSON.stringify({ email: email.trim(), level }) });
      onShared(row);
    } catch (err) {
      if (fieldError(err, "email")) {
        setEmailError(fieldError(err, "email"));
        setPerson(null);
      } else {
        setError(err.message);
      }
      setBusy(false);
    }
  }

  return (
    <form className="med-form" onSubmit={handleFind}>
      <h4 className="med-form-title">Share {pet.name}</h4>
      {error && <div className="error-alert" role="alert">{error}</div>}

      <label htmlFor="access-email">Their email</label>
      <div className="access-find">
        <input id="access-email" type="email" className="layer-3-input" value={email} onChange={changeEmail}
          autoComplete="off" required aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "access-email-error" : person ? undefined : "access-email-hint"} />
        <button type="submit" className="btn-line" disabled={busy || !email.trim()}>
          {busy && !person ? "Finding…" : "Find"}
        </button>
      </div>
      {emailError ? (
        <p id="access-email-error" className="field-error" role="alert">{emailError}</p>
      ) : (
        !person && (
          <p id="access-email-hint" className="field-hint">
            The email they use on PetPulse: your vet, clinic, a family member or a pet sitter.
          </p>
        )
      )}

      {person && (
        <>
          <p className="access-found" role="status">✓ {personLabel(person)} · {roleLabel(person.role)}</p>
          <fieldset className="med-times">
            <legend>Access</legend>
            {LEVELS.map((option) => (
              <label key={option.value} className="access-level">
                <input type="radio" name="access-level" value={option.value}
                  checked={level === option.value} onChange={() => setLevel(option.value)} />
                {option.label}
              </label>
            ))}
          </fieldset>
        </>
      )}

      <div className="form-actions">
        {person && (
          <button type="button" className="btn-3d btn-inline" onClick={handleShare} disabled={busy}>
            {busy ? "Sharing…" : "Share"}
          </button>
        )}
        <button type="button" className="btn-line" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

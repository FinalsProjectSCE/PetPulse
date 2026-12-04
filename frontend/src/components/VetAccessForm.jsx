import React, { useState } from "react";
import { apiFetch } from "../api";
import { LEVELS, vetLabel } from "../vetAccess";

/** First message the server gave for one field, e.g. err.fields.email → "No veterinarian account uses this email." */
function fieldError(err, field) {
  const messages = err.fields?.[field];
  return Array.isArray(messages) ? messages[0] : messages || "";
}

/**
 * PET-16: give one vet access to this pet. The owner types the vet's email, sees who it is (name and clinic),
 * picks a level and confirms. There is no search: only an exact email finds a vet.
 */
export default function VetAccessForm({ pet, onGranted, onCancel }) {
  const [email, setEmail] = useState("");
  const [vet, setVet] = useState(null); // the found vet, shown for confirmation
  const [level, setLevel] = useState("VIEW");
  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/pets/${pet.id}/access/`;

  function changeEmail(e) {
    setEmail(e.target.value);
    setVet(null); // a different email must be found again before granting
    setEmailError("");
  }

  async function handleFind(e) {
    e.preventDefault();
    setError("");
    setEmailError("");
    setBusy(true);
    try {
      setVet(await apiFetch(`${base}lookup/?email=${encodeURIComponent(email.trim())}`));
    } catch (err) {
      fieldError(err, "email") ? setEmailError(fieldError(err, "email")) : setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGrant() {
    setError("");
    setBusy(true);
    try {
      const row = await apiFetch(base, { method: "POST", body: JSON.stringify({ email: email.trim(), level }) });
      onGranted(row);
    } catch (err) {
      if (fieldError(err, "email")) {
        setEmailError(fieldError(err, "email"));
        setVet(null);
      } else {
        setError(err.message);
      }
      setBusy(false);
    }
  }

  return (
    <form className="med-form" onSubmit={handleFind}>
      <h4 className="med-form-title">Give a vet access to {pet.name}</h4>
      {error && <div className="error-alert" role="alert">{error}</div>}

      <label htmlFor="access-email">Vet’s email</label>
      <div className="access-find">
        <input id="access-email" type="email" className="layer-3-input" value={email} onChange={changeEmail}
          autoComplete="off" required aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "access-email-error" : vet ? undefined : "access-email-hint"} />
        <button type="submit" className="btn-line" disabled={busy || !email.trim()}>
          {busy && !vet ? "Finding…" : "Find"}
        </button>
      </div>
      {emailError ? (
        <p id="access-email-error" className="field-error" role="alert">{emailError}</p>
      ) : (
        !vet && <p id="access-email-hint" className="field-hint">Ask your vet or clinic for the email they use on PetPulse.</p>
      )}

      {vet && (
        <>
          <p className="access-found" role="status">✓ {vetLabel(vet)}</p>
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
        {vet && (
          <button type="button" className="btn-3d btn-inline" onClick={handleGrant} disabled={busy}>
            {busy ? "Giving access…" : "Give access"}
          </button>
        )}
        <button type="button" className="btn-line" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

// PET-20 (US-20): pure helpers for the account details form. Tested in account.test.js.

const COMMON = ["first_name", "last_name", "email", "phone_number"];
const VET_ONLY = ["license_number", "clinic_name"];

/** The fields this user may edit: vets also have their license number and clinic. */
export function editableFields(user) {
  return user.role === "VETERINARIAN" ? [...COMMON, ...VET_ONLY] : COMMON;
}

/** The edit form's starting values, taken from the saved user ("" for missing values). */
export function formFrom(user) {
  return Object.fromEntries(editableFields(user).map((field) => [field, user[field] ?? ""]));
}

/** Only what the user actually changed, trimmed — so an untouched email never asks for the password. */
export function changedFields(user, form) {
  return Object.fromEntries(
    editableFields(user)
      .map((field) => [field, form[field].trim()])
      .filter(([field, value]) => value !== (user[field] ?? ""))
  );
}

/** Changing the email (letter case included) needs the current password, as the server checks. */
export function needsPassword(user, form) {
  return form.email.trim() !== user.email;
}

/** The errors without this field's message, once the user edits it (the same object if there was none). */
export function clearError(errors, field) {
  if (!(field in errors)) return errors;
  const { [field]: _cleared, ...rest } = errors;
  return rest;
}

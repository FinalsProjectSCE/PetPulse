import { test } from "node:test";
import assert from "node:assert/strict";
import { changedFields, clearError, editableFields, formFrom, needsPassword } from "../lib/account.js";

const owner = { role: "PET_OWNER", first_name: "Noa", last_name: "", email: "noa@example.com", phone_number: null };
const vet = { ...owner, role: "VETERINARIAN", license_number: "VET-123", clinic_name: "" };

test("owners edit name, email and phone; vets also license and clinic", () => {
  assert.deepEqual(editableFields(owner), ["first_name", "last_name", "email", "phone_number"]);
  assert.deepEqual(editableFields(vet), ["first_name", "last_name", "email", "phone_number", "license_number", "clinic_name"]);
});

test("the form starts from the user, with empty strings for missing values", () => {
  assert.deepEqual(formFrom(owner), { first_name: "Noa", last_name: "", email: "noa@example.com", phone_number: "" });
});

test("only changed fields are sent, trimmed", () => {
  const form = { ...formFrom(vet), first_name: " Noa ", clinic_name: " Haifa Vet ", phone_number: "050 123 4567" };
  assert.deepEqual(changedFields(vet, form), { clinic_name: "Haifa Vet", phone_number: "050 123 4567" });
  assert.deepEqual(changedFields(owner, formFrom(owner)), {});
});

test("the current password is needed only when the email changes, letter case included", () => {
  assert.equal(needsPassword(owner, { ...formFrom(owner), email: " noa@example.com " }), false);
  assert.equal(needsPassword(owner, { ...formFrom(owner), email: "NOA@example.com" }), true);
  assert.equal(needsPassword(owner, { ...formFrom(owner), email: "noa.new@example.com" }), true);
});

test("typing in a field clears only that field's error", () => {
  const errors = { email: ["Another account already uses this email."], phone_number: ["Enter a valid phone number."] };
  assert.deepEqual(clearError(errors, "email"), { phone_number: ["Enter a valid phone number."] });
  assert.equal(clearError(errors, "last_name"), errors); // nothing to clear: same object, no re-render
});

// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { LEVELS, canEdit, canRecordCare, isOwner, levelLabel, personLabel, roleLabel, sharedBy, splitPets, canChange, sectionLinkLabel } from "../lib/sharing.js";

test("three access levels, from least to most", () => {
  assert.deepEqual(LEVELS.map((l) => l.value), ["VIEW", "RECORD", "EDIT"]);
});

test("each level has a plain label", () => {
  assert.equal(levelLabel("VIEW"), "Can view");
  assert.equal(levelLabel("RECORD"), "Can view and record care");
  assert.equal(levelLabel("EDIT"), "Can view and edit");
  assert.equal(levelLabel("OWNER"), "OWNER"); // unknown values are shown as they are
});

test("a person is shown with their clinic when they have one", () => {
  assert.equal(personLabel({ person_name: "Dr. David Cohen", clinic_name: "Haifa Vet Center" }), "Dr. David Cohen · Haifa Vet Center");
  assert.equal(personLabel({ person_name: "Dana Levi", clinic_name: "" }), "Dana Levi");
});

test("roles read as Vet or Family & caregivers", () => {
  assert.equal(roleLabel("VETERINARIAN"), "Vet");
  assert.equal(roleLabel("PET_OWNER"), "Family & caregivers");
});

test("what each level may do on a pet", () => {
  const rules = (my_access) => {
    const pet = { my_access };
    return [isOwner(pet), canEdit(pet), canRecordCare(pet)];
  };
  assert.deepEqual(rules("OWNER"), [true, true, true]);
  assert.deepEqual(rules("EDIT"), [false, true, true]);
  assert.deepEqual(rules("RECORD"), [false, false, true]);
  assert.deepEqual(rules("VIEW"), [false, false, false]);
});

test("a shared pet says whose it is", () => {
  assert.equal(sharedBy({ owner_name: "Noa Mizrahi" }), "Shared by Noa Mizrahi");
});

test("the dashboard splits my pets from pets shared with me, keeping their order", () => {
  const pets = [{ id: 1, my_access: "OWNER" }, { id: 2, my_access: "RECORD" }, { id: 3, my_access: "OWNER" }];
  const { mine, shared } = splitPets(pets);
  assert.deepEqual(mine.map((p) => p.id), [1, 3]);
  assert.deepEqual(shared.map((p) => p.id), [2]);
  assert.deepEqual(splitPets(null), { mine: [], shared: [] }); // still loading
});

test("medicines and reminders: the owner changes any, others with edit access only their own", () => {
  assert.equal(canChange({ my_access: "OWNER" }, { mine: false }), true);
  assert.equal(canChange({ my_access: "EDIT" }, { mine: true }), true);
  assert.equal(canChange({ my_access: "EDIT" }, { mine: false }), false);
  assert.equal(canChange({ my_access: "RECORD" }, { mine: true }), false); // lost edit access: own items are locked too
});

test("the medical file's link only says Edit when the person can edit", () => {
  assert.equal(sectionLinkLabel({ my_access: "OWNER" }, "Medications"), "Edit in Medications");
  assert.equal(sectionLinkLabel({ my_access: "EDIT" }, "Medications"), "Edit in Medications");
  assert.equal(sectionLinkLabel({ my_access: "RECORD" }, "Medications"), "Open in Medications");
  assert.equal(sectionLinkLabel({ my_access: "VIEW" }, "Weight"), "Open in Weight");
});

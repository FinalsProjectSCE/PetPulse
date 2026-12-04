// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { LEVELS, levelLabel, vetLabel } from "./vetAccess.js";

test("two access levels, view first", () => {
  assert.deepEqual(LEVELS.map((l) => l.value), ["VIEW", "EDIT"]);
});

test("each level has a plain label", () => {
  assert.equal(levelLabel("VIEW"), "Can view");
  assert.equal(levelLabel("EDIT"), "Can view and edit");
  assert.equal(levelLabel("OWNER"), "OWNER"); // unknown values are shown as they are
});

test("a vet is shown with their clinic when they have one", () => {
  assert.equal(vetLabel({ vet_name: "Dr. David Cohen", clinic_name: "Haifa Vet Center" }), "Dr. David Cohen · Haifa Vet Center");
  assert.equal(vetLabel({ vet_name: "Dr. Maya Levi", clinic_name: "" }), "Dr. Maya Levi");
});

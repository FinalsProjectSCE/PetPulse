// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { careLine, medLine, symptomLine } from "../lib/glance.js";

test("a daily medicine shows its times; an as-needed one says so", () => {
  assert.equal(
    medLine({ name: "Carprofen", dosage: "1 tablet", frequency: "DAILY", dose_times: ["08:00", "20:00"] }),
    "Carprofen · 1 tablet · daily at 08:00, 20:00",
  );
  assert.equal(medLine({ name: "Gabapentin", dosage: "50 mg", frequency: "AS_NEEDED", dose_times: [] }), "Gabapentin · 50 mg · as needed");
});

test("a medicine with an end date says until when", () => {
  assert.equal(
    medLine({ name: "Amoxicillin", dosage: "1 tablet", frequency: "DAILY", dose_times: ["08:00"], end_date: "2026-12-20" }),
    "Amoxicillin · 1 tablet · daily at 08:00 · until 20/12/2026",
  );
});

test("care that needs attention says overdue in words, not only by colour", () => {
  assert.equal(careLine({ name: "Rabies", next_due: "2026-11-30", due_status: "OVERDUE" }), "Rabies · overdue since 30/11/2026");
  assert.equal(careLine({ name: "DHPP", next_due: "2026-12-12", due_status: "DUE_SOON" }), "DHPP · due 12/12/2026");
});

test("an open symptom shows how bad and since when (local date)", () => {
  const since = new Date(2026, 11, 1, 10, 0).toISOString();
  assert.equal(symptomLine({ description: "Limping", severity: "MODERATE", occurred_at: since }), "Limping · moderate · since 01/12/2026");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { notifyRecordsChanged, onRecordsChanged } from "../lib/recordsChanged.js";

test("only listeners of the same pet are called", () => {
  const calls = [];
  const stopMilo = onRecordsChanged(1, () => calls.push("milo"));
  const stopLuna = onRecordsChanged(2, () => calls.push("luna"));

  notifyRecordsChanged(1);

  assert.deepEqual(calls, ["milo"]);
  stopMilo();
  stopLuna();
});

test("a stopped listener is not called again", () => {
  let count = 0;
  const stop = onRecordsChanged(3, () => count++);
  notifyRecordsChanged(3);
  stop();
  notifyRecordsChanged(3);
  assert.equal(count, 1);
});

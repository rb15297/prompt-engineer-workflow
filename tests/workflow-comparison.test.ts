import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { captureWorkflows, validateWorkflows } from "./workflow-comparison.ts";

const entry = path.resolve(import.meta.dirname, "../dist/index.js");

test("compiled server preserves all six cases across both names and three profile inputs", async () => {
  const capture = await captureWorkflows(entry);
  const { records, failures } = validateWorkflows(capture.records, "candidate");
  assert.deepEqual(failures, []);
  assert.equal(records.length, 36);
  assert.equal(new Set(records.map(r => r.case)).size, 6);
  for (const record of records) {
    assert.equal(Object.hasOwn(record.input, "profile"), record.profile !== "omitted");
    assert.equal(record.observedProfile, record.profile === "enhanced" ? "enhanced" : "standard");
    assert.equal(record.text.includes(import.meta.dirname), false);
  }
});

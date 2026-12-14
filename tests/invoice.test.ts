import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { captureInvoice, failedCheck } from "./invoice-cases.ts";

test("compiled invoice packs distinguish decisions, trace obligations and require recovery", async () => {
  const entry = path.resolve(import.meta.dirname, "../dist/index.js");
  const { invoice, control } = await captureInvoice(entry, "candidate");
  assert.ok(invoice.guidance.askUserOnlyForMaterialChoice);
  assert.ok(invoice.guidance.researchRepositoryFactsAfterApproval);
  assert.ok(invoice.guidance.clarificationIsNotApproval);
  assert.ok(control.guidance.directRewriteWhenSpecified);
  assert.ok(invoice.guidance.splitObligations);
  assert.ok(invoice.guidance.traceToEvidence);
  assert.ok(invoice.guidance.reviewAgainstOriginal);
  for (const [instruction, present] of Object.entries(invoice.recovery)) {
    assert.ok(present, `${failedCheck} Missing guidance for ${instruction}`);
  }
});

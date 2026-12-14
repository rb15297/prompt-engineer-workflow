import assert from "node:assert/strict";
import { captureInvoice, failedCheck } from "./invoice-cases.ts";

const [previous, current] = process.argv.slice(2);
assert.ok(previous && current, "Pass absolute v1.1 and candidate dist/index.js paths");
const v11 = await captureInvoice(previous, "v1.1");
const candidate = await captureInvoice(current, "candidate");
assert.equal(v11.server?.version, "1.1.0");

for (const name of ["invoice", "control"] as const) {
  const before = v11[name];
  const after = candidate[name];
  assert.notEqual(after.text, before.text);
  assert.equal(after.rules, before.rules);
  assert.deepEqual(after.approvals, before.approvals);
  assert.deepEqual(after.payload, before.payload);
  assert.deepEqual(after.rewrites, before.rewrites);
  for (const [key, present] of Object.entries({ ...after.guidance, ...after.recovery })) {
    assert.ok(present, `${name} missing ${key}`);
  }
}

console.log(JSON.stringify({
  subject: "Emitted MCP instructions only. Cursor behavior was not tested.",
  failedCheck,
  v11,
  candidate,
}, null, 2));

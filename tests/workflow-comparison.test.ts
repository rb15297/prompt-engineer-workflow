import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  captureWorkflows, compareWorkflows, exitStatus, normalizeWorkflowText, validateWorkflows, type WorkflowRecord,
} from "./workflow-comparison.ts";

const entry = path.resolve(import.meta.dirname, "../dist/index.js");

const local = { sha: "fixture", ...await captureWorkflows(entry) };

test("compiled server preserves all six cases across both names and three profile inputs", () => {
  const { records, failures } = validateWorkflows(local.records, "candidate");
  assert.deepEqual(failures, []);
  assert.equal(records.length, 36);
  assert.equal(new Set(records.map(r => r.case)).size, 6);
  for (const record of records) {
    assert.equal(Object.hasOwn(record.input, "profile"), record.profile !== "omitted");
    assert.equal(record.observedProfile, record.profile === "enhanced" ? "enhanced" : "standard");
    assert.equal(record.text.includes(import.meta.dirname), false);
  }
});

test("detects missing Gate 2", () => {
  const changed = structuredClone(local);
  const isTarget = (r: Pick<WorkflowRecord, "case" | "tool" | "profile">) =>
    r.case === "stale-handoff" && r.tool === "rpbw" && r.profile === "enhanced";
  const record = changed.records.find(isTarget)!;
  record.text = record.text.replace(/^- Gate 2:.*\n/m, "");
  const report = compareWorkflows(local, changed);
  assert.equal(exitStatus(report), 1);
  assert.match(local.records.find(isTarget)!.text, /^- Gate 2:/m);
  assert.ok(report.failures.some(f => isTarget(f) && f.side === "candidate" &&
    f.assertion === "gates.gate2" && f.expected === "fresh approval before Phase 3" && f.actual === "missing"));
});

test("reports contract drift independently of full text equality", () => {
  function detects(assertion: string, mutate: (records: WorkflowRecord[]) => void) {
    const changed = structuredClone(local);
    mutate(changed.records);
    const report = compareWorkflows(local, changed);
    assert.equal(exitStatus(report), 1, assertion);
    assert.ok(report.failures.some(f => f.side === "candidate" && f.assertion === assertion), assertion);
  }
  detects("matrix.present", rs => rs.pop());
  detects("matrix.extra", rs => rs.push({ ...rs[0], case: "unknown" }));
  detects("matrix.duplicate", rs => rs.push(rs[0]));
  detects("profile", rs => { rs[0].text = rs[2].text; });
  detects("requirements.sort", rs => {
    const record = rs.find(r => r.case === "invoice-export")!;
    record.text = record.text.replace("current sort order", "reverse sort order");
  });
  detects("rules.body.AGENTS.md", rs => { rs[0].text = rs[0].text.replace("No new dependencies.", ""); });
  detects("payload", rs => {
    const lines = rs[0].text.split("\n");
    lines[lines.length - 2] = "?";
    rs[0].text = lines.join("\n");
  });
  detects("structuredContent", rs => { rs[0].structuredContent = {}; });
  detects("alias.text", rs => { rs[1].text = " " + rs[1].text; });
  detects("comparison.text", rs => { for (const r of rs) r.text = " " + r.text; });
});

test("compares by key and normalizes only CRLF and known loader roots", () => {
  const changed = structuredClone(local);
  for (const r of changed.records.reverse()) r.text = r.text.replace(/\r?\n/g, "\r\n");
  const report = compareWorkflows(local, changed);
  assert.equal(exitStatus(report), 0);
  assert.equal(report.comparisons.length, 36);
  assert.deepEqual(report, compareWorkflows(local, local));
  const text = (root: string) => "Keep /a/example\nRules loader notes:\n- No project rules found under " +
    root + "\n\nBEGIN_PAYLOAD_JSON\n{}\nEND_PAYLOAD_JSON";
  assert.equal(normalizeWorkflowText(text("/a"), "/a"), text("<fixture>"));
  assert.equal(normalizeWorkflowText(text("C:\\b"), "C:\\b"), text("<fixture>"));
  assert.equal(normalizeWorkflowText(text("/other"), "/a"), text("/other"));
});

test("CLI rejects relative paths, nested entries and a same-version checkout passed first", t => {
  const cli = path.join(import.meta.dirname, "compare-workflows.ts");
  function rejects(first: string, reason: RegExp) {
    const run = spawnSync(process.execPath, ["--import", "tsx", cli, first, entry], { encoding: "utf8" });
    assert.equal(run.status, 2, run.stderr);
    assert.match(run.stderr, reason);
    assert.deepEqual(JSON.parse(run.stdout), { status: "incomplete", side: "baseline" });
  }
  rejects("dist/index.js", /absolute path/);

  // A local synthetic candidate, with its own revision and no dependency on fetched Git history.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "workflow-candidate-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "dist"));
  const candidate = path.join(root, "dist", "index.js");
  fs.copyFileSync(entry, candidate);
  const nested = path.join(root, "nested", "dist", "index.js");
  fs.mkdirSync(path.dirname(nested), { recursive: true });
  fs.copyFileSync(entry, nested);
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ version: "1.3.0" }));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root });
  git("init", "-q");
  git("add", ".");
  git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
    "commit", "--no-gpg-sign", "-qm", "Synthetic candidate");
  rejects(nested, /Expected dist\/index\.js in a Git checkout/);
  rejects(candidate, /Expected v1\.3\.0 at e6bb668/);
  if (process.platform === "win32" && /^[a-z]:/i.test(candidate)) {
    const drive = candidate[0];
    const otherCase = drive === drive.toUpperCase() ? drive.toLowerCase() : drive.toUpperCase();
    rejects(otherCase + candidate.slice(1).replaceAll("\\", "/"), /Expected v1\.3\.0 at e6bb668/);
  }
});

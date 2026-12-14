import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { loadProjectRulesSection } from "../index.ts";

const fixture = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/rules-project",
);

test("loads rules in required order with headers", () => {
  const { section, notes } = loadProjectRulesSection(fixture);
  const posCursor = section.indexOf("### .cursorrules");
  const posAgents = section.indexOf("### AGENTS.md");
  const posA = section.indexOf("### .cursor/rules/a-first.mdc");
  const posB = section.indexOf("### .cursor/rules/nested/b-second.md");
  assert.ok(posCursor >= 0 && posAgents > posCursor);
  assert.ok(posA > posAgents && posB > posA);
  assert.match(section, /root-cursorrules/);
  assert.match(section, /rule-b/);
  assert.ok(Array.isArray(notes));
});

test("rejects missing directory", () => {
  assert.throws(
    () => loadProjectRulesSection(path.join(fixture, "nope")),
    /not a directory|does not exist/i,
  );
});

test("requires the workspace root instead of falling back to the server directory", () => {
  for (const root of ["", ".", "relative/path"]) {
    assert.throws(() => loadProjectRulesSection(root), /absolute path/);
  }
});

test("notes when no rules found", () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "no-rules-"));
  const { section, notes } = loadProjectRulesSection(empty);
  assert.equal(section.trim(), "");
  assert.deepEqual(notes, [`No project rules found under ${path.resolve(empty)}`]);
});

test("truncates oversized file with notice", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "big-rule-"));
  fs.writeFileSync(path.join(dir, ".cursorrules"), "x".repeat(50_010));
  const { section, notes } = loadProjectRulesSection(dir);
  assert.ok(section.length <= 50_000 + 200); // header + truncate notice overhead small
  assert.ok(notes.some((n) => /truncat/i.test(n)));
});

test("stops before exceeding the aggregate rules limit", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aggregate-rules-"));
  const rulesDir = path.join(dir, ".cursor", "rules");
  fs.mkdirSync(rulesDir, { recursive: true });
  fs.writeFileSync(path.join(dir, ".cursorrules"), "a".repeat(40_000));
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "b".repeat(40_000));
  fs.writeFileSync(path.join(rulesDir, "final.md"), "c".repeat(40_001));

  const { section, notes } = loadProjectRulesSection(dir);

  assert.match(section, /### \.cursorrules/);
  assert.match(section, /### AGENTS\.md/);
  assert.doesNotMatch(section, /### \.cursor\/rules\/final\.md/);
  assert.ok(
    notes.includes(
      "Stopped loading project rules at 120,000 characters before .cursor\\rules\\final.md",
    ) ||
      notes.includes(
        "Stopped loading project rules at 120,000 characters before .cursor/rules/final.md",
      ),
  );
});

test("does not follow a symlinked rules directory outside the project", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "linked-rules-project-"));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "linked-rules-outside-"));
  const cursorDir = path.join(dir, ".cursor");
  fs.mkdirSync(cursorDir);
  fs.writeFileSync(path.join(outside, "escaped.md"), "outside-project-rule");
  fs.symlinkSync(outside, path.join(cursorDir, "rules"), "junction");

  const { section } = loadProjectRulesSection(dir);

  assert.doesNotMatch(section, /outside-project-rule/);
});

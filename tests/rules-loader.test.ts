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

test("notes when no rules found", () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "no-rules-"));
  const { section, notes } = loadProjectRulesSection(empty);
  assert.equal(section.trim(), "");
  assert.ok(notes.some((n) => /no rules/i.test(n)));
});

test("truncates oversized file with notice", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "big-rule-"));
  fs.writeFileSync(path.join(dir, ".cursorrules"), "x".repeat(50_010));
  const { section, notes } = loadProjectRulesSection(dir);
  assert.ok(section.length <= 50_000 + 200); // header + truncate notice overhead small
  assert.ok(notes.some((n) => /truncat/i.test(n)));
});

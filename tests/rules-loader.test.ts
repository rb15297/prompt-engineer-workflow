import test, { type TestContext } from "node:test";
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

function rulesProject(t: TestContext, files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "target-rules-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  return root;
}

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

test("rule reads reject a changed file before consuming its contents", t => {
  const root = rulesProject(t, { "AGENTS.md": "expected", "different.md": "unrelated" });
  // Model a file replacement between inspection and open without a timing race.
  const open = fs.openSync;
  const close = t.mock.method(fs, "closeSync");
  const read = t.mock.method(fs, "readSync");
  t.mock.method(fs, "openSync", () => open(path.join(root, "different.md"), "r"));
  assert.throws(() => loadProjectRulesSection(root), /changed while opening/);
  assert.equal(read.mock.callCount(), 0);
  assert.equal(close.mock.callCount(), 1);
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

test("selects rules for any target, retaining mandatory and matching rules in order", (t) => {
  const root = rulesProject(t, {
    ".cursorrules": "---\nglobs: docs/**\n---\nroot",
    "AGENTS.md": "---\nglobs: docs/**\n---\nagent",
    ".cursor/rules/a.mdc": "---\r\ndescription: UI\r\nglobs: 'src/**/*.ts'\r\nalwaysApply: false\r\n---\r\nui",
    ".cursor/rules/b.mdc": "---\nglobs: src/*.ts\n---\ndirect children only",
    ".cursor/rules/c.mdc": "---\nglobs: docs/**\nalwaysApply: true\n---\nmandatory",
    ".cursor/rules/nested/d.mdc": '---\nglobs: ["lib/*.ts", "tests/**/*.go"]\n---\ntests',
    ".cursor/rules/nested/e.mdc": "---\nglobs: lib/**, docs/*.md\n---\ndocs",
  });
  const { section, notes } = loadProjectRulesSection(root, ["tests/foo.go", "src\\a\\b\\app.ts"]);
  assert.deepEqual(section.match(/^### .+$/gm), [
    "### .cursorrules", "### AGENTS.md", "### .cursor/rules/a.mdc",
    "### .cursor/rules/c.mdc", "### .cursor/rules/nested/d.mdc",
  ]);
  assert.equal(notes.length, 2);
  assert.match(notes[0], /\.cursor\/rules\/b\.mdc.*target/i);
  assert.match(notes[1], /nested\/e\.mdc.*target/i);
  const all = loadProjectRulesSection(root);
  assert.deepEqual(all.notes, []);
  assert.match(all.section, /direct children only/);
  assert.match(all.section, /nested\/e\.mdc/);
});

test("keeps Markdown, malformed or uncertain metadata and unsupported patterns", (t) => {
  const root = rulesProject(t, {
    ".cursor/rules/a.md": "---\nglobs: docs/**\n---\nmarkdown",
    ".cursor/rules/b.mdc": "globs: docs/**",
    ".cursor/rules/c.mdc": "---\nglobs: docs/**\nmissing delimiter",
    ".cursor/rules/d.mdc": "---\nglobs: docs/**\nunknown: true\n---",
    ".cursor/rules/e.mdc": "---\nglobs: docs/**\nglobs: lib/**\n---",
    ".cursor/rules/f.mdc": "---\nglobs: docs/**, src/*.{js,ts}\n---",
    ".cursor/rules/g.mdc": "---\nglobs: docs/**\nalwaysApply: maybe\n---",
    ".cursor/rules/h.mdc": "---\nglobs: [docs/**, !src/**]\n---",
    ".cursor/rules/i.mdc": "---\nglobs: 'docs/**\n---",
    ".cursor/rules/j.mdc": "---\nglobs: **/" + "x*".repeat(3_000) + ".md\n---",
  });
  assert.deepEqual(loadProjectRulesSection(root, ["src/index.ts"]), loadProjectRulesSection(root));
});

test("distinguishes all rules excluded from an empty project", (t) => {
  const root = rulesProject(t, { ".cursor/rules/doc.mdc": "---\nglobs: docs/**\n---\ndocs" });
  const { section, notes } = loadProjectRulesSection(root, ["src/index.ts"]);
  assert.equal(section, "");
  assert.match(notes.join("\n"), /doc\.mdc.*target/i);
  assert.doesNotMatch(notes.join("\n"), /no project rules found/i);
});

test("accepts only a nonempty list of project-relative file paths", () => {
  for (const paths of [
    [], [""], ["  "], ["."], ["src/"], ["/abs.ts"], ["C:\\abs.ts"], ["C:foo.ts"],
    ["\\\\host\\share\\file"], ["../a"], ["src/../a"], ["a", "src\\..\\a"], ["src/*.ts"],
  ]) {
    assert.throws(() => loadProjectRulesSection(fixture, paths), JSON.stringify(paths));
  }
});

test("reserves room for later mandatory rules and counts truncation notices", (t) => {
  const root = rulesProject(t, {
    ".cursorrules": "é".repeat(50_001),
    "AGENTS.md": "a".repeat(30_000),
    ".cursor/rules/a.md": "a".repeat(1_000),
    ".cursor/rules/b.md": "b".repeat(19_000),
    ".cursor/rules/c.mdc": "---\nalwaysApply: true\n---\n".padEnd(20_000, "c"),
  });
  const { section, notes } = loadProjectRulesSection(root);
  assert.deepEqual(section.match(/^### .+$/gm), [
    "### .cursorrules", "### AGENTS.md", "### .cursor/rules/a.md", "### .cursor/rules/c.mdc",
  ]);
  assert.ok(section.includes("é".repeat(50_000) + "\n\n[Truncated at 50,000 characters]"));
  assert.match(notes.join("\n"), /120,000.*b\.md/);
  assert.ok(notes.includes("Truncated project rule .cursorrules to 50,000 characters"));
  assert.match(notes.join("\n"), /warning:.*mandatory.*\.cursorrules.*50,000/i);
});

test("reserves mandatory rules with a BOM or a trailing YAML comment and preserves the text", (t) => {
  const bom = "\uFEFF---\nglobs: docs/**\nalwaysApply: true\n---\nBOM";
  const comment = "---\nglobs: docs/**\nalwaysApply: true # required\n---\nComment";
  const root = rulesProject(t, {
    ".cursorrules": "a".repeat(50_000),
    "AGENTS.md": "b".repeat(50_000),
    ".cursor/rules/a.md": "x".repeat(20_000),
    ".cursor/rules/b.mdc": bom,
    ".cursor/rules/c.mdc": comment,
  });
  const { section } = loadProjectRulesSection(root, ["src/app.ts"]);
  assert.doesNotMatch(section, /### \.cursor\/rules\/a\.md/);
  assert.ok(section.includes(bom));
  assert.ok(section.includes(comment));
});

test("warns when mandatory rules alone exceed the aggregate budget", (t) => {
  const root = rulesProject(t, {
    ".cursorrules": "x".repeat(50_000),
    "AGENTS.md": "y".repeat(50_000),
    ".cursor/rules/always.mdc": "---\nalwaysApply: true\n---\n".padEnd(20_001, "z"),
  });
  const { section, notes } = loadProjectRulesSection(root, ["new.ts"]);
  assert.doesNotMatch(section, /always\.mdc/);
  assert.match(notes.join("\n"), /mandatory/i);
  assert.match(notes.join("\n"), /always\.mdc/);
  assert.match(notes.join("\n"), /120,000/);
});

test("ignores a linked .cursor folder and linked nested rules", (t) => {
  const outside = rulesProject(t, { "rules/escaped.mdc": "---\nalwaysApply: true\n---\nescaped" });
  const project = rulesProject(t, {});
  fs.symlinkSync(outside, path.join(project, ".cursor"), "junction");
  const nested = rulesProject(t, { ".cursor/rules/local.md": "local" });
  fs.symlinkSync(outside, path.join(nested, ".cursor/rules/sub"), "junction");
  for (const dir of [project, nested]) {
    assert.doesNotMatch(loadProjectRulesSection(dir, ["app.ts"]).section, /escaped/);
  }
});

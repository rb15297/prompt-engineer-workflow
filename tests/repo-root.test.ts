import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getRepoRoot, loadBundledSkill } from "../index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

test("getRepoRoot returns parent when dirname is dist", () => {
  const fakeDist = path.join(repoRoot, "dist");
  assert.equal(getRepoRoot(fakeDist), repoRoot);
});

test("getRepoRoot returns same dir when not dist", () => {
  assert.equal(getRepoRoot(repoRoot), repoRoot);
});

test("loadBundledSkill reads skills/<name>/SKILL.md", () => {
  const text = loadBundledSkill("story-scope-review", repoRoot);
  assert.match(text, /story-scope-review/i);
});

test("loadBundledSkill throws reinstall guidance when missing", () => {
  assert.throws(
    () => loadBundledSkill("does-not-exist-xyz", repoRoot),
    /reinstall or rebuild/i,
  );
});

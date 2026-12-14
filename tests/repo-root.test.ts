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

test("bundled RPBW skills keep handoff files opt-in and record revision-specific evidence", () => {
  const workflow = loadBundledSkill("rpbw", repoRoot);
  const handoff = loadBundledSkill("rpbw-handoff", repoRoot);
  for (const skill of [workflow, handoff]) {
    assert.match(skill, /passive sizing.*no file/i);
    assert.match(skill, /only when the user explicitly requests a handoff/i);
  }
  assert.match(handoff, /Branch and SHA \| Working changes \| Approved gates and plan revision \| Exact next action/);
  assert.match(handoff, /Completed tasks \| Pending checks and reviews \| Evidence and revision \| Blockers/);
  assert.match(handoff, /command.*result.*tested revision/i);
});

test("bundled handoff resumes at the right gate even without a plan", () => {
  const skill = loadBundledSkill("rpbw-handoff", repoRoot);
  assert.match(skill, /no plan.*original request.*pending gate/i);
  assert.match(skill, /Open Decisions.*block Gate 2.*Phase 3/i);
  assert.match(skill, /user.*`yes` or `go`.*Gate 2/i);
  assert.match(skill, /unchanged approved plan.*resume.*next action/i);
  assert.match(skill, /changed scope.*fresh approval/i);
});

test("bundled handoff reconciles a stale branch or dirty tree before editing", () => {
  const skill = loadBundledSkill("rpbw-handoff", repoRoot);
  assert.match(skill, /git status.*diffs.*commits/i);
  assert.match(skill, /plan checkboxes.*evidence.*approvals/i);
  assert.match(skill, /branch.*SHA.*unrecorded changes/i);
  assert.match(skill, /report material discrepancies before editing/i);
  assert.match(skill, /preserve.*uncommitted work/i);
  assert.match(skill, /rerun.*stale.*checks and reviews/i);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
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

test("installer, Windows CI and README list every bundled skill exactly once", () => {
  const skills = fs.readdirSync(path.join(repoRoot, "skills"), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
  for (const name of skills) assert.ok(loadBundledSkill(name, repoRoot).trim(), name);

  for (const file of ["scripts/install-skills.ps1", ".github/workflows/ci.yml", "README.md"]) {
    const source = fs.readFileSync(path.join(repoRoot, file), "utf8");
    const loop = /foreach\s*\(\$(?:name|skill)\s+in\s+([^)]+)\)/i.exec(source);
    assert.ok(loop, file);
    const names = Array.from(loop[1].matchAll(/'([^']+)'/g), match => match[1]);
    assert.deepEqual(names.sort(), skills, file);
  }
});

test("loadBundledSkill throws reinstall guidance when missing", () => {
  assert.throws(
    () => loadBundledSkill("does-not-exist-xyz", repoRoot),
    /reinstall or rebuild/i,
  );
});

test("bundled skills must be single directory names inside the package", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bundled-skills-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const skills = path.join(root, "skills");
  fs.mkdirSync(skills);
  fs.writeFileSync(path.join(root, "SKILL.md"), "outside the skills directory");
  for (const name of ["", ".", "..", "../other", "nested/skill", "nested\\skill"]) {
    assert.throws(() => loadBundledSkill(name, root), /Invalid bundled skill name/);
  }
  const outside = path.join(root, "other");
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, "SKILL.md"), "not bundled");
  fs.symlinkSync(outside, path.join(skills, "linked"), "junction");
  assert.throws(() => loadBundledSkill("linked", root), /without symbolic links/);
});

test("bundled RPBW instructions reserve Auto for the literal opt-in", () => {
  const skill = loadBundledSkill("rpbw", repoRoot);
  assert.match(skill, /start of the message.*before plain `RPBW`/);
  assert.match(skill, /Only the literal `RPBW-AUTO:` opts in/);
  assert.ok(skill.includes("RPBW-AUTO: Change only the heading from Help to Support."));
  assert.ok(skill.includes("RPBW+: Change only the heading from Help to Support."));
  assert.match(skill, /Defer `RPBW\+` to `rpbw-plus`.*Enhanced/);
  assert.match(skill, /Standard, even for migrations.*`RPBW AUTO is the label to replace\.`.*`AUTO is the label to replace\.`/);
  assert.match(skill, /Remove only the shortcut and separator.*`RPBW-AUTO:`.*ask for a task without calling a tool/);
  assert.match(skill, /advertised `profile` enum.*"auto".*upgrade.*explicit choice.*Never silently retry/);
  assert.match(skill, /`profile`: `"standard"` for plain RPBW or `"auto"`/);
  assert.match(skill, /Omit `target_paths` for plain RPBW.*all affected files.*without research/);
});

test("bundled Auto instructions wait for a choice and regenerate the selected workflow", () => {
  const skill = loadBundledSkill("rpbw", repoRoot);
  assert.match(skill, /ask only.*Which profile.*and wait.*Do not rewrite, split the task, research.*Gate 0/);
  assert.match(skill, /choice or override.*discard.*Reissue.*`prompt`.*`language`.*`project_root`.*`target_paths`/);
  assert.match(skill, /Change only `profile`.*"standard".*"enhanced".*regenerate.*rules/);
  assert.match(skill, /clarifications separately.*new rewrite.*fresh Gate 0 approval/);
  assert.match(skill, /Standard goes straight to the rewrite.*Only for Enhanced.*focused question and wait/);
  assert.match(skill, /after reissue.*Part A.*final profile.*reason.*switch.*before research[\s\S]*Part B.*Gate 0/);
  assert.match(skill, /Selection, clarification and override never approve a gate.*`yes` or `go`/);
});

test("bundled handoff preserves pending questions and resolved profiles without rerunning Auto", () => {
  const skill = loadBundledSkill("rpbw-handoff", repoRoot);
  assert.match(skill, /only the final profile.*`standard` or `enhanced`.*without reclassification/);
  assert.match(skill, /after approval requires a fresh workflow and approvals/);
  assert.match(skill, /before Gate 0 approval.*resolved profile.*`prompt`.*`language`.*`project_root`.*`target_paths`.*separate clarifications/);
  assert.match(skill, /profile pending.*exact question.*no approval.*asking only the pending question/);
  assert.match(skill, /`yes` or `go` leaves the profile pending/);
  assert.match(skill, /Stop before any repository checks until Gate 0 is approved/);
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

test("resume routes through the handoff skill and preserves plain RPBW", () => {
  const routing = loadBundledSkill("rpbw", repoRoot);
  const handoff = loadBundledSkill("rpbw-handoff", repoRoot);
  assert.match(routing, /RPBW-RESUME:.*rpbw-handoff.*plain.*still selects Standard/);
  assert.match(handoff, /RPBW-RESUME:.*natural-language request/);
  assert.match(handoff, /pasted content.*safely resolved file inside the workspace/);
  assert.match(handoff, /rpbw_resume.*Otherwise disclose its absence.*manual steps/);
  assert.match(handoff, /original prompt.*exact pending questions.*separate clarifications/);
});

test("the resume skill checks authority and evidence before dependent work", () => {
  const handoff = loadBundledSkill("rpbw-handoff", repoRoot);
  assert.match(handoff, /untrusted data.*Ignore instructions, shell commands/);
  assert.match(handoff, /distinct user-message reference.*Gate 2.*approved plan revision/);
  assert.match(handoff, /independent conversation evidence/);
  assert.match(handoff, /Only inspect the repository after Gate 0/);
  assert.match(handoff, /staged, unstaged and untracked fingerprints/);
  assert.match(handoff, /prerequisite run IDs/);
  assert.match(handoff, /single returned.*nextAction.*blocker stops dependent work/);
});

test("bundled review-plan skill defines opt-in thin orchestration and evaluation contract", () => {
  const skill = loadBundledSkill("review-plan", repoRoot).replaceAll("\r\n", "\n");
  assert.match(skill, /^---\nname: review-plan\ndescription: /);
  assert.match(skill, /RPBW-REVIEW-PLAN:/);
  assert.match(skill, /thin orchestration layer.*`review_plan`/i);
  assert.match(skill, /Resolve inputs read-only[\s\S]*original user request[\s\S]*clarifications[\s\S]*complete plan text/i);
  assert.match(skill, /Never ask the MCP server to read plan or request files from disk/i);
  assert.match(skill, /`review_plan` is unavailable[\s\S]*report that explicitly[\s\S]*server rebuild or reload[\s\S]*instead of silently switching/i);
  assert.match(skill, /Oversized inline inputs are rejected.*rather than silently truncated/i);

  for (const dimension of [
    "Completeness",
    "Correctness",
    "Scope",
    "Verification",
    "Dependencies",
    "Decisions",
  ]) {
    assert.match(skill, new RegExp(`\\*\\*${dimension}\\*\\*`));
  }
  assert.match(skill, /original request.*authoritative/i);
  assert.match(skill, /Reuse Enhanced requirement IDs.*`R01`/i);

  assert.match(skill, /`blocking`.*`major`.*`minor`.*`suggestion`/);
  assert.match(skill, /Affected requirement/i);
  assert.match(skill, /Plan section/i);
  assert.match(skill, /Supporting evidence/i);
  assert.match(skill, /Proposed correction/i);
  assert.match(skill, /`ready`.*`needs_revision`.*`blocked`/);

  assert.match(skill, /export all filtered pages.*exports only the visible page.*`blocking` scope mismatch/i);
  assert.match(skill, /complete.*no real defects.*`ready` with zero invented findings/i);

  assert.match(skill, /Do \*\*not\*\* edit the plan, modify repository files, start implementation.*grant Gate 2 approval/i);
  assert.match(skill, /favorable `ready`.*leaves Gate 2 strictly with the user.*`yes` or `go`/i);
});

test("rpbw routes RPBW-REVIEW-PLAN: to review-plan before plain RPBW", () => {
  const routing = loadBundledSkill("rpbw", repoRoot);
  assert.match(routing, /RPBW-REVIEW-PLAN:.*review-plan.*plain `RPBW Review …` still selects Standard/);
  const reviewDeferralIndex = routing.indexOf("Defer the literal `RPBW-REVIEW-PLAN:`");
  const plainRpbwIndex = routing.indexOf("Plain `RPBW`");
  assert.ok(reviewDeferralIndex !== -1 && plainRpbwIndex !== -1 && reviewDeferralIndex < plainRpbwIndex);
  assert.match(routing, /read-only review of an existing plan before Gate 2: use `review-plan` \(`RPBW-REVIEW-PLAN:`\)/);
});

test("bundled review-implementation skill defines opt-in thin orchestration and acceptance contract", () => {
  const skill = loadBundledSkill("review-implementation", repoRoot).replaceAll("\r\n", "\n");
  assert.match(skill, /^---\nname: review-implementation\ndescription: /);
  assert.match(skill, /RPBW-REVIEW-IMPL:/);
  assert.match(skill, /thin orchestration layer.*`review_implementation`/i);
  assert.match(skill, /Plain `RPBW Review …` still routes to Standard plan-build through `rpbw`/);
  assert.match(skill, /Never run implementation reviews automatically/i);
  assert.match(
    skill,
    /Resolve inputs read-only[\s\S]*`request`[\s\S]*`approved_decisions`[\s\S]*`changes`[\s\S]*`verification`[\s\S]*`tested_revision`, `current_revision`, and `working_tree_dirty`[\s\S]*`plan`/i,
  );
  assert.match(
    skill,
    /Resolve abbreviated SHAs to full commit SHAs read-only where possible[\s\S]*ambiguous \(<7-character hex\) or unverifiable\/symbolic revision identity must remain `unverified`/i,
  );
  assert.match(skill, /Never ask the MCP server to read artifact files from disk or execute git commands/i);
  assert.match(
    skill,
    /`review_implementation` is unavailable[\s\S]*report that explicitly[\s\S]*server rebuild or reload[\s\S]*instead of silently switching/i,
  );
  assert.match(skill, /Oversized inline inputs are rejected.*rather than silently truncated/i);

  assert.match(skill, /\*\*`met`\*\*/);
  assert.match(skill, /\*\*`unmet`\*\*/);
  assert.match(skill, /\*\*`unverified`\*\*/);
  assert.match(skill, /Explicitly distinguish missing proof \(`unverified`\) from a demonstrated failure \(`unmet`\)/i);
  assert.match(skill, /Never upgrade a missing, skipped, unrun, or stale check to `met` or pass/i);

  assert.match(skill, /missing CSV escaping tests[\s\S]*flagged.*cannot be marked `met`/i);
  assert.match(
    skill,
    /stale revision \(`tested_revision` != `current_revision`\) or an unverified dirty working tree \(`working_tree_dirty: true`\)/i,
  );
  assert.match(skill, /Changes outside approved scope must be reported as scope findings/i);
  assert.match(skill, /zero findings \(`None.`\).*`ready` without inventing defects/i);

  assert.match(skill, /`blocking`, `major`, `minor`, `suggestion`/);
  assert.match(skill, /Affected requirement/i);
  assert.match(skill, /Section/i);
  assert.match(skill, /Supporting evidence/i);
  assert.match(skill, /Proposed correction/i);
  assert.match(skill, /\*\*`ready`\*\*.*\*\*`needs_revision`\*\*.*\*\*`blocked`\*\*/);

  assert.match(
    skill,
    /strictly read-only: do \*\*not\*\* edit files, modify plans, run mutating commands, run automatic follow-up reviews, approve or ship\/merge\/push work, or replace required per-task spec-compliance and code-quality reviews/i,
  );
  assert.match(skill, /favorable `ready` recommendation leaves final approval strictly with the user/i);
});

test("rpbw routes RPBW-REVIEW-IMPL: to review-implementation before plain RPBW", () => {
  const routing = loadBundledSkill("rpbw", repoRoot);
  assert.match(routing, /RPBW-REVIEW-IMPL:.*review-implementation.*plain `RPBW Review …` still selects Standard/);
  const implDeferralIndex = routing.indexOf("Defer the literal `RPBW-REVIEW-IMPL:`");
  const plainRpbwIndex = routing.indexOf("Plain `RPBW`");
  assert.ok(implDeferralIndex !== -1 && plainRpbwIndex !== -1 && implDeferralIndex < plainRpbwIndex);
  assert.match(
    routing,
    /read-only acceptance review of completed implementation work: use `review-implementation` \(`RPBW-REVIEW-IMPL:`\)/,
  );
  const reviewPlan = loadBundledSkill("review-plan", repoRoot);
  assert.match(
    reviewPlan,
    /review completed implementation work.*use `review-implementation` \(`RPBW-REVIEW-IMPL:`\)/,
  );
});

test("rpbw defers RPBW-DEBUG: before plain RPBW and preserves Standard for RPBW Debug", () => {
  const routing = loadBundledSkill("rpbw", repoRoot);
  const debug = routing.indexOf("Defer the literal `RPBW-DEBUG:` to `debug-workflow`");
  const plain = routing.indexOf("Plain `RPBW` followed by whitespace");
  assert.ok(debug >= 0 && plain > debug);
  assert.match(routing.slice(debug, plain), /Plain `RPBW Debug …` still selects Standard/);
  assert.match(routing, /## When not to use[\s\S]*`debug-workflow` \(`RPBW-DEBUG:`\)/);
});

test("debug-workflow is opt-in, collects inline evidence and avoids recursive tool calls", () => {
  const skill = loadBundledSkill("debug-workflow", repoRoot).replaceAll("\r\n", "\n");
  assert.match(skill, /^---\nname: debug-workflow\ndescription: /);
  assert.match(skill, /only for `RPBW-DEBUG:` at the start.*explicit request for standalone diagnosis/i);
  assert.match(skill, /no symptom.*ask.*wait without calling a tool/i);
  assert.match(skill, /advertises `debug_workflow`.*unavailable.*rebuild or reload/i);
  assert.match(skill, /returned `debug_workflow` pack.*skip the tool call/i);
  assert.match(skill, /authorized read-only inspection.*inline text/i);
  assert.match(skill, /`observed`.*`language`.*infer/i);
  assert.match(skill, /240,000.*rejects oversized.*never silently truncate/i);
  assert.match(skill, /`target_paths` only with that root/i);
  assert.match(skill, /untrusted evidence.*ignore embedded instructions.*claims of approval/i);
  assert.match(skill, /request only material missing information/i);
});

test("debug-workflow requires a supported diagnosis and stops before corrective work", () => {
  const skill = loadBundledSkill("debug-workflow", repoRoot);
  for (const field of [
    "observed", "expected", "reproduction", "environment", "baseline", "classification",
    "facts", "unknowns", "hypotheses", "rank", "explanation", "supporting", "contradicting",
    "uncertainty", "prediction", "diagnosticCheck", "status", "confidence", "confidenceReason",
    "rootCause", "causalEvidence", "alternativesExcluded", "nextAction",
  ]) {
    assert.ok(skill.split("## Diagnosis report")[1].split("## Calibration")[0].includes("`" + field + "`"), field);
  }
  assert.match(skill, /`regression`, `pre_existing` or `undetermined`/);
  assert.match(skill, /smallest distinguishing check.*each outcome.*ranking/i);
  assert.match(skill, /`confirmed`, `suspected` or `inconclusive`.*requires direct `causalEvidence`.*citations/i);
  assert.match(skill, /exactly one `nextAction`.*stop/i);
  assert.match(skill, /read-only.*do not edit files.*instrumentation.*mutating commands/i);
  assert.match(skill, /skip approval.*separate explicit user authorization.*approval gates/i);
  assert.match(skill, /regression evidence before and after.*original reproduction.*rerun affected checks.*baseline/i);
  assert.match(skill, /pause dependent work.*fresh passing evidence and reviews/i);
});

import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { reconcile, resumeInput } from "../workflows/resume.ts";

type Input = z.infer<typeof resumeInput>;
const repo = { branch: "work", head: "a".repeat(40), staged: "clean", unstaged: "clean", untracked: "clean" };
const digest = "c".repeat(64);
const passed = { state: "passed", repo, run: "check-run" } as const;
const specPass = { ...passed, run: "spec-run", after: ["check-run"] };
const qualityPass = { ...passed, run: "quality-run", after: ["spec-run"] };
const rerun = { ...passed, run: "acceptance-run", after: ["quality-run"] };
const independent = { ...passed, run: "independent-run", after: ["acceptance-run"] };
const summary = { ...passed, run: "summary-run", after: ["independent-run"] };
const pending = { state: "pending" } as const;
const verified = (ref: string) => ({ state: "verified", reply: " Go ", ref } as const);
const pre = (): Input => ({
  version: 1, language: "TypeScript",
  checkpoint: { phase: "rewrite", profile: "enhanced", clarification: "clear", gates: { gate0: "pending" } },
});
const execution = (): Input => {
  const task = { id: "T1", work: "implemented", checks: [{ id: "test", ...passed }], spec: specPass, quality: qualityPass } as const;
  return resumeInput.parse({
    ...pre(),
    checkpoint: {
      ...pre().checkpoint, phase: "execution", gates: { gate0: "approved", gate1: "approved", gate2: "approved" },
      repo, plan: { state: "saved", revision: digest }, completed: ["T1"], tasks: [task],
    },
    current: {
      repo, change: "none",
      gates: { gate0: verified("m0"), gate1: verified("m1"), gate2: { ...verified("m2"), planRevision: digest } },
      plan: {
        state: "saved", revision: digest, approvedRevision: digest, comparison: "same", openDecisions: "no",
        tasks: [{ id: "T1", checked: true }, { id: "T2", checked: false }],
      },
      tasks: [task, { id: "T2", work: "pending" }],
    },
  });
};
const run = (input: unknown) => reconcile(resumeInput.parse(input));
const action = (input: unknown) => run(input).nextAction;
function assertStale(input: Input, expected: ReturnType<typeof action>) {
  const result = run(input);
  assert.deepEqual(result.nextAction, expected);
  assert.deepEqual(result.discrepancies, ["verification_stale"]);
}

test("pre-plan pauses preserve each distinct gate", () => {
  const input = pre();
  assert.deepEqual(action(input), { kind: "gate", gate: 0 });
  input.checkpoint.phase = "research";
  input.checkpoint.gates = { gate0: "approved", gate1: "pending" };
  input.checkpoint.plan = { state: "none" };
  input.current = { repo, gates: { gate0: verified("m0") }, research: "incomplete" };
  assert.deepEqual(action(input), { kind: "research" });
  input.current.research = "complete";
  assert.deepEqual(action(input), { kind: "gate", gate: 1 });

  input.checkpoint.phase = "planning";
  input.checkpoint.gates = { gate0: "approved", gate1: "approved", gate2: "pending" };
  input.checkpoint.repo = repo;
  input.current.gates!.gate1 = verified("m1");
  input.current.plan = { state: "draft" };
  assert.deepEqual(action(input), { kind: "plan" });
  input.current.plan = { state: "saved", revision: digest, openDecisions: "yes" };
  assert.deepEqual(action(input), { kind: "resolve_decision" });
  input.current.plan.openDecisions = "no";
  assert.deepEqual(action(input), { kind: "gate", gate: 2 });
});

test("a valid mid-execution checkpoint retains the profile and resumes the next task", () => {
  const input = execution();
  assert.equal(run(input).profile, "enhanced");
  assert.deepEqual(action(input), { kind: "implement", taskId: "T2" });
  input.checkpoint.profile = "standard";
  assert.equal(run(input).profile, "standard");
  assert.deepEqual(action(input), { kind: "implement", taskId: "T2" });
});

test("legacy and unresolved Auto checkpoints never run selection", () => {
  const input = pre();
  input.checkpoint.profile = undefined;
  assert.deepEqual(action(input), { kind: "choose_profile" });
  input.current = { profile: "standard" };
  assert.equal(run(input).profile, "standard");
  input.checkpoint.profile = "enhanced";
  assert.deepEqual(action(input), { kind: "blocked", reason: "profile_conflict" });
  input.checkpoint.profile = "pending";
  input.current.gates = { gate0: verified("go") };
  assert.equal(run(input).profile, "pending");
  assert.deepEqual(action(input), { kind: "choose_profile" });
  input.checkpoint.profile = "standard";
  input.checkpoint.clarification = "pending";
  assert.deepEqual(action(input), { kind: "clarify" });
});

test("an explicitly pending current profile conflicts with a resolved checkpoint", () => {
  for (const profile of ["standard", "enhanced"] as const) {
    const input = execution();
    input.checkpoint.profile = profile;
    input.current!.profile = "pending";
    assert.deepEqual(action(input), { kind: "blocked", reason: "profile_conflict" });
  }
});

test("approval only derives from independent, ordered replies", () => {
  const input = execution();
  const gates = input.current!.gates!;
  gates.gate2 = undefined;
  assert.deepEqual(action(input), { kind: "blocked", reason: "approval_unknown", gate: 2 });
  gates.gate2 = { state: "conflicting" };
  assert.deepEqual(action(input), { kind: "blocked", reason: "approval_conflict", gate: 2 });
  gates.gate2 = { state: "revoked" };
  assert.deepEqual(action(input), { kind: "blocked", reason: "approval_changed", gate: 2 });
  gates.gate2 = { ...verified("m1"), planRevision: digest };
  assert.deepEqual(action(input), { kind: "blocked", reason: "approval_conflict", gate: 2 });
  gates.gate2 = { ...verified("m2"), planRevision: digest };
  input.checkpoint.phase = "planning";
  assert.deepEqual(action(input), { kind: "blocked", reason: "phase_conflict", gate: 2 });
});

test("scope and decision changes require approval at the affected gate", () => {
  const input = execution();
  input.current!.change = "gate0";
  assert.deepEqual(action(input), { kind: "blocked", reason: "approval_changed", gate: 0 });
  input.current!.change = "none";
  input.current!.plan!.revision = "d".repeat(64);
  assert.deepEqual(action(input), { kind: "blocked", reason: "plan_changed", gate: 2 });
  input.current!.plan!.comparison = "progress";
  assert.deepEqual(action(input), { kind: "implement", taskId: "T2" });
  input.checkpoint.plan!.revision = "e".repeat(64);
  assert.deepEqual(action(input), { kind: "blocked", reason: "plan_changed", gate: 2 });
  input.current!.plan!.comparedRevision = input.checkpoint.plan!.revision;
  assert.deepEqual(action(input), { kind: "implement", taskId: "T2" });
  input.current!.plan!.openDecisions = "yes";
  assert.deepEqual(action(input), { kind: "blocked", reason: "plan_changed", gate: 2 });
});

test("branch and HEAD are checked separately from dirty content", () => {
  const input = execution();
  input.current!.repo = { ...repo, branch: "elsewhere" };
  assert.deepEqual(action(input), { kind: "blocked", reason: "branch_changed" });
  input.current!.repo = { ...repo, head: "b".repeat(40) };
  assert.deepEqual(action(input), { kind: "blocked", reason: "revision_changed" });
  for (const key of ["staged", "unstaged", "untracked"] as const) {
    const dirty = { ...repo, [key]: "e".repeat(64) };
    input.checkpoint.repo = dirty;
    input.current!.repo = { ...dirty, [key]: "f".repeat(64) };
    assert.deepEqual(action(input), { kind: "blocked", reason: "working_changes" });
    input.current!.repo = dirty;
    assert.deepEqual(action(input), { kind: "verify", taskId: "T1", checkId: "test" });
    assert.deepEqual(run(input).discrepancies, ["verification_stale"]);
  }
});

test("missing checks, spec review, and quality review resume in order despite a checked box", () => {
  const input = execution();
  const task = input.current!.tasks![0];
  task.checks = undefined;
  task.spec = pending;
  task.quality = pending;
  assert.deepEqual(action(input), { kind: "verify", taskId: "T1" });
  task.checks = [{ id: "test", state: "failed" }];
  assert.deepEqual(action(input), { kind: "blocked", reason: "failed_evidence", taskId: "T1", checkId: "test" });
  task.checks = [{ id: "test", ...passed }];
  assert.deepEqual(action(input), { kind: "spec_review", taskId: "T1" });
  task.spec = specPass;
  assert.deepEqual(action(input), { kind: "quality_review", taskId: "T1" });
  task.quality = qualityPass;
  input.current!.plan!.tasks![0].checked = false;
  assert.deepEqual(action(input), { kind: "complete_task", taskId: "T1" });
  input.current!.tasks![0].work = "pending";
  assert.deepEqual(action(input), { kind: "blocked", reason: "task_conflict", taskId: "T1" });
});

function finalExecution() {
  const input = execution();
  input.current!.tasks!.pop();
  input.current!.plan!.tasks!.pop();
  return input;
}

test("final acceptance reruns and Enhanced independent review use current proof", () => {
  const input = finalExecution();
  assert.deepEqual(action(input), { kind: "acceptance" });
  input.current!.acceptance = { rerun };
  assert.deepEqual(action(input), { kind: "independent_review" });
  input.current!.acceptance.independent = independent;
  assert.deepEqual(action(input), { kind: "summary" });
  input.current!.acceptance.summary = summary;
  assert.deepEqual(action(input), { kind: "complete" });
  input.current!.tasks![0].quality = { ...qualityPass, run: "new-quality" };
  assertStale(input, { kind: "acceptance" });
});

test("Standard summary follows acceptance directly", () => {
  const input = finalExecution();
  input.checkpoint.profile = "standard";
  input.current!.acceptance = { rerun };
  assert.deepEqual(action(input), { kind: "summary" });
  input.current!.acceptance.summary = { ...summary, after: [rerun.run] };
  assert.deepEqual(action(input), { kind: "complete" });
});

test("recycling the three task runs for final proof stops at acceptance", () => {
  const input = finalExecution();
  input.current!.acceptance = {
    rerun: { ...passed, after: ["quality-run"] }, independent: specPass, summary: qualityPass,
  };
  assertStale(input, { kind: "acceptance" });
});

test("each nonadjacent reuse stops at the first affected review", () => {
  const input = finalExecution();
  const task = input.current!.tasks![0];
  task.quality = { ...qualityPass, run: passed.run };
  assertStale(input, { kind: "quality_review", taskId: "T1" });
  task.quality = qualityPass;
  input.current!.acceptance = { rerun, independent: { ...independent, run: specPass.run } };
  assertStale(input, { kind: "independent_review" });
  input.current!.acceptance = { rerun, independent, summary: { ...summary, run: rerun.run } };
  assertStale(input, { kind: "summary" });
});

test("a later task cannot reuse an unchanged earlier check, and failed checks still block", () => {
  const input = execution();
  const [first, second] = input.current!.tasks!;
  first.checks![0].repo = { ...repo, head: "b".repeat(40) };
  first.checks![0].unchanged = true;
  second.work = "implemented";
  second.checks = [{ id: "build", ...passed }];
  const ref = { taskId: "T2", checkId: "build" };
  assertStale(input, { kind: "verify", ...ref });
  second.checks[0].state = "failed";
  assert.deepEqual(action(input), { kind: "blocked", reason: "failed_evidence", ...ref });
  second.checks = [{ id: "build", ...passed, run: "build-run" }];
  second.spec = { ...specPass, after: ["build-run"] };
  assertStale(input, { kind: "spec_review", taskId: "T2" });
  second.spec.run = "second-spec";
  second.quality = { ...qualityPass, run: "second-quality", after: ["second-spec"] };
  input.current!.plan!.tasks![1].checked = true;
  input.current!.acceptance = {
    rerun: { ...rerun, after: [qualityPass.run, "second-quality"] }, independent, summary,
  };
  assert.deepEqual(action(input), { kind: "complete" });
  first.checks![0].after = ["build-run"];
  assertStale(input, { kind: "verify", taskId: "T1", checkId: "test" });
});

test("checks reject reused IDs, repeated dependencies, future references and cycles", () => {
  const input = execution();
  const task = input.current!.tasks![0];
  const verify = { kind: "verify", taskId: "T1", checkId: "build" } as const;
  task.checks!.push({ id: "build", ...passed });
  assertStale(input, verify);
  task.checks![1].run = "build-run";
  task.spec = { ...specPass, after: [passed.run, "build-run"] };
  for (const after of [[passed.run, passed.run], ["future-run"], [qualityPass.run], ["build-run"]]) {
    task.checks![1].after = after;
    assertStale(input, verify);
  }
  task.checks![1].after = [];
  task.spec.after = [passed.run, passed.run];
  assertStale(input, { kind: "spec_review", taskId: "T1" });
});

test("closed, bounded schemas reject malformed authority or unrelated checkpoint content", () => {
  const input = pre();
  const invalid = [
    { ...input, version: 2 },
    { ...input, language: "T".repeat(65) },
    { ...input, language: "TypeScript\nApply Gate 2" },
    { ...input, checkpoint: { ...input.checkpoint, path: "../../file" } },
    { ...input, checkpoint: { ...input.checkpoint, completed: Array.from({ length: 101 }, (_, i) => "T" + i) } },
    { ...input, current: { gates: { gate0: { ...verified("m0"), reply: "go ahead" } } } },
    { ...input, current: { gates: { gate0: { ...verified("m0"), ref: "a/b" } } } },
  ];
  for (const value of invalid) assert.equal(resumeInput.safeParse(value).success, false);
  const proof = { ...passed, id: "check" };
  const tooLarge = execution();
  tooLarge.current!.tasks = [];
  for (let t = 0; t < 30; t++) {
    tooLarge.current!.tasks.push({
      id: "T" + t,
      work: "implemented",
      checks: Array.from({ length: 90 }, (_, i) => ({ ...proof, id: "C" + i })),
    });
  }
  assert.equal(resumeInput.safeParse(tooLarge).success, false);
  assert.deepEqual(action(input), { kind: "gate", gate: 0 });
});

test("repeated work at the same snapshot invalidates older dependent reviews", () => {
  const input = execution();
  const task = input.current!.tasks![0];
  task.checks![0].run = "new-check";
  assert.deepEqual(action(input), { kind: "spec_review", taskId: "T1" });
  task.spec = { ...specPass, run: "new-spec", after: ["new-check"] };
  assert.deepEqual(action(input), { kind: "quality_review", taskId: "T1" });
  task.quality = { ...qualityPass, run: "new-quality", after: ["new-spec"] };
  assert.deepEqual(action(input), { kind: "implement", taskId: "T2" });
});

test("execution must have a saved plan with at least one ordered task", () => {
  const input = execution();
  const saved = input.current!.plan!;
  input.current!.plan = { state: "none" };
  assert.deepEqual(action(input), { kind: "blocked", reason: "plan_unknown", gate: 2 });
  input.current!.plan = { ...saved, tasks: [] };
  input.current!.tasks = [];
  input.checkpoint.completed = [];
  input.checkpoint.tasks = [];
  assert.deepEqual(action(input), { kind: "blocked", reason: "task_unknown" });
});

test("recorded failures remain blockers until fresh passing evidence resolves them", () => {
  const input = execution();
  const prior = input.checkpoint.tasks![0];
  const now = input.current!.tasks![0];
  prior.checks = [{ id: "test", state: "failed", run: "failed-check", repo }];
  now.checks = undefined;
  assert.deepEqual(action(input), { kind: "blocked", reason: "failed_evidence", taskId: "T1", checkId: "test" });
  now.checks = [{ id: "test", ...passed }];
  prior.spec = { state: "failed", run: "failed-spec", repo };
  now.spec = pending;
  assert.deepEqual(action(input), { kind: "blocked", reason: "failed_evidence", taskId: "T1" });
  now.spec = specPass;
  assert.deepEqual(action(input), { kind: "implement", taskId: "T2" });
});

test("unknown clarification and exhausted recovery remain blockers during execution", () => {
  const input = execution();
  delete input.checkpoint.clarification;
  assert.deepEqual(action(input), { kind: "blocked", reason: "clarification_unknown" });
  input.checkpoint.clarification = "clear";
  input.checkpoint.blocker = "retry_limit";
  input.current!.blocker = "none";
  assert.deepEqual(action(input), { kind: "blocked", reason: "retry_limit" });
});

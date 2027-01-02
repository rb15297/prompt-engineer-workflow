import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

// Keep this helper aligned with the v1 refine in workflows/resume.ts:
// Buffer.byteLength(JSON.stringify(expanded)) must use the same 128 KiB ceiling.
const SIZE_LIMIT = 128 * 1024;
type Repo = Input["checkpoint"]["repo"];
type Proof = NonNullable<NonNullable<Input["current"]>["tasks"]>[number]["spec"];
type CompactProof = {
  state: "passed" | "pending" | "failed" | "unknown";
  snapshot?: string;
  run?: string;
  after?: string[];
  unchanged?: boolean;
};
type CompactTask = {
  id: string;
  work: "pending" | "in_progress" | "implemented" | "unknown";
  checks?: Array<CompactProof & { id: string }>;
  spec?: CompactProof;
  quality?: CompactProof;
};
type CompactCheckpoint = {
  version: 1;
  language: string;
  plan: { path?: string; state: "none" | "draft" | "saved" | "unknown"; revision?: string };
  task: string;
  role: string;
  snapshots: Record<string, NonNullable<Repo>>;
  checkpoint: Omit<Input["checkpoint"], "repo" | "tasks" | "plan"> & {
    repo?: string;
    plan?: { state: "none" | "draft" | "saved" | "unknown"; revision?: string };
    tasks?: CompactTask[];
  };
  pending: Array<{ task: string; role: string; id?: string }>;
  trial?: unknown;
};

// The checkpoint claims completion but independent observations lack both reviews.
function conflictingSpec(): Input {
  const input = execution();
  const task = input.current!.tasks![0];
  task.checks = [{ id: "test", ...passed }];
  task.spec = pending;
  task.quality = pending;
  return input;
}

function pendingSpec(): Input {
  const input = conflictingSpec();
  input.checkpoint.completed = [];
  input.checkpoint.tasks = [{
    id: "T1", work: "implemented", checks: [{ id: "test", ...passed }],
    spec: pending, quality: pending,
  }];
  input.current!.plan!.tasks![0].checked = false;
  return input;
}

function snapshotKey(value: NonNullable<Repo>) {
  return JSON.stringify(value);
}

function compactProof(proof: Proof | undefined, snapshots: Record<string, NonNullable<Repo>>, intern: Map<string, string>): CompactProof | undefined {
  if (!proof) return undefined;
  const { repo: proofRepo, ...rest } = proof;
  if (!proofRepo) return rest;
  const key = snapshotKey(proofRepo);
  let id = intern.get(key);
  if (!id) {
    id = "s" + (intern.size + 1);
    intern.set(key, id);
    snapshots[id] = proofRepo;
  }
  return { ...rest, snapshot: id };
}

function compactCheckpoint(input: Input, extras: Partial<Pick<CompactCheckpoint, "plan" | "task" | "role" | "pending" | "trial">> = {}): CompactCheckpoint {
  const snapshots: Record<string, NonNullable<Repo>> = {};
  const intern = new Map<string, string>();
  const internRepo = (value: NonNullable<Repo>) => {
    const key = snapshotKey(value);
    let id = intern.get(key);
    if (!id) {
      id = "s" + (intern.size + 1);
      intern.set(key, id);
      snapshots[id] = value;
    }
    return id;
  };
  const { repo: checkpointRepo, tasks, plan, ...checkpointRest } = input.checkpoint;
  return {
    version: 1,
    language: input.language,
    plan: extras.plan ?? { path: "docs/plans/example.md", state: plan?.state ?? "unknown", revision: plan?.revision },
    task: extras.task ?? "T1",
    role: extras.role ?? "spec_review",
    snapshots,
    checkpoint: {
      ...checkpointRest,
      plan,
      repo: checkpointRepo ? internRepo(checkpointRepo) : undefined,
      tasks: tasks?.map(task => ({
        id: task.id,
        work: task.work,
        checks: task.checks?.map(check => ({ id: check.id, ...compactProof(check, snapshots, intern)! })),
        spec: compactProof(task.spec, snapshots, intern),
        quality: compactProof(task.quality, snapshots, intern),
      })),
    },
    pending: extras.pending ?? [{ task: "T1", role: "spec" }],
    trial: extras.trial,
  };
}

function stopForReconciliation(reason: string): never {
  throw new Error("stop for reconciliation: " + reason);
}

function resolveSnapshot(snapshots: Record<string, NonNullable<Repo>>, id: string) {
  if (!Object.hasOwn(snapshots, id)) stopForReconciliation("missing snapshot " + id);
  return snapshots[id];
}

function expandProof(proof: CompactProof | undefined, snapshots: Record<string, NonNullable<Repo>>): Proof {
  if (!proof) return proof;
  const { snapshot, ...rest } = proof;
  if (proof.state === "passed" && snapshot === undefined) {
    stopForReconciliation("passed proof missing snapshot");
  }
  if (snapshot === undefined) return rest;
  return { ...rest, repo: resolveSnapshot(snapshots, snapshot) };
}

function expandCompact(compact: CompactCheckpoint, current: Input["current"]): Input {
  if (compact.version !== 1) stopForReconciliation("unsupported compact version");
  const { trial: _trial, plan, snapshots, checkpoint, language } = compact;
  void _trial;
  void plan;
  const expanded: Input = {
    version: 1,
    language,
    checkpoint: {
      ...checkpoint,
      repo: checkpoint.repo === undefined ? undefined : resolveSnapshot(snapshots, checkpoint.repo),
      tasks: checkpoint.tasks?.map(task => ({
        id: task.id,
        work: task.work,
        checks: task.checks?.map(check => ({ id: check.id, ...expandProof(check, snapshots)! })),
        spec: expandProof(task.spec, snapshots),
        quality: expandProof(task.quality, snapshots),
      })),
    },
    current,
  };
  // Same encoding and 128 KiB ceiling as the v1 refine in workflows/resume.ts.
  const encoded = JSON.stringify(expanded);
  if (Buffer.byteLength(encoded) > SIZE_LIMIT) stopForReconciliation("expanded evidence exceeds the size limit");
  const parsed = resumeInput.safeParse(expanded);
  if (!parsed.success) stopForReconciliation("expanded evidence is not valid v1 input");
  return parsed.data;
}

function compactAction(compact: CompactCheckpoint, current: Input["current"]) {
  return action(expandCompact(compact, current));
}

function assertExpandedCheckpointProofs(expanded: Input, original: Input) {
  const compactTask = original.checkpoint.tasks![0];
  const expandedTask = expanded.checkpoint.tasks![0];
  assert.deepEqual(expandedTask.checks![0].repo, compactTask.checks![0].repo);
  assert.equal(expandedTask.checks![0].run, compactTask.checks![0].run);
  assert.deepEqual(expandedTask.checks![0].after, compactTask.checks![0].after);
  assert.equal("snapshot" in expandedTask.checks![0], false);
  assert.deepEqual(expandedTask.spec, compactTask.spec);
  assert.deepEqual(expandedTask.spec!.repo, compactTask.spec!.repo);
  assert.equal(expandedTask.spec!.run, compactTask.spec!.run);
  assert.deepEqual(expandedTask.spec!.after, compactTask.spec!.after);
  assert.equal("snapshot" in expandedTask.spec!, false);
  assert.deepEqual(expandedTask.quality, compactTask.quality);
  assert.deepEqual(expandedTask.quality!.repo, compactTask.quality!.repo);
  assert.equal(expandedTask.quality!.run, compactTask.quality!.run);
  assert.deepEqual(expandedTask.quality!.after, compactTask.quality!.after);
  assert.equal("snapshot" in expandedTask.quality!, false);
}

test("documented compact handoff round-trips an unchecked task awaiting both reviews", () => {
  const original = pendingSpec();
  const skill = readFileSync(new URL("../skills/rpbw-handoff/SKILL.md", import.meta.url), "utf8");
  const example = /```json\r?\n([\s\S]*?)\r?\n```/.exec(skill);
  assert.ok(example, "missing compact checkpoint example");
  const compact = JSON.parse(example[1]
    .replaceAll("<40-hex SHA>", repo.head)
    .replaceAll("<64-hex digest>", digest));
  const generated = compactCheckpoint(original, { trial: { id: "M3", note: "local only" } });
  assert.deepEqual(JSON.parse(JSON.stringify(generated)), compact);
  const expanded = expandCompact(compact, original.current);
  assert.deepEqual(expanded, original);
  assert.deepEqual(run(expanded).discrepancies, []);
  assert.deepEqual(action(expanded), { kind: "spec_review", taskId: "T1" });
});

test("compact completion claims cannot override pending reviews in current observations", () => {
  const original = conflictingSpec();
  assert.deepEqual(action(original), { kind: "spec_review", taskId: "T1" });
  const compact = compactCheckpoint(original, { trial: { id: "M3", note: "local only" } });
  assert.equal(Object.keys(compact.snapshots).length, 1);
  assert.equal(compact.checkpoint.repo, "s1");
  assert.equal(compact.checkpoint.tasks![0].checks![0].snapshot, "s1");
  assert.equal("repo" in compact.checkpoint.tasks![0].checks![0], false);
  assert.equal(compact.checkpoint.tasks![0].spec!.snapshot, "s1");
  assert.equal(compact.checkpoint.tasks![0].spec!.run, original.checkpoint.tasks![0].spec!.run);
  assert.deepEqual(compact.checkpoint.tasks![0].spec!.after, original.checkpoint.tasks![0].spec!.after);
  assert.equal("repo" in compact.checkpoint.tasks![0].spec!, false);
  assert.equal(compact.checkpoint.tasks![0].quality!.snapshot, "s1");
  assert.equal(compact.checkpoint.tasks![0].quality!.run, original.checkpoint.tasks![0].quality!.run);
  assert.deepEqual(compact.checkpoint.tasks![0].quality!.after, original.checkpoint.tasks![0].quality!.after);
  assert.equal("repo" in compact.checkpoint.tasks![0].quality!, false);
  const expanded = expandCompact(compact, original.current);
  assert.equal("trial" in expanded, false);
  assert.deepEqual(expanded.checkpoint.repo, repo);
  assert.deepEqual(expanded.checkpoint.tasks![0].checks![0].repo, repo);
  assertExpandedCheckpointProofs(expanded, original);
  assert.deepEqual(expanded.current!.gates, original.current!.gates);
  assert.deepEqual(expanded.checkpoint.gates, compact.checkpoint.gates);
  assert.deepEqual(compactAction(compact, original.current), action(original));
  assert.deepEqual(compactAction(compact, original.current), { kind: "spec_review", taskId: "T1" });
});

test("legacy resume fixtures without a compact block still reconcile", () => {
  const input = pendingSpec();
  assert.deepEqual(action(input), { kind: "spec_review", taskId: "T1" });
  const legacy = pre();
  legacy.checkpoint.profile = undefined;
  assert.deepEqual(action(legacy), { kind: "choose_profile" });
});

function assertMissingSnapshot(mutate: (compact: CompactCheckpoint) => void) {
  const original = conflictingSpec();
  const compact = compactCheckpoint(original);
  mutate(compact);
  const before = JSON.stringify(compact);
  assert.throws(() => expandCompact(compact, original.current), /stop for reconciliation: missing snapshot/);
  assert.equal(JSON.stringify(compact), before);
}

test("unknown snapshot IDs stop for reconciliation", () => {
  assertMissingSnapshot(compact => { compact.checkpoint.repo = "absent"; });
  assertMissingSnapshot(compact => { compact.checkpoint.tasks![0].checks![0].snapshot = "missing"; });
  assertMissingSnapshot(compact => { compact.checkpoint.tasks![0].spec!.snapshot = "missing-spec"; });
  assertMissingSnapshot(compact => { compact.checkpoint.tasks![0].quality!.snapshot = "missing-quality"; });
});

test("inherited snapshot keys stop as missing references", () => {
  assertMissingSnapshot(compact => { compact.checkpoint.repo = "toString"; });
  assertMissingSnapshot(compact => { compact.checkpoint.tasks![0].checks![0].snapshot = "toString"; });
  assertMissingSnapshot(compact => { compact.checkpoint.tasks![0].spec!.snapshot = "toString"; });
  assertMissingSnapshot(compact => { compact.checkpoint.tasks![0].quality!.snapshot = "toString"; });
});

test("a passed compact proof without a snapshot ID stops for reconciliation", () => {
  const original = conflictingSpec();
  const compact = compactCheckpoint(original);
  delete compact.checkpoint.tasks![0].spec!.snapshot;
  const before = JSON.stringify(compact);
  assert.throws(() => expandCompact(compact, original.current), /stop for reconciliation/);
  assert.equal(JSON.stringify(compact), before);
  const checkCompact = compactCheckpoint(original);
  delete checkCompact.checkpoint.tasks![0].checks![0].snapshot;
  const checkBefore = JSON.stringify(checkCompact);
  assert.throws(() => expandCompact(checkCompact, original.current), /stop for reconciliation/);
  assert.equal(JSON.stringify(checkCompact), checkBefore);
  const qualityCompact = compactCheckpoint(original);
  delete qualityCompact.checkpoint.tasks![0].quality!.snapshot;
  const qualityBefore = JSON.stringify(qualityCompact);
  assert.throws(() => expandCompact(qualityCompact, original.current), /stop for reconciliation/);
  assert.equal(JSON.stringify(qualityCompact), qualityBefore);
});

test("duplicate runs stay stale after compact expansion", () => {
  const original = conflictingSpec();
  original.current!.tasks![0].spec = { ...specPass, run: passed.run };
  const compact = compactCheckpoint(original);
  const expanded = expandCompact(compact, original.current);
  assertExpandedCheckpointProofs(expanded, original);
  assert.deepEqual(compactAction(compact, original.current), action(original));
  assertStale(expanded, { kind: "spec_review", taskId: "T1" });
});

test("a changed snapshot stays stale after compact expansion", () => {
  const original = conflictingSpec();
  original.current!.tasks![0].checks = [{ id: "test", ...passed, repo: { ...repo, head: "b".repeat(40) } }];
  const compact = compactCheckpoint(original);
  const expanded = expandCompact(compact, original.current);
  assertExpandedCheckpointProofs(expanded, original);
  assert.deepEqual(compactAction(compact, original.current), action(original));
  assert.deepEqual(compactAction(compact, original.current), { kind: "verify", taskId: "T1", checkId: "test" });
  assert.deepEqual(run(expanded).discrepancies, ["verification_stale"]);
});

test("conflicting profiles still block after compact expansion", () => {
  const original = pendingSpec();
  original.current!.profile = "pending";
  const compact = compactCheckpoint(original);
  assert.deepEqual(compactAction(compact, original.current), { kind: "blocked", reason: "profile_conflict" });
  assert.deepEqual(compactAction(compact, original.current), action(original));
});

test("material plan changes still block after compact expansion", () => {
  const original = pendingSpec();
  original.current!.plan!.comparison = "material";
  const compact = compactCheckpoint(original);
  assert.deepEqual(compactAction(compact, original.current), { kind: "blocked", reason: "plan_changed", gate: 2 });
  assert.deepEqual(compactAction(compact, original.current), action(original));
});

test("missing proof still requests the pending review after compact expansion", () => {
  const original = pendingSpec();
  original.current!.tasks![0].checks = undefined;
  original.current!.tasks![0].spec = pending;
  const compact = compactCheckpoint(original);
  assert.deepEqual(compactAction(compact, original.current), action(original));
  assert.deepEqual(compactAction(compact, original.current), { kind: "verify", taskId: "T1" });
});

test("copied approvals without independent current gates stay approval_unknown", () => {
  const original = pendingSpec();
  original.checkpoint.gates = { gate0: "approved", gate1: "approved", gate2: "approved" };
  original.current!.gates = undefined;
  const compact = compactCheckpoint(original);
  assert.deepEqual(compact.checkpoint.gates, { gate0: "approved", gate1: "approved", gate2: "approved" });
  const expanded = expandCompact(compact, original.current);
  assert.equal(expanded.current!.gates, undefined);
  assert.deepEqual(expanded.checkpoint.gates, compact.checkpoint.gates);
  assert.deepEqual(compactAction(compact, original.current), { kind: "blocked", reason: "approval_unknown", gate: 0 });
  assert.deepEqual(compactAction(compact, original.current), action(original));
});

test("expansion that exceeds 128 KiB stops without truncating evidence", () => {
  const original = pendingSpec();
  const compact = compactCheckpoint(original);
  const bulky = "e".repeat(64);
  compact.snapshots.s1 = { ...repo, staged: bulky, unstaged: bulky, untracked: bulky };
  compact.checkpoint.tasks = Array.from({ length: 40 }, (_, t) => ({
    id: "T" + t,
    work: "implemented" as const,
    checks: Array.from({ length: 40 }, (_, i) => ({
      id: "C" + i, state: "passed" as const, snapshot: "s1", run: "r" + t + "-" + i,
    })),
  }));
  const before = JSON.stringify(compact);
  assert.ok(Buffer.byteLength(before) < SIZE_LIMIT);
  const oversized = {
    version: 1 as const,
    language: original.language,
    checkpoint: {
      ...original.checkpoint,
      tasks: compact.checkpoint.tasks!.map(task => ({
        id: task.id,
        work: task.work,
        checks: task.checks!.map(check => ({
          id: check.id, state: check.state, run: check.run, repo: compact.snapshots.s1,
        })),
      })),
    },
    current: original.current,
  };
  assert.ok(Buffer.byteLength(JSON.stringify(oversized)) > SIZE_LIMIT);
  assert.equal(resumeInput.safeParse(oversized).success, false);
  assert.throws(() => expandCompact(compact, original.current), /stop for reconciliation: expanded evidence exceeds the size limit/);
  assert.equal(JSON.stringify(compact), before);
  assert.equal(compact.checkpoint.tasks.length, 40);
  assert.equal(compact.checkpoint.tasks[0].checks!.length, 40);
});

import { z } from "zod";

function object<T extends z.ZodRawShape>(shape: T) {
  return z.strictObject(shape, { error: "Invalid resume object fields" });
}
const id = z.string().regex(/^[\w.-]{1,64}$/);
const digest = z.string().regex(/^[\da-f]{64}$/);
const revision = z.union([z.string().regex(/^[\da-f]{40}$/), digest]);
const profile = z.enum(["standard", "enhanced", "pending", "unknown"]);
const phase = z.enum(["rewrite", "research", "planning", "execution"]);
const gate = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const fingerprint = z.union([z.literal("clean"), z.literal("unknown"), digest]);
const repo = object({
  branch: z.string().min(1).max(255).refine(s => !/\p{Cc}/u.test(s)),
  head: revision, staged: fingerprint, unstaged: fingerprint, untracked: fingerprint,
});
const proofFields = {
  state: z.enum(["passed", "pending", "failed", "unknown"]),
  repo: repo.optional(),
  run: id.optional(),
  after: z.array(id).max(100).optional(),
  // An earlier pass can survive unrelated edits only with independent comparison.
  unchanged: z.boolean().optional(),
};
const proof = object(proofFields);
const unique = <T>(items: T[]) => new Set(items).size === items.length;
const list = <T extends z.ZodType>(item: T) => z.array(item).max(100);
const task = object({
  id,
  work: z.enum(["pending", "in_progress", "implemented", "unknown"]),
  checks: list(object({ id, ...proofFields })).refine(xs => unique(xs.map(x => x.id))).optional(),
  spec: proof.optional(),
  quality: proof.optional(),
});
const tasks = list(task).refine(xs => unique(xs.map(x => x.id)));
const plan = {
  state: z.enum(["none", "draft", "saved", "unknown"]),
  revision: revision.optional(),
};
const decision = z.enum(["none", "gate0", "gate1", "gate2", "unknown"]);
const claimed = z.enum(["approved", "pending", "unknown"]).optional();
const observed = z.discriminatedUnion("state", [
  object({
    state: z.literal("verified"), ref: id,
    reply: z.string().max(128).refine(text => ["yes", "go"].includes(text.trim().toLowerCase())),
    planRevision: revision.optional(),
  }),
  object({ state: z.enum(["pending", "unknown", "conflicting", "revoked"]) }),
]).optional();
const blocker = z.enum(["none", "failed", "discrepancy", "unknown", "retry_limit"]);
const ordered = list(object({ id, checked: z.boolean() })).refine(xs => unique(xs.map(x => x.id)));
export const resumeInput = object({
  version: z.literal(1),
  language: z.string().regex(/^[\w .+#-]{1,64}$/).refine(s => !!s.trim()),
  checkpoint: object({
    profile: profile.optional(), phase, clarification: z.enum(["clear", "pending", "unknown"]).optional(),
    gates: object({ gate0: claimed, gate1: claimed, gate2: claimed }).optional(),
    repo: repo.optional(), plan: object(plan).optional(),
    completed: list(id).refine(unique).optional(), tasks: tasks.optional(), blocker: blocker.optional(),
  }),
  current: object({
    profile: profile.optional(),
    gates: object({ gate0: observed, gate1: observed, gate2: observed }).optional(),
    repo: repo.optional(),
    plan: object({
      ...plan, approvedRevision: revision.optional(), comparedRevision: revision.optional(),
      comparison: z.enum(["same", "progress", "material", "unknown"]).optional(),
      openDecisions: z.enum(["yes", "no", "unknown"]).optional(),
      tasks: ordered.optional(),
    }).optional(),
    research: z.enum(["complete", "incomplete", "unknown"]).optional(),
    change: decision.optional(), tasks: tasks.optional(), blocker: blocker.optional(),
    acceptance: object({ rerun: proof.optional(), independent: proof.optional(), summary: proof.optional() }).optional(),
  }).optional(),
}).refine(value => Buffer.byteLength(JSON.stringify(value)) <= 128 * 1024, "Resume evidence exceeds the size limit");

const reason = z.enum([
  "profile_conflict", "clarification_unknown", "approval_unknown", "approval_conflict",
  "approval_changed", "phase_conflict", "repository_unknown", "branch_changed", "revision_changed",
  "working_changes", "plan_unknown", "plan_changed", "decisions_unknown", "research_unknown",
  "task_conflict", "task_unknown", "failed_evidence", "checkpoint_blocked", "change_unknown",
  "verification_missing", "verification_stale", "retry_limit",
]);
const kind = z.enum([
  "choose_profile", "clarify", "gate", "research", "plan", "resolve_decision", "implement",
  "verify", "spec_review", "quality_review", "complete_task", "acceptance", "independent_review",
  "summary", "complete",
]);
const reference = { gate: gate.optional(), taskId: id.optional(), checkId: id.optional() };
export const resumeOutput = object({
  version: z.literal(1), workflow: z.literal("rpbw_resume"), language: z.string(),
  profile, phase, status: z.enum(["ready", "blocked"]), discrepancies: z.array(reason),
  nextAction: z.discriminatedUnion("kind", [
    object({ kind, ...reference }),
    object({ kind: z.literal("blocked"), reason, ...reference }),
  ]),
});

type Input = z.infer<typeof resumeInput>;
type Repository = z.infer<typeof repo>;
type Proof = z.infer<typeof proof>;
type Output = z.infer<typeof resumeOutput>;
type Reason = z.infer<typeof reason>;
type Reference = { gate?: z.infer<typeof gate>; taskId?: string; checkId?: string };

const working = ["staged", "unstaged", "untracked"] as const;
function repoDifference(before: Repository | undefined, now: Repository | undefined): Reason | undefined {
  if (!before || !now) return "repository_unknown";
  if (before.branch !== now.branch) return "branch_changed";
  if (before.head !== now.head) return "revision_changed";
  for (const key of working) {
    if (before[key] === "unknown" || now[key] === "unknown") return "repository_unknown";
    if (before[key] !== now[key]) return "working_changes";
  }
}

function evidenceStatus(evidence: Proof | undefined, now: Repository, earlier = false) {
  if (evidence?.state === "failed") return "failed";
  if (evidence?.state !== "passed") return "missing";
  if (!evidence.repo || working.some(key => evidence.repo?.[key] === "unknown")) return "stale";
  if (!repoDifference(evidence.repo, now)) return "passed";
  return earlier && evidence.unchanged === true && evidence.repo.branch === now.branch ? "passed" : "stale";
}

function unresolvedFailure(recorded: Proof | undefined, observed: Proof | undefined, now: Repository) {
  return recorded?.state === "failed" &&
    (!observed?.run || observed.run === recorded.run || evidenceStatus(observed, now) !== "passed");
}

function follows(evidence: Proof | undefined, runs: (string | undefined)[]): boolean {
  const after = evidence?.after;
  return !!evidence?.run && !!after && unique(runs) && after.length === runs.length &&
    runs.every(run => run !== undefined && run !== evidence.run && after.includes(run));
}

const phases = phase.options;
const keys = ["gate0", "gate1", "gate2"] as const;
const gates = [0, 1, 2] as const;
const distinct = (value?: z.infer<typeof profile>): value is "standard" | "enhanced" =>
  value === "standard" || value === "enhanced";

export function reconcile({ language, checkpoint, current }: Input): Output {
  const recorded = checkpoint.profile ?? "unknown";
  const observedProfile = current?.profile;
  const selected = recorded === "unknown" && distinct(observedProfile) ? observedProfile : recorded;
  let boundary = checkpoint.phase;
  const ready = (action: z.infer<typeof kind>, ref: Reference = {}, discrepancy?: Reason): Output => ({
    version: 1, workflow: "rpbw_resume", language, profile: selected, phase: boundary,
    status: "ready", discrepancies: discrepancy ? [discrepancy] : [], nextAction: { kind: action, ...ref },
  });
  const blocked = (why: Reason, ref: Reference = {}): Output => ({
    version: 1, workflow: "rpbw_resume", language, profile: selected, phase: boundary,
    status: "blocked", discrepancies: [why], nextAction: { kind: "blocked", reason: why, ...ref },
  });

  if (selected === "pending") return ready("choose_profile");
  if (distinct(recorded) && observedProfile !== recorded && (observedProfile === "pending" || distinct(observedProfile))) {
    return blocked("profile_conflict");
  }
  if (selected === "unknown") return ready("choose_profile");
  if (checkpoint.clarification === "pending") return ready("clarify");
  if (checkpoint.clarification !== "clear") {
    return blocked("clarification_unknown");
  }

  const refs = new Set<string>();
  let next: z.infer<typeof gate> | undefined;
  for (const number of gates) {
    const key = keys[number];
    const claim = checkpoint.gates?.[key];
    const observation = current?.gates?.[key];
    if (current?.change === key || observation?.state === "revoked") return blocked("approval_changed", { gate: number });
    if (observation?.state === "conflicting") return blocked("approval_conflict", { gate: number });
    if (observation?.state !== "verified") {
      if (claim !== "pending") return blocked("approval_unknown", { gate: number });
      if (phases.indexOf(checkpoint.phase) !== number ||
          keys.slice(number + 1).some(later =>
            checkpoint.gates?.[later] === "approved" || current?.gates?.[later]?.state === "verified")) {
        return blocked("phase_conflict", { gate: number });
      }
      next = number;
      break;
    }
    if (claim === "pending" || refs.has(observation.ref)) return blocked("approval_conflict", { gate: number });
    if (phases.indexOf(checkpoint.phase) <= number) return blocked("phase_conflict", { gate: number });
    refs.add(observation.ref);
  }

  if (next === 0) return ready("gate", { gate: 0 });
  const now = current?.repo;
  const initialSnapshot = checkpoint.phase === "research" && checkpoint.plan?.state === "none" && !checkpoint.repo;
  const difference = repoDifference(initialSnapshot ? now : checkpoint.repo, now);
  if (difference || !now) return blocked(difference ?? "repository_unknown");
  if (current?.change === "unknown" || (next === undefined && current?.change !== "none")) return blocked("change_unknown");
  if (checkpoint.blocker === "retry_limit" || current?.blocker === "retry_limit") return blocked("retry_limit");
  if (checkpoint.blocker && checkpoint.blocker !== "none" && current?.blocker !== "none") return blocked("checkpoint_blocked");
  if (current?.blocker && current.blocker !== "none") return blocked("checkpoint_blocked");

  if (next === 1) {
    boundary = "research";
    if (current?.research === "complete") return ready("gate", { gate: 1 });
    return current?.research === "incomplete" ? ready("research") : blocked("research_unknown");
  }

  const oldPlan = checkpoint.plan;
  const active = current?.plan;
  if (active?.comparison === "material") return blocked("plan_changed", { gate: 2 });
  if (next === 2) {
    boundary = "planning";
    if (!active || active.state === "unknown") return blocked("plan_unknown");
    if (active.state === "draft" || active.state === "none") return ready("plan");
    if (active.openDecisions === "yes") return ready("resolve_decision");
    if (active.openDecisions !== "no") return blocked("decisions_unknown");
    if (!active.revision) return blocked("plan_unknown");
    return ready("gate", { gate: 2 });
  }

  const approval = current?.gates?.gate2;
  if (!active || active.state !== "saved" || !active.revision || !active.approvedRevision ||
      oldPlan?.state !== "saved" || !oldPlan.revision || approval?.state !== "verified" || !approval.planRevision) {
    return blocked("plan_unknown", { gate: 2 });
  }
  if (active.approvedRevision !== approval.planRevision ||
      (active.comparison !== "progress" &&
        (active.revision !== active.approvedRevision || oldPlan.revision !== active.revision))) {
    return blocked("plan_changed", { gate: 2 });
  }
  if (active.comparison !== "same" && active.comparison !== "progress") return blocked("plan_unknown");
  if (active.comparison === "progress" && oldPlan.revision !== active.approvedRevision &&
      oldPlan.revision !== active.revision && active.comparedRevision !== oldPlan.revision) {
    return blocked("plan_changed", { gate: 2 });
  }
  if (active.openDecisions === "yes") return blocked("plan_changed", { gate: 2 });
  if (active.openDecisions !== "no") return blocked("decisions_unknown");

  boundary = "execution";
  if (!active.tasks?.length || !current?.tasks) return blocked("task_unknown");
  const ids = new Set(active.tasks.map(t => t.id));
  const observedTasks = new Map(current.tasks.map(t => [t.id, t]));
  const recordedTasks = new Map(checkpoint.tasks?.map(t => [t.id, t]));
  const completed = new Set(checkpoint.completed);
  if ([...observedTasks.keys(), ...recordedTasks.keys(), ...completed].some(key => !ids.has(key))) {
    return blocked("task_conflict");
  }

  // Only current passes count. Requiring earlier prerequisites rules out cycles.
  const acceptedRuns = new Set<string>();
  function recordRun(evidence: Proof | undefined, prerequisites?: (string | undefined)[]) {
    if (!evidence?.run || acceptedRuns.has(evidence.run)) return false;
    const after = evidence.after ?? [];
    if (!unique(after) || !after.every(run => acceptedRuns.has(run))) return false;
    if (prerequisites && !follows(evidence, prerequisites)) return false;
    acceptedRuns.add(evidence.run);
    return true;
  }

  const qualityRuns: string[] = [];
  for (const [index, planned] of active.tasks.entries()) {
    const { id: taskId, checked } = planned;
    const ref = { taskId };
    const task = observedTasks.get(taskId);
    const prior = recordedTasks.get(taskId);
    if (!task || task.work === "unknown") return blocked("task_unknown", ref);
    const claimedDone = checked || completed.has(taskId);
    if (claimedDone && task.work !== "implemented") return blocked("task_conflict", ref);
    const currentChecks = new Map(task.checks?.map(check => [check.id, check]));
    for (const check of prior?.checks ?? []) {
      if (unresolvedFailure(check, currentChecks.get(check.id), now)) {
        return blocked("failed_evidence", { taskId, checkId: check.id });
      }
    }
    if (unresolvedFailure(prior?.spec, task.spec, now) || unresolvedFailure(prior?.quality, task.quality, now)) {
      return blocked("failed_evidence", ref);
    }
    const failedCheck = task.checks?.find(check => check.state === "failed");
    if (failedCheck) return blocked("failed_evidence", { taskId, checkId: failedCheck.id });
    if (task.spec?.state === "failed" || task.quality?.state === "failed") return blocked("failed_evidence", ref);
    if (task.work !== "implemented") {
      const laterStarted = active.tasks.slice(index + 1).some(entry => {
        const work = observedTasks.get(entry.id)?.work;
        return entry.checked || completed.has(entry.id) || work === "implemented" || work === "in_progress";
      });
      return laterStarted || prior?.work === "implemented" ? blocked("task_conflict", ref) : ready("implement", ref);
    }

    if (!task.checks?.length) return ready("verify", ref, "verification_missing");
    const checks = new Set(task.checks.map(check => check.id));
    for (const check of prior?.checks ?? []) {
      if (!checks.has(check.id)) return ready("verify", { taskId, checkId: check.id }, "verification_missing");
    }
    for (const check of task.checks) {
      const state = check.run ? evidenceStatus(check, now, checked) : "missing";
      const checkRef = { taskId, checkId: check.id };
      if (state !== "passed" || !recordRun(check)) {
        return ready("verify", checkRef, state === "missing" ? "verification_missing" : "verification_stale");
      }
    }
    const spec = evidenceStatus(task.spec, now, checked);
    if (spec !== "passed" || !recordRun(task.spec, task.checks.map(check => check.run))) {
      return ready("spec_review", ref, spec === "missing" ? undefined : "verification_stale");
    }
    const quality = evidenceStatus(task.quality, now, checked);
    if (quality !== "passed" || !recordRun(task.quality, [task.spec?.run])) {
      return ready("quality_review", ref, quality === "missing" ? undefined : "verification_stale");
    }
    if (!checked) return ready("complete_task", ref);
    qualityRuns.push(task.quality!.run!);
  }

  const finalSteps = [
    ["acceptance", current.acceptance?.rerun],
    ["independent_review", current.acceptance?.independent],
    ["summary", current.acceptance?.summary],
  ] as const;
  let previous: string | undefined;
  for (const [step, evidence] of finalSteps) {
    if (step === "independent_review" && selected !== "enhanced") continue;
    const state = evidenceStatus(evidence, now);
    if (state === "failed") return blocked("failed_evidence");
    const prerequisites = previous ? [previous] : qualityRuns;
    if (state !== "passed" || !recordRun(evidence, prerequisites)) {
      return ready(step, {}, state === "missing" ? undefined : "verification_stale");
    }
    previous = evidence?.run;
  }
  return ready("complete");
}

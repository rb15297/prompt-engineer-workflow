---
name: rpbw-handoff
description: Use when the user asks to pause, transfer, or resume an RPBW workflow in a new agent or fresh chat.
---

# RPBW Handoff

Use this skill to preserve continuity across agents without restarting the approved workflow or treating stale notes as repository truth.

## Passive and active handoff

**Passive handoff** is the sizing guidance already written in a plan's **Agent Handoff** section. It recommends safe boundaries between Phase 3 tasks. It does not create a file or transfer control.

**Active handoff** begins only when the user explicitly asks for a handoff, a new agent, or a fresh chat. Then write `docs/handoffs/YYYY-MM-DD-<feature-slug>.md`, using today's date and the plan's kebab-case feature slug.

You may recommend pausing at a clean boundary—after a task, its reviews, and verification—but do not write a handoff file unless the user says to hand off.

## Outgoing handoff

1. Stop at the safest available boundary. Do not start another task merely to make the handoff look complete.
2. Inspect the current plan and repository state. Run only the verification appropriate to work claimed as complete.
3. Reconcile completed plan checkboxes with actual changes and results.
4. Write the handoff file with:
   - implementation plan path;
   - current phase and gate state;
   - exact task to resume;
   - completed tasks and review status;
   - verification commands and their latest results;
   - unresolved decisions, failures, and escalations;
   - scope constraints, reference implementations, and files that must not change;
   - relevant uncommitted or untracked work.
5. Tell the user where the handoff was saved and stop.

Suggested format:

```markdown
# RPBW Handoff: <feature>

## Plan
`docs/plans/YYYY-MM-DD-<feature-slug>.md`

## Current state
<phase, approved gates, current branch, and boundary reached>

## Resume with
<one exact plan task and its required context>

## Completed work
- <task, spec review, code-quality review, and plan checkbox state>

## Verification
- `<command>` — <result and when run>

## Escalations and open decisions
- <unresolved issue or “None”>

## Constraints and references
- <scope boundary, required patterns, protected files>

## Working tree
- <relevant modified, staged, untracked, or committed work>
```

## Incoming handoff

1. Read the handoff and referenced plan.
2. Run `git status` and inspect relevant diffs and recent commits. Treat the working tree as authoritative when it differs from the handoff.
3. Reconcile the plan checkboxes, verification claims, gate state, and resume task with repository evidence. Report material discrepancies before changing code.
4. Continue from the recorded boundary under the existing Phase 3 rules: use the task's research references, run task-level verification, obtain spec-compliance and code-quality reviews, and update plan checkboxes.
5. Do not rewrite the plan or restart Phase 1 unless the user asks or the evidence shows that the approved context is invalid.

## Gate 2 and split work

If the workflow is handed off before Gate 2, record all Open Decisions and the fact that Phase 3 is not approved. The incoming agent may help resolve those decisions, but must not execute until the plan has no unresolved Open Decisions and the user explicitly replies `yes` or `go` at Gate 2.

If Gate 2 is approved and Phase 3 is split across agents, each handoff must identify one exact next task and include its reference implementation context. Approval carries with the unchanged plan; it does not authorize scope changes or skipped task reviews.

If new evidence introduces an unplanned tradeoff, stop and escalate it. Do not hide a design change inside the handoff or resume work.

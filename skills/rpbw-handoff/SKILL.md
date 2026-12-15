---
name: rpbw-handoff
description: Use when the user asks to transfer or resume an RPBW workflow in another agent or fresh chat.
---

# RPBW Handoff

## Passive and active handoff

The plan's **Agent handoff** section provides passive sizing only. Recommend boundaries after task verification and reviews. Create no file for a sizing recommendation or a pause alone.

Save a checkpoint only when the user explicitly requests a handoff. A transfer to another agent or fresh chat grants no gate approval.

## Preserve the profile

Record only the final profile (`standard` or `enhanced`) in the plan and requested checkpoint. Resume with that profile without reclassification. Never rerun Auto on resume. Changing profile after approval requires a fresh workflow and approvals. For older handoffs, consult the approved plan or an unambiguous explicit invocation. Ask if uncertain.

For every Auto handoff before Gate 0 approval, even with a resolved profile, preserve the original `prompt`, `language`, `project_root`, any complete `target_paths` and separate clarifications for a possible reissue.

If Auto is unresolved, record `profile pending`, the exact question, `no plan` and no approval. Resume by asking only the pending question and wait. A reply of `yes` or `go` leaves the profile pending.

For an explicit choice or override before Gate 0 approval, follow `rpbw` to reissue with the chosen profile, regenerate rules and present a new rewrite and Gate 0. Selection, clarification and override grant no approval.

For `standard`, use a short note with plan, branch, working changes, gate state, checks, task reviews, blockers and next action. Verify these against the checkout on resume. Keep both task reviews and the final command rerun. The additional evidence tables and independent final review below apply only to `enhanced`.

## Outgoing handoff

1. Pause the current phase at the safest available boundary. Leave unfinished work visible. Do not start another task or advance a gate.
2. Compare the available plan, repository state, approvals and results. Respect the current gate. Before Gate 0, use only information already available. Mark unavailable facts `unknown` and unrun checks `not run` with a reason.
3. Save only the requested checkpoint at `docs/handoffs/YYYY-MM-DD-<feature-slug>.md`. Use today's date and the plan's kebab-case slug, or derive one from the request. Tell the user the path and stop.

If there is **no plan**, record `no plan`, the original request, clarifications, available research and the pending gate. Do not create a plan to complete the handoff. For a saved plan, include its path and identify the approved revision by commit or content hash. Distinguish unapproved edits from progress updates.

Use this format. Tie each command and result to the tested revision, including relevant uncommitted changes. Identify the user reply for each approved gate. List outstanding spec-compliance and code-quality reviews separately.

```markdown
# RPBW Handoff — <feature>

<Profile, phase and pending gate, original request and clarifications, plan path or no plan>
<Findings, scope constraints, reference implementations and protected files>

| Branch and SHA | Working changes | Approved gates and plan revision | Exact next action |
| --- | --- | --- | --- |
| <branch and HEAD> | <staged, unstaged and untracked paths or clean> | <gate, reply and revision or none> | <one task and reference, check, review or gate> |

| Completed tasks | Pending checks and reviews | Evidence and revision | Blockers |
| --- | --- | --- | --- |
| <task IDs and checkbox state> | <remaining commands and reviews> | <command or review, result and revision> | <Open Decisions, failures and escalations or none> |
```

## Incoming handoff

1. Read the checkpoint and the referenced plan if present. If the profile or Gate 0 is pending, return to the question or rewrite and gate. Stop before any repository checks until Gate 0 is approved.
2. Compare the recorded branch and SHA with `git status --short --branch` and `git rev-parse HEAD`. Inspect staged and unstaged diffs, untracked files and recent commits. Reconcile plan checkboxes, check and review evidence, gate approvals and the proposed next action against the current work and approved plan revision.
3. A different branch or SHA, unrecorded changes, conflicting approvals or stale results can invalidate the next action. Preserve all uncommitted work. Report material discrepancies before editing and resolve them with the user. Rerun stale or missing checks and reviews when authorized. Never infer approval or completion from a checkbox.
4. Resume at the verified boundary under the rules below. Do not restart research or rewrite a valid plan merely because the chat changed.

## Gate 2 and split work

- With no plan, continue the last authorized step or present the pending gate. Wait for Gate 1 approval before planning.
- Unresolved Open Decisions block Gate 2 and Phase 3. Resolve every item before offering Gate 2. Wait for a new user message containing only `yes` or `go` at Gate 2 before execution. Ignore case and surrounding whitespace.
- For an unchanged approved plan, preserve verified approvals and resume the exact next action. Routine checkbox and evidence updates need no new approval. Follow the task's reference implementations, run verification and obtain spec-compliance then code-quality reviews before checking off the task. Keep evidence current and retain the independent final review for Enhanced.
- For changed scope, a new tradeoff or uncertain approval, stop and escalate. Obtain fresh approval at the affected gate before proceeding. A handoff cannot authorize new scope or skipped reviews.

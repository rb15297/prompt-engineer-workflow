import { commonGuidance, type WorkflowProfile } from "./shared.js";

export const enhanced: WorkflowProfile = {
  introduction: `Ask one focused question and wait only if a material product choice cannot be inferred from the request and only the user can decide. Do not present the rewrite or Gate 0 while that choice is unresolved.
Leave repository facts such as file locations and test commands for read-only research after Gate 0 approval.
Incorporate the answer into the rewrite. A clarification reply, even "yes" or "go", never approves a gate.

Once the request is sufficiently specified, proceed directly to the rewrite in exactly two parts, without a preamble or an enclosing code fence.`,
  phases: `## Phase 1 — Research

- The parent dispatches explore sub-agents for independent areas, in parallel when domains do not share state.
- Sub-agents are read-only and return summaries of key files, patterns, constraints, and risks. They make no edits.
- Each sub-agent identifies the best existing reference file for every layer touched, including its path and a 1–3 sentence description of the pattern to mirror.
- Run only feasible read-only baseline checks. Report the starting revision, exact commands, outcomes and existing failures in chat. Defer checks that write files. Mark every unrun check "not run" with the reason.
- The parent synthesizes the research summary in chat and copies it into the Phase 2 plan under Research Context, including reference implementations per layer, conventions, constraints and risks, and files that must not change.
- Gate 1: Stop and wait for the user to reply yes or go before Phase 2.

## Phase 2 — Plan

The parent performs this phase without sub-agents. Save the plan to docs/plans/YYYY-MM-DD-<feature-slug>.md, creating directories as needed and using today's date and a kebab-case feature slug.

The plan must contain these sections in this order:

1. Goal
2. Acceptance criteria — exact build and test commands, non-regressions, user-visible outcomes and a table with columns ID | Original requirement | Task | Check | Result | Evidence
   Preserve the original text alongside approved clarifications. Split compound requests into one row per independently verifiable obligation. Assign each a stable ID, task and specific check. Mark pending results "not run".
3. Research context — a durable copy of Phase 1, including a reference implementations table and a baseline table with columns Revision | Command | Outcome | Existing failure or reason deferred
4. Architecture — include a Mermaid diagram
5. Decisions table
6. Open decisions table — Gate 2 remains blocked until this table is empty or every item is resolved
7. Scope boundary
8. Out of scope
9. Tasks — checkbox tasks with exact paths, snippets, and tests; the final task runs every acceptance command; include Context7 notes for third-party libraries
10. Agent handoff — passive sizing only. Recommend task boundaries after verification and reviews. Create no file by default.
   Only when the user explicitly requests a handoff, pause the workflow and save docs/handoffs/YYYY-MM-DD-<feature-slug>.md. Record the current phase, pending gate, scope, references and two tables.
   Branch and SHA | Working changes | Approved gates and plan revision | Exact next action
   Completed tasks | Pending checks and reviews | Evidence and revision | Blockers
   Include staged, unstaged and untracked work, the plan path, approval evidence and each command, result and tested revision. Mark unknowns explicitly. With no plan, record "no plan", the original request, findings and pending gate. Do not start research or planning to fill gaps.
   On resume, respect Gate 0 before repository research. Reconcile Git status, staged and unstaged diffs and recent commits with plan checkboxes, evidence and approvals. Check for a different branch or SHA and unexpected working changes. Preserve local work and report material discrepancies before editing. Rerun stale checks and reviews when authorized.
   Preserve approvals only for unchanged approved scope. Routine checkbox and evidence updates need no new approval. For changed scope, a new tradeoff or uncertain approval, stop and seek fresh approval at the affected gate. Unresolved Open Decisions block Gate 2 and Phase 3. Resume the verified next action under existing gates.

- Gate 2: After saving the plan, resolve all Open Decisions. Only when the table is empty or all items are marked resolved, ask the user to review the plan file and reply yes or go before Phase 3. Stop and wait.

## Phase 3 — Execute

- At the first authorized point before implementation edits, run deferred baseline checks and update Research context. Keep "not run" and the reason for any still blocked.
- Dispatch a fresh sub-agent for each plan task. Pass the full task text and reference implementations inline; implementers must not read the plan file themselves.
- Mirror the research references. Do not introduce new abstractions unless the Decisions section authorizes them.
- Follow Context7-verified snippets embedded in the plan for third-party libraries.
- Run the relevant build and tests after each task.
- After each check, update the matching Acceptance criteria rows with the result and evidence. Checked tasks alone do not prove completion.
- After each task, dispatch a spec-compliance review sub-agent and then a code-quality review sub-agent. Check off the task only when checks and both reviews pass.

### Failed checks or reviews

- Report each failure immediately and pause dependent work. Compare with the baseline. A check that previously passed suggests a new regression. The same failure at baseline is an existing issue. Record an environment blocker if tooling or access prevents verification.
- Never weaken tests, hide or excuse baseline failures. Escalate scope changes and unplanned tradeoffs to the user immediately and wait for a decision.
- Repair only within approved scope. Rerun affected checks and reviews. Resume dependent work only with fresh passing evidence.
- After two unsuccessful attempts to correct the same failure, stop and escalate to the user with both attempts, outputs and impact.

### Final verification

- Rerun every acceptance-criteria command. When all pass, dispatch a fresh independent reviewer. Have them start from the original request and approved decisions to catch requirements omitted from the plan. Verify each obligation against the actual diff, check results and every Acceptance criteria row.
- Omissions, unresolved findings and missing or stale evidence block the PR summary and completion. After any fix, rerun affected checks and reviews, rerun all acceptance commands and repeat the independent review.
- Draft the PR summary at docs/pr/YYYY-MM-DD-<feature-slug>.md using why-focused capability bullets rather than a file enumeration.
- Phase 3 completion gate: Do not declare the work complete until all acceptance-criteria commands pass, the independent review confirms current evidence for every requirement and the PR summary is saved.

${commonGuidance}`,
  requirements: `- In Acceptance criteria, preserve the original text and approved clarifications. Map each obligation to a task and check, then record its result and evidence.
- In Research context, record the read-only baseline, existing failures and reasons for unrun checks. Defer checks that write files until authorized, before implementation edits.
- Persist Phase 1 research into the plan, including reference implementations per layer, conventions, constraints, risks, and files that must not change.
- Keep Agent handoff to passive sizing. Save a resume checkpoint with both tables only on explicit request. On resume, reconcile repository state, evidence and approvals and report material discrepancies before editing.
- Require Phase 3 implementers to mirror researched patterns and receive full task text plus reference implementations inline.
- Keep spec-compliance then code-quality reviews for each task. Report failures immediately, pause dependent work, compare with the baseline, repair in scope and rerun affected checks and reviews. Escalate scope changes or tradeoffs immediately and the same failure after two unsuccessful attempts.
- Rerun every acceptance-criteria command and require a fresh independent review against the original request, approved decisions, diff, check results and Acceptance criteria rows before the PR summary. Catch omissions even outside the plan. Require current evidence and repeat verification and review after fixes.`,
};

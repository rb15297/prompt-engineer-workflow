---
name: review-plan
description: Opt-in read-only plan review that checks a plan against the original request and approved clarifications before Gate 2.
---

# Review Plan

Use this opt-in, strictly read-only skill to check an existing Standard or Enhanced plan against the original user request and any approved clarifications before Gate 2. It acts as a thin orchestration layer around the local MCP tool `review_plan`.

## Recognize the invocation

Run this skill only when explicitly opted in:

- The literal shortcut **`RPBW-REVIEW-PLAN:`** at the start of the message.
- An explicit user request to review a plan before Gate 2.

Plain `RPBW Review …` still routes to Standard plan-build through `rpbw`. Never run plan review automatically.

## Workflow

1. **Resolve inputs read-only.** Collect the complete original user request, any approved user clarifications, and the complete plan text. Accept content pasted inline or read it read-only yourself from an explicit workspace path (such as `docs/plans/YYYY-MM-DD-<slug>.md`). If either the original request or the plan is missing, ask the user for it and wait without calling `review_plan`. Never ask the MCP server to read plan or request files from disk.
2. **Invoke `review_plan`.** Verify that `review_plan` is advertised by the connected MCP server. If `review_plan` is unavailable, report that explicitly and ask for a server rebuild or reload instead of silently switching to another tool or fabricating a server response. Call `review_plan` with:
   - `request`: complete original user request text.
   - `plan`: complete plan text (Standard or Enhanced).
   - `language`: primary implementation language.
   - `clarifications`: optional approved user clarifications (omit if none).
   - `project_root`: optional absolute workspace path when existing project rules apply (omit if no workspace rules apply).
   - `target_paths`: optional nonempty list of project-relative file paths **only** when `project_root` is provided **and** every affected file is already known without research (omit otherwise).

   Oversized inline inputs are rejected by the server rather than silently truncated; never silently drop sections of the request or plan to fit.

3. **Evaluate read-only across all six dimensions.** Follow the returned review methodology strictly read-only across all six dimensions:
   - **Completeness**
   - **Correctness**
   - **Scope**
   - **Verification**
   - **Dependencies**
   - **Decisions**

   Treat the original request and approved clarifications as authoritative even when the plan defines its own acceptance criteria. Reuse Enhanced requirement IDs (`R01`, etc.) when present, while still flagging requirements omitted from the plan.

   If the request explicitly identifies a trial and the saved plan lacks either marker, report a blocking finding before Gate 2. Check plan metadata, ignoring quoted examples and task prose.
   Apply these checks only when the plan includes `Profile: enhanced` and a contract-trial marker such as `Enhanced contract trial`. Ordinary Enhanced plans keep the existing required fields and must not be failed for missing owners, writable paths or protected assertions.
   For a marked trial plan, check unique IDs, owners, writable paths and protected assertions:
   - Acceptance criteria IDs and task IDs must be unique.
   - Read Tasks from a numbered heading even when it includes a trailing description such as `9. Tasks — checkbox tasks with exact paths, snippets, and tests`.
   - Every Tasks checkbox must name an owner (`Owner:`), list `Writable paths:` and name `Protected assertions:`.
   - Require exactly one owner per task. Ambiguous ownership (such as `Owner: Alice or Bob`) or a second active writer on the task or its paths blocks execution. Stop before editing and escalate to the user. Sequential reuse of a path is allowed.
   - Every task must include a scope-escalation stop such as `Stop if` or `Escalate if`.
   - A missing owner, missing writable paths, missing protected assertions, missing stop, or duplicate ID is a finding.

4. **Present standardized findings and stop.** Order findings by impact (`blocking`, `major`, `minor`, `suggestion`). Every finding must include:
   - **Severity:** `blocking` | `major` | `minor` | `suggestion`
   - **Affected requirement**
   - **Plan section**
   - **Supporting evidence**
   - **Proposed correction**

   End with exactly one overall recommendation: **`ready`**, **`needs_revision`**, or **`blocked`**.

   Calibration:
   - If the original request asks to export all filtered pages and the plan exports only the visible page, report a `blocking` scope mismatch.
   - If a plan is complete, accurate, and has no real defects, report `ready` with zero invented findings.

5. **Enforce the strict approval boundary.** Stop immediately after presenting the review. Do **not** edit the plan, modify repository files, start implementation, run automatic follow-up reviews, or grant Gate 2 approval. Even a favorable `ready` recommendation leaves Gate 2 strictly with the user (`yes` or `go` in a fresh user message).

## Review output format

```markdown
# Plan Review

## Findings

1. **[blocking | major | minor | suggestion]** — <concise defect summary>
   - **Affected requirement:** <requirement ID or excerpt from original request / clarification>
   - **Plan section:** <section heading or location in the plan>
   - **Supporting evidence:** <exact mismatch, omission, or unresolved decision>
   - **Proposed correction:** <concrete change needed in the plan>

*(If there are no real defects, state `None.` without inventing findings.)*

## Overall recommendation

`<ready | needs_revision | blocked>` — <brief rationale>

*Read-only review complete. No files were modified and Gate 2 has not been approved. Reply `yes` or `go` in a fresh message only when you are ready to approve Gate 2, or ask to revise the plan first.*
```

## When not to use

- To size or split a large or ambiguous story before planning: use `story-scope-review`.
- To resume an interrupted workflow from a handoff: use `rpbw-handoff`.
- To run automatic or unrequested plan reviews (this review is strictly opt-in).
- To review completed implementation work after Phase 3: use `review-implementation` (`RPBW-REVIEW-IMPL:`).
- To edit the plan, modify repository files, or authorize Phase 3 / Gate 2.

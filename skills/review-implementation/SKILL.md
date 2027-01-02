---
name: review-implementation
description: Opt-in read-only implementation acceptance review comparing the original request and approved decisions against changes and verification evidence at the tested revision.
---

# Review Implementation

Use this opt-in, strictly read-only skill to run an independent implementation acceptance review comparing the original user request and any approved decisions against the implementation changes and verification evidence at the stated tested revision. It acts as a thin orchestration layer around the local MCP tool `review_implementation`.

## Recognize the invocation

Run this skill only when explicitly opted in:

- The literal shortcut **`RPBW-REVIEW-IMPL:`** at the start of the message.
- An explicit user request to review completed implementation work.

Plain `RPBW Review …` still routes to Standard plan-build through `rpbw`. Never run implementation reviews automatically.

## Workflow

1. **Resolve inputs read-only.** Collect the required and optional review inputs inline or read them read-only yourself from the workspace:
   - `request`: complete original user request (authoritative).
   - `approved_decisions`: optional approved clarifications and resolved design decisions.
   - `changes`: implementation diff or changed-files summary resolved read-only from the workspace (for example, `git diff`, `git status --short`, or commit summary).
   - `verification`: exact verification commands run, observed outputs, and exit outcomes (or an explicit statement if no checks were run).
   - `tested_revision`, `current_revision`, and `working_tree_dirty` are optional. Resolve abbreviated SHAs to full commit SHAs read-only where possible. On the client, resolve each revision independently (for example, `git rev-parse --verify --end-of-options '<rev>^{commit}'`). Never reconstruct the tested commit from a branch’s current tip. All unresolved abbreviations, symbolic labels, and ambiguous or unverifiable revisions must remain `unverified`.
   - `matched` compares the supplied commit IDs only (40 or 64 hexadecimal digits, same length, case-insensitive). Never infer a clean working tree from equal IDs. Check separately with `git status --short` and omit `working_tree_dirty` if unknown.
   - `plan`: optional approved Standard or Enhanced plan text (including its `Acceptance criteria` table if present). A trial implementation review includes the marked plan.

   If `request`, `changes`, or `verification` is missing, ask the user for it and wait without calling `review_implementation`. Never ask the MCP server to read artifact files from disk or execute git commands.

2. **Invoke `review_implementation`.** Verify that `review_implementation` is advertised by the connected MCP server. If `review_implementation` is unavailable, report that explicitly and ask for a server rebuild or reload instead of silently switching to another tool or fabricating a server response. Call `review_implementation` with:
   - `request`: complete original user request text.
   - `changes`: implementation diff, changed files, or change summary.
   - `verification`: exact verification commands, observed outputs, and exit outcomes (or explicit statement if no checks were run).
   - `language`: primary implementation language.
   - `approved_decisions`: optional approved clarifications and resolved design decisions (omit if none).
   - `plan`: optional approved Standard or Enhanced plan text (omit if none).
   - `tested_revision`: optional commit SHA where verification ran, resolved to a full SHA read-only where possible (omit if unknown).
   - `current_revision`: optional current `HEAD` commit SHA being reviewed, resolved to a full SHA read-only where possible (omit if unknown).
   - `working_tree_dirty`: optional boolean indicating whether uncommitted changes exist in the working tree (omit if unknown).
   - `project_root`: optional absolute workspace path when existing project rules apply (omit if no workspace rules apply).
   - `target_paths`: optional nonempty list of project-relative file paths **only** when `project_root` is provided **and** every affected file is already known without research (omit otherwise).

   Oversized inline inputs are rejected by the server rather than silently truncated (`request` ≤ 32,000, `approved_decisions` ≤ 32,000, `changes` ≤ 120,000, `verification` ≤ 64,000, `plan` ≤ 120,000, `language` ≤ 100, `tested_revision`/`current_revision` ≤ 128, combined inline inputs ≤ 240,000 characters); never silently drop parts of the request, changes, or verification to fit.

3. **Evaluate read-only against authoritative requirements.** Compare the original request and approved decisions authoritatively against the implementation changes and verification evidence at the stated tested revision, incorporating any deterministic pre-check findings returned by `review_implementation`. Reuse Enhanced `Acceptance criteria` requirement IDs (`R01`, etc.) when present while still catching requirements from the original request or approved decisions that were omitted from the plan. Classify every distinct requirement as:
   - **`met`** — implemented within approved scope **and** backed by current, passing verification evidence at the reviewed revision.
   - **`unmet`** — demonstrated failure, contradiction, missing implementation, or out-of-scope defect proved by the implementation code or failing verification checks.
   - **`unverified`** — missing proof, unrun or skipped check, missing/stale/ambiguous/unverifiable tested revision, or unverified dirty working tree.

   Explicitly distinguish missing proof (`unverified`) from a demonstrated failure (`unmet`). Never upgrade a missing, skipped, unrun, or stale check to `met` or pass.

   If the request explicitly identifies a trial and the approved plan lacks either marker, report a blocking finding. Check plan metadata, ignoring quoted examples and task prose.
   Apply these checks only when the optional plan includes `Profile: enhanced` and a contract-trial marker such as `Enhanced contract trial`. Ordinary Enhanced plans keep the existing review contract.
   For a marked trial plan:
   - Flag ambiguous ownership or a second active writer on the same task or paths. Distinguish sequential work and the parent's workflow document updates from concurrent implementation edits.
   - Compare changed paths and tests with the approved writable paths and protected assertions.
   - A change outside those writable paths is a scope finding.
   - A deleted assertion, narrower fixture or skipped test is a finding. A skipped test stays `unverified` and is also a finding.
   - Treat a deleted assertion only when deletion, weakening, or missing-assertion language applies to an assertion, check, or test. Do not treat a deletion verb next to a short domain token such as `private` or `notes` as a deleted assertion.
   - Treat a narrower fixture only when the narrowing language applies to a fixture, test coverage, or a protected coverage assertion. Ordinary `only page 1` or `only the first page` wording outside that scope is not a finding.
   - Allow an approved expectation update that preserves coverage. Drive that allowance from the plan’s protected assertions.
   - Keep `met` / `unmet` / `unverified`. A missing run stays `unverified`.
   - Catch a requirement omitted from the plan even when every recorded check is green. A restatement of a covered original-request obligation is not an omitted requirement.

4. **Present standardized report and stop.** Include:
   - `## Requirement Assessment`: every distinct requirement with its ID (when present) or excerpt, classification (`met` | `unmet` | `unverified`), and concrete supporting evidence at the tested revision.
   - `## Findings`: ordered by impact (`blocking`, `major`, `minor`, `suggestion`). Every finding must include:
     - **Severity:** `blocking` | `major` | `minor` | `suggestion`
     - **Affected requirement**
     - **Section** (file, symbol, plan section, or check)
     - **Supporting evidence**
     - **Proposed correction**
   - `## Overall recommendation`: exactly one of **`ready`**, **`needs_revision`**, or **`blocked`**.

   Calibration:
   - Missing tests for a stated requirement (for example, missing CSV escaping tests when CSV escaping or testing was requested) must be flagged and cannot be marked `met`.
   - Verification run against a stale revision (different full IDs of the same length after case normalization) or an unverified dirty working tree (`working_tree_dirty: true`) is stale/unverified evidence and cannot prove requirements `met`.
   - Changes outside approved scope must be reported as scope findings.
   - If all requirements are implemented within approved scope with current passing verification at the reviewed revision, report all requirements `met`, zero findings (`None.`), and `ready` without inventing defects.

5. **Enforce strict boundaries.** Stop immediately after presenting the review and return control to the user. This skill is strictly read-only: do **not** edit files, modify plans, run mutating commands, run automatic follow-up reviews, approve or ship/merge/push work, or replace required per-task spec-compliance and code-quality reviews. Even a favorable `ready` recommendation leaves final approval strictly with the user.

## Review output format

```markdown
# Implementation Review

## Requirement Assessment

- **<R01 or requirement excerpt>** — `<met | unmet | unverified>`: <supporting evidence at the tested revision>

## Findings

1. **[blocking | major | minor | suggestion]** — <concise defect summary>
   - **Affected requirement:** <requirement ID or excerpt from original request / approved decision>
   - **Section:** <file/symbol, plan section, or verification check>
   - **Supporting evidence:** <exact failure, missing proof, stale revision, or out-of-scope change>
   - **Proposed correction:** <concrete code or verification change needed>

*(If there are no real defects, state `None.` without inventing findings.)*

## Overall recommendation

`<ready | needs_revision | blocked>` — <brief rationale>

*Read-only review complete. No files were modified, no work was approved or shipped, and required per-task spec-compliance and code-quality reviews remain separate. Review the findings above or decide next steps in a fresh message.*
```

## When not to use

- To review an existing plan before Gate 2: use `review-plan` (`RPBW-REVIEW-PLAN:`).
- To size or split a large or ambiguous story before planning: use `story-scope-review`.
- To resume an interrupted workflow from a handoff: use `rpbw-handoff`.
- To run automatic or unrequested implementation reviews (this review is strictly opt-in).
- To replace required per-task spec-compliance and code-quality reviews.
- To edit files, run mutating commands, or approve, merge, or ship work.

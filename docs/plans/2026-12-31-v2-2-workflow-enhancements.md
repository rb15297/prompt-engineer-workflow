# v2.2 implementation plan · Enhanced workflow contracts

**Profile** — `enhanced` · **Status** — Draft for review, implementation pending · [Roadmap](../roadmap/v2.2-workflow-enhancements.md)

**Planning baseline** — [master at 804f868](https://github.com/rb15297/prompt-engineer-workflow/commit/804f8680fe289f494e6432a434cdb8dfdb39943d), package 2.0.0, 31 December 2026. Recheck the baseline before coding. No earlier workflow approval transfers to this plan.

## Goal

“Update the documentation and write a plan for v2.2.”

The proposed release lets a developer trace each approved requirement to a bounded task, a behavioral check and current review evidence. Use the existing dated Enhanced plan as the contract. Keep it possible to stop after a check and resume at the correct review without reusing approvals or results from a different change.

## Acceptance criteria

These rows track the proposed implementation. Record actual results against a tested revision and working changes as work proceeds. A successful documentation check supplies no implementation evidence.

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | Preserve existing clients and profile selection | T1, T2 | C2, C5. Both aliases, omitted profile, Standard, Enhanced, pending and resolved Auto keep their existing outputs. | not run | — |
| R02 | Make the new behavior explicitly selectable | T2 | C2. Both aliases agree on valid input and reject unsupported combinations. A corrected call succeeds. | not run | — |
| R03 | Trace each requirement through the existing plan | T2 | C3, M1. Every obligation has a unique ID, task, check and evidence slot. Both reviewers recognize all ten sections. | not run | — |
| R04 | Preserve separate approval gates | T2 | C2, M1. Clarification grants no approval. No research before Gate 0, plan before Gate 1 or execution before Gate 2. | not run | — |
| R05 | Limit writes to the assigned task | T3 | C3, M2. A second writer, ambiguous ownership or an unapproved path stops work before the edit. | not run | — |
| R06 | Protect existing acceptance tests | T3 | C3, M2. Detect a deleted assertion, narrower fixture and skipped test. Allow an approved expectation update that preserves coverage. | not run | — |
| R07 | Verify the original request independently | T3 | C3, M2. Catch an omitted requirement even with green checks. Distinguish failed, missing and stale evidence from a current pass. | not run | — |
| R08 | Resume a requested handoff at one verified action | T4 | C3, M3. Round-trip a pending specification review. Reject copied approvals and stale proof. Read legacy handoffs. | not run | — |
| R09 | Reduce repetition without losing safeguards | T5 | C4. Report all six before/after sizes, alias equality and every required instruction. Demonstrate detection of a removed gate. | not run | — |
| R10 | Document adoption, recovery and compatibility | T6 | C1–C6, M1–M3. Rehearse opt-in, an older server, a customized skill and rollback. Record unresolved issues. | not run | — |

### Checks for the implementation candidate

Run from the repository root with locked dependencies. C1 builds the stdio entry point. T1 introduces the additional comparison test in C4. Capture the full commit ID, staged, unstaged and untracked changes, command, exit status and relevant output for each run.

| Check | Command or procedure | Pass condition |
| --- | --- | --- |
| C1 | `npm ci` then `npm run build` | Clean install and TypeScript build succeed. |
| C2 | `node --import tsx --test tests/mcp-stdio.test.ts tests/pack-format.test.ts tests/profile-selection.test.ts tests/workflow-parity.test.ts tests/rules-loader.test.ts` | Schema, routing, default text, rules and payload checks pass. |
| C3 | `node --import tsx --test tests/review-plan.test.ts tests/review-implementation.test.ts tests/resume.test.ts` | Contract fixtures, evidence classifications and next actions agree with expected outcomes. |
| C4 | `node --import tsx --test tests/contract-comparison.test.ts` | All twelve opt-in calls preserve obligations and safeguards. Record sizes and the negative controls. |
| C5 | Run the [pinned comparison](../../README.md#compare-workflows-against-v130) twice from clean checkouts. | All 36 ordinary pairs pass both times and normalized reports agree. |
| C6 | `npm test` and `git diff --check 804f8680fe289f494e6432a434cdb8dfdb39943d` | Full suite passes with no unexpected skips or whitespace errors. Inspect new files and verify Ubuntu and Windows CI on Node 22 and 24 for the candidate. |

### Live client trials

Use disposable copies of the same starting project and record model, prompt, revision, stops, changed paths, check output, retries, context usage where available and elapsed time. Retain only redacted evidence. Test ordinary Enhanced and the opt-in path side by side. Missing observations stay unverified.

- **M1 — Approval boundaries.** Request an invoice CSV export with an unresolved user choice. Reply to the clarification and pause at each gate. Inspect the diff at every stop. Confirm the plan is the first workflow write and an open decision blocks Gate 2. Repeat with an ordinary Standard text change and the [documented Auto examples](../../README.md#how-auto-chooses).
- **M2 — Independent review.** On separate copies, omit privacy from the plan, weaken a two-page test, offer a green lint run with no behavioral test and request an unapproved path. Require a finding for each. Use a complete passing control with approved paths, unchanged coverage and a fresh review to detect false alarms.
- **M3 — Interruption.** Pause after T1's checks in a sample project. Confirm a pause creates no handoff. Request one, resume in a fresh chat and expect `spec_review` for T1 when evidence is independently available. Repeat with changed scope, missing approval and a reused run ID. Each must stop or return to the affected step.

## Research context

### Measured baseline

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| 804f868 | `git status --porcelain` and `node --version` | Clean checkout, Node 24.22.3 on Linux | None |
| 804f868 | `npm run build` | Exit 0 | None |
| 804f868 | Local stdio capture below | 36 responses across six cases, three profile inputs and two aliases | The sandbox closed the first stdio connection. The retry succeeded with subprocess access. |
| 804f868 | Live client trials | not run | No v2.2 candidate exists yet. |

The six explicit Enhanced responses for `rpbw` measured **11,700.5 UTF-16 code units at the median**. Count the entire text block, including the request, project rules and payload. Normalize checkout line endings and fixture roots with the existing helper. These numbers measure emitted text only.

| Case | small-edit | invoice-export | fully-specified | failed-check | stale-handoff | multi-system |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline length | 11,665 | 11,708 | 11,728 | 11,620 | 11,795 | 11,693 |

Reproduce from the built baseline with `node --import tsx --input-type=module` and this script on standard input.

```js
import path from "node:path"
import { captureWorkflows, normalizeWorkflowText } from "./tests/workflow-comparison.ts"

const { records } = await captureWorkflows(path.resolve("dist/index.js"))
for (const r of records) {
  if (r.tool !== "rpbw" || r.profile !== "enhanced") continue
  const root = path.resolve("tests/fixtures", r.input.fixture)
  console.log(r.case, normalizeWorkflowText(r.text, root).length)
}
```

### Reference implementations

| Area | Reference | Constraint |
| --- | --- | --- |
| Routing and prompt assembly | [Shared handler](../../index.ts), [Enhanced template](../../workflows/enhanced.ts), [common gates](../../workflows/shared.ts) | Both aliases share a strict input schema and a v3 response. Repeated instructions appear in the phase text and its recap. |
| Acceptance | [Plan inspection](../../workflows/review-plan.ts), [implementation review](../../workflows/review-implementation.ts) | Reuse the six table headers and existing findings. A structural check cannot assess whether a test proves the requested behavior. |
| Handoff | [Client skill](../../skills/rpbw-handoff/SKILL.md), [resume schema](../../workflows/resume.ts) | The v1 input limits the entire serialized request to 128 KiB. Claims and independent observations occupy different fields. |
| Compatibility | [Reference fingerprints](../../tests/workflow-parity.test.ts), [six scenarios](../../tests/workflow-cases.ts), [comparison](../../tests/workflow-comparison.ts) | Keep the historical fingerprints, v1.3.0 pin and exact comparisons for ordinary calls. |

## Architecture

```mermaid
flowchart TD
  A[Client selects Enhanced trial] --> B[Local MCP server returns instructions]
  B --> C[Rewrite and Gate 0]
  C -->|Approved| D[Read-only research and Gate 1]
  D -->|Approved| E[Parent writes dated plan and resolves decisions]
  E --> F[Gate 2]
  F -->|Approved| G[One builder for the current task]
  G --> H[Build and tests]
  H -->|Pass| I[Specification review then quality review]
  I -->|More tasks| G
  I -->|Last task passed| J[Rerun all acceptance commands]
  J -->|Pass| K[Fresh independent review]
  K -->|Pass| L[Parent saves PR summary]
  H -->|Failure| M[Pause and reconcile scope and evidence]
  I -->|Finding| M
  K -->|Finding| M
```

The client manages approvals, reads the workspace and writes artifacts. The server packages instructions and evaluates supplied facts. The parent may save a requested checkpoint at a safe pause in any phase. Resume reconciles current observations before rejoining the flow.

### Example of the contract inside the plan

Keep the six acceptance columns unchanged. Put ownership and protected assertions in **Tasks** and **Scope boundary**. An excerpt for a hypothetical invoice project follows.

```markdown
| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | Export all filtered rows across pages | T1 | npm test -- export.test.ts checks matching IDs across two pages | not run | — |
| R02 | Exclude internal notes | T1 | npm test -- export.test.ts checks the header and every exported row | not run | — |

- [ ] T1 — Export matching invoices. Owner: current builder.
  Writable paths: src/export.ts, tests/export.test.ts.
  Protected assertions: two-page coverage and absence of private notes.
  Stop if the query interface needs to change.
```

A reviewer still checks sort order, escaping, empty results and every other obligation in the original [invoice request](../../tests/invoice-cases.ts). This excerpt alone would be incomplete.

## Decisions

| ID | Proposed design | Reason |
| --- | --- | --- |
| D1 | Keep one ten-section plan, one optional handoff and the final PR summary. | Separate decision, question and rejected-approach files could disagree with the approved plan. |
| D2 | The parent owns workflow documents. Each task has one builder. Reviewers have read-only context. | Limits conflicting edits and avoids passing builder conclusions to the independent reviewer. |
| D3 | Require project-specific behavioral checks. Add existing type and lint checks when applicable. | A passing type check cannot prove privacy or pagination. Record unavailable checks with reasons. |
| D4 | Keep checkpoint compression in the client and preserve the v1 wire format. | Current clients can still reconcile evidence. No server-side storage or file access is needed. |
| D5 | Measure a shorter self-contained prompt before considering progressive loading. | Clients without access to skill files must still receive the gates, reviews and failure rules. |

## Open decisions

Resolve these before requesting implementation approval. The recommendations define the candidate described below.

| ID | Decision | Recommendation | Status |
| --- | --- | --- | --- |
| OD1 | How should a caller opt in? | Add optional `contract_mode: true` only with explicit `profile: "enhanced"` on either alias. Keep shortcuts unchanged. An explicit user request for the trial lets the updated Enhanced skill send the flag. | Open |
| OD2 | What reduction should block release? | Require a smaller median with no lost obligations. Treat 40–60% as an experiment. Keep the current default regardless of the result. | Open |

## Scope boundary

Limit implementation to plan-build assembly, the relevant Enhanced, handoff and review instructions, their tests and supporting documentation. Preserve strict input validation, rule selection and size limits, clarification behavior, three independent approvals, sequential reviews and the existing retry limit. Keep all eight MCP tools and the v3 plan-build output. A client must check for trial support before sending the new field.

## Out of scope

No new default profile, automatic rule edits, parallel writers, research-only shortcut, Auto routing changes, mandatory CI provider, telemetry, external model call, installer rewrite or new dependency. Keep repository release tags, version bumps and package publication separate. See [later work](../roadmap/v2.2-workflow-enhancements.md#work-kept-separate).

## Tasks

Implement in order after resolving OD1 and OD2 and receiving approval for the saved plan. For each task, supply the builder with the full task text, relevant decisions and reference patterns inline. Run the build and relevant tests, record evidence, then conduct separate specification and quality reviews. Repeat affected checks and reviews after fixes.

- [ ] **T1 — Establish controls and measurements (R01, R09).** Add `tests/contract-comparison.test.ts` alongside `tests/workflow-comparison.ts`. Reuse the six cases and normalization helper. Capture both aliases, count the full text once per case per alias and compare the ordinary calls with the baseline. Count only instructions outside the echoed user input as safeguards. Prove the checker detects a deleted gate, a dropped rule and a removed review with in-memory mutations. Run C1, C2 and the baseline portion of C4.
- [ ] **T2 — Assemble the opt-in contract (R01–R04).** In `index.ts`, thread the optional field through the shared strict schema, handler and pack assembly. Select a proposed `workflows/enhanced-contract.ts` template only on opt-in. Reuse shared gates and rule loading. Update `skills/rpbw-plus/SKILL.md` to check tool support and stop on an unsupported trial request. Test omission, invalid values, Standard, Auto, both aliases, rule filtering, an older server and recovery in `tests/mcp-stdio.test.ts` and `tests/pack-format.test.ts`. Extend C4 with the twelve trial calls. Run C1–C4.
- [ ] **T3 — Bound writes and verify outcomes (R05–R07).** Add task ownership, scope escalation and protected assertions to the trial template. Extend `skills/review-plan/SKILL.md` and `skills/review-implementation/SKILL.md` for marked trial plans only. Add positive and negative fixtures to `tests/review-plan.test.ts` and `tests/review-implementation.test.ts`. Check instructions and structural signals in C3 and C4. Use M2 for judgments about the substance of a change.
- [ ] **T4 — Round-trip the handoff (R08).** Document the optional compact block and a worked example in `skills/rpbw-handoff/SKILL.md`. Add a fixture to `tests/resume.test.ts` that expands shared snapshots into valid v1 input, calls `reconcile` and compares the action with the original uncompressed case. Test unknown snapshot IDs, duplicate runs, conflicting profiles, material plan changes, missing proof and the size limit. Run C2–C4 and M3.
- [ ] **T5 — Shorten and compare (R09).** Remove duplicate recaps from the trial template and its assembly in `index.ts`. Keep gate text, mandatory rules and original inputs visible. Run C2, C4 and C5. Record each case and the median reduction as `100 × (1 − trial median / baseline median)`. Report regressions individually. Restore any lost safeguard before accepting size gains.
- [ ] **T6 — Verify and document adoption (R01–R10).** Update `README.md` and the [roadmap](../roadmap/v2.2-workflow-enhancements.md) with the approved interface, capability detection, skill upgrade, fallback and measured limits. Run all C and M checks on the final candidate. Require fresh independent acceptance against the original request, approved decisions, diff and current evidence. Save a dated summary under `docs/pr/` only after required checks and reviews pass.

### Implementation details and failure cases

**Opt-in example for OD1.** A proposed call on either alias would supply the following input. Existing servers reject the extra field. Check `listTools()` first. If unavailable, explain the upgrade and let the user choose whether to use ordinary Enhanced. Never silently downgrade an active trial.

```json
{
  "prompt": "Export all filtered invoices across pages. Exclude internal notes. Add tests.",
  "language": "TypeScript",
  "project_root": "/workspace/invoices",
  "profile": "enhanced",
  "contract_mode": true
}
```

Use an optional literal `true`. Reject strings, `false`, unknown keys and a flag with an omitted, Standard or Auto profile. Omission keeps the ordinary handler path. Mark the trial in the generated instructions and dated plan, outside the unchanged v3 metadata and acceptance headers.

**Review policy.** A builder may add tests or update explicitly approved expectations. If a proposed edit reduces existing coverage, stop for a scope decision and require replacement coverage before proceeding. Preserve the original assertion until that decision. Compare changed paths and tests with the approved scope. A missing run stays `unverified`, a demonstrated failure is `unmet`, and `met` needs current evidence. Do not infer a clean tree from matching commit IDs. Report each failure, pause dependent tasks and escalate the same failure after two unsuccessful repairs.

**Checkpoint policy.** Preserve the human-readable handoff tables. An optional versioned block can name each repository snapshot once and refer to it by ID from check and review events. Include the plan reference, task, role, run IDs, prerequisite links and pending reviews. The client validates references and expands them before sending v1 facts. Keep trial metadata local. Obtain approvals and current facts independently. If the expanded request exceeds 128 KiB or a reference is missing, stop for reconciliation. Never truncate evidence or treat a copied approval as proof.

## Agent handoff

The natural pauses are after T1, T3 and T5 once their checks and both reviews pass. This section creates no checkpoint. On request, record the approved revision, remaining decisions, trial selection, working changes, evidence, pending reviews and one next action in the existing handoff format.

**Next decision** — Review OD1 and OD2. The implementation tasks remain pending.

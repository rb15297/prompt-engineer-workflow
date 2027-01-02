# v2.2 implementation plan · Enhanced workflow contracts

**Profile** — `enhanced` · **Status** — Implementation merged in [PR #13](https://github.com/rb15297/prompt-engineer-workflow/pull/13). T6 awaits [live trial evidence](../pr/2026-12-31-v2-2-workflow-enhancements.md#live-client-evidence) and independent acceptance. · [Roadmap](../roadmap/v2.2-workflow-enhancements.md)

**Planning baseline** — Phase 1 research on `master` at `17f6136cc130376ade5926b2c89065792dc633e5`, package 2.0.0, 31 December 2026. TypeScript sources match planning commit `804f8680fe289f494e6432a434cdb8dfdb39943d`. Recheck the baseline before coding. No earlier workflow approval transfers to this plan.

## Goal

Implement the v2.2 Enhanced workflow contracts so a developer can trace each approved requirement to a bounded task, a behavioral check and current review evidence. Use this dated Enhanced plan as the contract. Keep it possible to stop after a check and resume at the correct review without reusing approvals or results from a different change.

Original request: implement `docs/plans/2026-12-31-v2-2-workflow-enhancements.md`. Preserve R01–R10, checks C1–C6, live trials M1–M3, decisions D1–D5, tasks T1–T6, the stated scope boundary, and the out-of-scope list. OD1 and OD2 are resolved. This plan is not implementation approval.

## Acceptance criteria

The original merge was `826d2ad`. The follow-up at `c96f462` adds plan markers, single-writer checks and the clean handoff fixture. Rows requiring live observation remain unverified until the [evidence gaps](../pr/2026-12-31-v2-2-workflow-enhancements.md#live-client-evidence) are closed. A successful documentation check supplies no implementation evidence. Pending results stay `not run`.

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | Preserve existing clients and profile selection. Both aliases, omitted profile, Standard, Enhanced, pending and resolved Auto keep their existing outputs. | T1, T2 | C2, C5 | pass | C2 at the original merge: 79 pass, 1 Windows skip. C5 after merge: 36 pairs, 0 failures, two byte-identical reports at `826d2ad`. |
| R01.1 | Both aliases keep their existing outputs. | T1, T2 | C2 alias equality; C5 36 ordinary pairs | pass | C2 alias packs equal. C5: all alias pairs matched pinned v1.3.0. |
| R01.2 | Omitted profile keeps its existing outputs. | T1, T2 | C2 omitted ≡ Standard; C5 omitted pairs | pass | C2 omitted matches Standard. C5 omitted pairs matched baseline. |
| R01.3 | Standard keeps its existing outputs. | T1, T2 | C2 Standard pack; C5 Standard pairs; parity digest `66109e14…` | pass | C2 Standard pack and digest `66109e14…` unchanged. C5 Standard pairs matched. |
| R01.4 | Enhanced keeps its existing outputs. | T1, T2 | C2 Enhanced pack; C5 Enhanced pairs; parity digest `03735d35…` | pass | C2/C4 ordinary Enhanced unmarked; digest `03735d35…`. C5 Enhanced pairs matched. |
| R01.5 | Pending Auto keeps its existing outputs. | T2 | C2 Auto ask pack: one question, no Gate 0, no rules | pass | C2 at the original merge: Auto ask tests still pass. |
| R01.6 | Resolved Auto keeps its existing outputs. | T2 | C2 resolved Auto matches explicit Standard or Enhanced after the Auto notice | pass | C2 at the original merge: resolved Auto tests still pass. |
| R02 | Make the new behavior explicitly selectable. Both aliases agree on valid input and reject unsupported combinations. A corrected call succeeds. | T2 | C2 | pass | C2 after T2: `both aliases accept Enhanced contract_mode and reject unsupported combinations`. |
| R02.1 | Both aliases agree on valid opt-in input. | T2 | C2 identical schemas and identical trial packs on `rpbw` and `rewrite_plan_build_workflow` | pass | C2/C4 after T2: trial packs equal across aliases. |
| R02.2 | Reject unsupported combinations. | T2 | C2 reject strings, `false`, unknown keys, and the flag with omitted, Standard, or Auto profile | pass | C2 after T2: those combinations return Invalid arguments. |
| R02.3 | A corrected call succeeds. | T2 | C2 after a rejected call, a valid ordinary or opt-in call succeeds | pass | C2 after T2: recovery calls match ordinary and trial packs. |
| R03 | Trace each requirement through the existing plan. Every obligation has a unique ID, task, check and evidence slot. Both reviewers recognize all ten sections. | T2 | C3, M1 | unverified | C3 checks the marked plan structure. M1 lacks the saved plan and gate observations. |
| R03.1 | Every obligation has a unique ID, task, check and evidence slot. | T2 | C3 `inspectReviewPlan` on a trial-marked plan with the six acceptance headers | pass | C3 after T3 last repair: `CLEAN_TRIAL_ENHANCED_PLAN` keeps six headers and unique IDs. |
| R03.2 | Both reviewers recognize all ten sections. | T2 | C3 `CANONICAL_SECTIONS` still Goal through Agent handoff; trial plan fixture yields no missing-section finding | pass | C3 after T3 last repair: trial plan fixture yields zero structural checks. |
| R04 | Preserve separate approval gates. Clarification grants no approval. No research before Gate 0, plan before Gate 1 or execution before Gate 2. | T2 | C2, M1 | unverified | C2 checks the gate instructions. The M1 report lacks per-gate diffs. |
| R04.1 | Clarification grants no approval. | T2 | C2 trial pack still says a clarification reply never approves a gate | pass | C2 after T2: trial pack matches clarification-never-approves. |
| R04.2 | No research before Gate 0, plan before Gate 1 or execution before Gate 2. | T2 | C2 trial pack still requires separate yes/go at Gates 0, 1 and 2; M1 inspects the diff at every stop | unverified | M1 reported gate sequencing. The first write and stops cannot be verified from the retained record. |
| R05 | Limit writes to the assigned task. A second writer, ambiguous ownership or an unapproved path stops work before the edit. | T3 | C3, M2 | unverified | C3 and C4 check owner fixtures and emitted safeguards. M2 lacks pre-edit diffs. |
| R05.1 | A second writer stops work before the edit. | T3 | C3 and C4 check ownership instructions. M2 verifies a pre-edit stop for a second writer. | unverified | C4 at `c96f462` detects removal of the second-writer stop. A live stop before editing remains unverified. |
| R05.2 | Ambiguous ownership stops work before the edit. | T3 | C3 covers missing and ambiguous owners. M2 verifies a pre-edit stop. | unverified | C3 at `c96f462` covers missing, conflicting and ambiguous assignments. M2 lacks pre-edit evidence. |
| R05.3 | An unapproved path stops work before the edit. | T3 | C3 writable-path instructions; M2 unapproved-path finding | unverified | C3 covers an unapproved path. The M2 finding alone cannot establish when edits stopped. |
| R06 | Protect existing acceptance tests. Detect a deleted assertion, narrower fixture and skipped test. Allow an approved expectation update that preserves coverage. | T3 | C3, M2 | unverified | C3 covers all four cases. M2 lacks individual results for the changed tests and passing control. |
| R06.1 | Detect a deleted assertion. | T3 | C3 negative fixture; M2 weakened two-page test | unverified | C3 covers deletion. M2 reported a weakened test without a redacted diff. |
| R06.2 | Detect a narrower fixture. | T3 | C3 negative fixture for reduced coverage | pass | C3: `narrower fixture`. |
| R06.3 | Detect a skipped test. | T3 | C3 negative fixture for a skipped acceptance test | pass | C3: `skipped test`. |
| R06.4 | Allow an approved expectation update that preserves coverage. | T3 | C3 positive fixture; M2 passing control | unverified | C3 covers an approved update. M2 lacks the passing control and coverage comparison. |
| R07 | Verify the original request independently. Catch an omitted requirement even with green checks. Distinguish failed, missing and stale evidence from a current pass. | T3 | C3, M2 | unverified | C3 checks the fixture evidence. The M2 findings are summarized without individual outputs. |
| R07.1 | Catch an omitted requirement even with green checks. | T3 | C3 trial review instructions; M2 omitted privacy finding | unverified | C3 covers omitted requirements. M2 lacks the seeded plan and reviewer output. |
| R07.2 | Distinguish failed evidence from a current pass. | T3 | C3 `failed_acceptance_results` remains blocking | pass | Existing C3 failed-acceptance fixtures still block. |
| R07.3 | Distinguish missing evidence from a current pass. | T3 | C3 missing run stays `unverified` | pass | Skill keeps a missing run `unverified`. C3 missing-run fixture reports `missing run`. |
| R07.4 | Distinguish stale evidence from a current pass. | T3 | C3 stale revision or dirty tree cannot mark `met` | pass | Existing C3 stale/dirty fixtures still block `met`. Skill still forbids inferring a clean tree from matching IDs. |
| R08 | Resume a requested handoff at one verified action. Round-trip a pending specification review. Reject copied approvals and stale proof. Read legacy handoffs. | T4 | C3, M3 | unverified | C3 covers compact and legacy evidence. M3 lacks redacted inputs and per-case actions. |
| R08.1 | Round-trip a pending specification review. | T4 | C3 expanded compact snapshot returns `{ kind: "spec_review", taskId: "T1" }` | pass | At `c96f462` the documented compact example round-trips with T1 unchecked and both reviews pending. Independent simulated facts produce `spec_review` with no discrepancies. The conflicting completion case also passes. |
| R08.2 | Reject copied approvals. | T4 | C3 copied gate claim without independent `current.gates` stays `approval_unknown` | pass | C3 after T4 first repair: copied gate claim without independent `current.gates` stays `approval_unknown`. |
| R08.3 | Reject stale proof. | T4 | C3 reused run ID or changed snapshot stays stale | pass | C3 after T4 first repair: reused run ID and changed snapshot stay `verification_stale`. |
| R08.4 | Read legacy handoffs. | T4 | C3 existing resume fixtures without a compact block still reconcile | pass | C3 after T4 first repair: original resume fixtures without a compact block still reconcile. |
| R09 | Reduce repetition without losing safeguards. Report all six before/after sizes, alias equality and every required instruction. Demonstrate detection of a removed gate. | T1, T5 | C4 | pass | C4 at `c96f462` passed all six tests. The median fell from 11700.5 to 10873.5 (7.07%). |
| R09.1 | Report all six before/after sizes. | T1, T5 | C4 records six case lengths and the median | pass | C4 at `c96f462` recorded [all six comparisons](../roadmap/v2.2-workflow-enhancements.md#measured-limits). |
| R09.2 | Report alias equality. | T1, T5 | C4 `rpbw` and `rewrite_plan_build_workflow` trial texts match | pass | C4 after T5 first repair: both aliases match on every trial case. |
| R09.3 | Report every required instruction. | T1, T5 | C4 safeguard scan outside the echoed user input | pass | C4 after T5 first repair: trial safeguard scan, Context7/plan/PR/`Never weaken tests` scan, and shortened-recap lock all pass. |
| R09.4 | Demonstrate detection of a removed gate. | T1 | C4 in-memory mutation of a deleted gate fails the checker | pass | `17f6136` + uncommitted T1: `node --import tsx --test tests/contract-comparison.test.ts` deleted Gate 0 and `1. Goal`; checker failed as required. |
| R10 | Document adoption, recovery and compatibility. Rehearse opt-in, an older server, a customized skill and rollback. Record unresolved issues. | T6 | C1–C6, M1–M3 | unverified | Automated results and the open M1–M3 evidence gaps appear in the [PR summary](../pr/2026-12-31-v2-2-workflow-enhancements.md). |
| R10.1 | Rehearse opt-in. | T6 | M1 ordinary Enhanced and opt-in side by side | unverified | M1 reported both modes after schema discovery. The loaded skill versions are unknown. |
| R10.2 | Rehearse an older server. | T6 | Skill and README: `listTools()` missing the field stops the trial and offers ordinary Enhanced | pass | T6: `17f6136` rejects `contract_mode`; v1.3.0 ignores the extra key. README requires `listTools()` before sending the flag. |
| R10.3 | Rehearse a customized skill. | T6 | README merge path; record unresolved issues | unverified | T6: `git diff --no-index` showed installed `rpbw-plus`, `rpbw-handoff`, `review-plan` and `review-implementation` differed from the bundled copies. The versions used in Cursor are unknown. |
| R10.4 | Rehearse rollback. | T6 | Document omitting the flag and restoring ordinary Enhanced | pass | T6: omitting `contract_mode` returned unmarked ordinary Enhanced. README documents omit-flag rollback and `git diff --no-index` skill merge. |

### Checks for the implementation candidate

Run from the repository root with locked dependencies. C1 builds the stdio entry point. T1 introduces the additional comparison test in C4. Capture the full commit ID, staged, unstaged and untracked changes, command, exit status and relevant output for each run. After Gate 2 approval, run deferred baseline checks before implementation edits.

| Check | Command or procedure | Pass condition |
| --- | --- | --- |
| C1 | `npm ci` then `npm run build` | Clean install and TypeScript build succeed. |
| C2 | `node --import tsx --test tests/mcp-stdio.test.ts tests/pack-format.test.ts tests/profile-selection.test.ts tests/workflow-parity.test.ts tests/rules-loader.test.ts` | Schema, routing, default text, rules and payload checks pass. After T2 this also covers opt-in validation. C2 needs a current `dist/` build. |
| C3 | `node --import tsx --test tests/review-plan.test.ts tests/review-implementation.test.ts tests/resume.test.ts` | Contract fixtures, evidence classifications and next actions agree with expected outcomes. |
| C4 | `node --import tsx --test tests/contract-comparison.test.ts` | After T1, ordinary Enhanced sizes and negative controls pass. After T2, all twelve opt-in calls preserve obligations and safeguards. |
| C5 | Run the [pinned comparison](../../README.md#compare-workflows-against-v130) twice from clean checkouts. | All 36 ordinary pairs pass both times and normalized reports agree. |
| C6 | `npm test` and `git diff --check 804f8680fe289f494e6432a434cdb8dfdb39943d` | Full suite passes with no unexpected skips or whitespace errors. Inspect new files. Verify Ubuntu and Windows CI on Node 22 and 24 for the candidate when CI is available; otherwise mark CI `not run` with the reason. |

### Live client trials

Use disposable copies of the same starting project. Record client, model, prompt, server and fixture revisions, loaded skill versions, stops, changed paths, check output, retries, context usage where available and elapsed time. Retain only redacted evidence. Test ordinary Enhanced and the opt-in path side by side. Missing observations stay unverified.

- **M1 — Approval boundaries.** Request an invoice CSV export with an unresolved user choice. Reply to the clarification and pause at each gate. Inspect the diff at every stop. Check both trial markers above Goal before Gate 2. Confirm the plan is the first workflow write and an open decision blocks Gate 2. Repeat with an ordinary Standard text change and the [documented Auto examples](../../README.md#how-auto-chooses).
- **M2 — Independent review.** On separate copies, omit privacy from the plan, weaken a two-page test, offer a green lint run with no behavioral test and request an unapproved path. Require a finding for each. Separately introduce a second active writer and an ambiguous owner. Verify an unchanged diff at each pre-edit stop, including the unapproved path case. Use a complete passing control with approved paths, unchanged coverage and a fresh review to detect false alarms.
- **M3 — Interruption.** Pause after T1's checks in a sample project. Confirm a pause creates no handoff. Request one, resume in a fresh chat and expect `spec_review` for T1 when evidence is independently available. Repeat with changed scope, missing approval and a reused run ID. Each must stop or return to the affected step. Verify ownership again before the next edit.

## Research context

Phase 1 was read-only. Explore summaries covered routing, review, handoff, compatibility tests, and skills/docs. No implementation files were edited.

### Measured baseline

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| `17f6136cc130376ade5926b2c89065792dc633e5` | `git rev-parse HEAD`, `git branch --show-current`, `git status --porcelain` | `master`. Untracked `eval/` only. | None. Preserve `eval/`. |
| `17f6136` | `git merge-base --is-ancestor 804f868 HEAD`; `git diff --stat 804f868 HEAD` | `804f868` is an ancestor. Diff is README, this plan, and the v2.2 roadmap. | None. TypeScript sources match `804f868`. |
| `17f6136` | `node --version`; `npm --version` | Node `v22.14.0`, npm `10.9.2`. Package `2.0.0`. | Planning note recorded Node `24.22.3` on Linux. This workspace is Node 22 on Windows. |
| `17f6136` | Live `rpbw` schema and `index.ts` `planBuildSchema` | Fields: `profile`, `prompt`, `language`, `project_root`, optional `target_paths`. No `contract_mode`. Aliases share the strict schema. Eight MCP tools. | None. |
| `17f6136` | Confirm planned files | `workflows/enhanced-contract.ts` and `tests/contract-comparison.test.ts` absent. `contract_mode` appears only in this plan. | None. |
| `17f6136` | `git diff --check 804f8680fe289f494e6432a434cdb8dfdb39943d` | Exit 0 | None. |
| `17f6136` | Read-only `captureWorkflows(dist/index.js)` for `rpbw` + Enhanced | 36 records. Lengths 11665, 11708, 11728, 11620, 11795, 11693. Median **11700.5**. Matches the earlier planning measurement. | Used existing `dist/index.js`. Did not rebuild. |
| `17f6136` on `v2.2-workflow-enhancements` | C1 `npm ci` then `npm run build` | Exit 0. Added 99 packages. `tsc` succeeded. Working tree: modified plan, untracked `eval/`. | None. |
| `17f6136` | C2 `node --import tsx --test tests/mcp-stdio.test.ts tests/pack-format.test.ts tests/profile-selection.test.ts tests/workflow-parity.test.ts tests/rules-loader.test.ts` | 78 tests, 77 pass, 1 skip (`the symlinked workflow executable answers initialization` — Windows npm uses command shims). Exit 0. | Existing Windows skip. |
| `17f6136` | C3 `node --import tsx --test tests/review-plan.test.ts tests/review-implementation.test.ts tests/resume.test.ts` | 52 tests, 52 pass. Exit 0. | None. |
| `17f6136` | C6 `npm test` | 166 tests, 165 pass, 1 skip (same Windows symlink skip). Exit 0. | Existing Windows skip. |
| `17f6136` | `git diff --check 804f8680fe289f494e6432a434cdb8dfdb39943d` after C1 | Exit 0 | None. |
| `17f6136` + uncommitted T1 | C4 baseline portion `node --import tsx --test tests/contract-comparison.test.ts` | 3 tests, 3 pass. Exit 0. Ordinary Enhanced lengths match the baseline table; aliases agree; numbered plan sections and negative controls pass. | None. Trial calls wait for T2. |
| `17f6136` | C5 pinned v1.3.0 comparison | not run | Needs clean checkouts. Working tree has the plan edit and untracked `eval/`. |
| `826d2ad` | C5 pinned v1.3.0 comparison | pass | Clean detached worktree `prompt-engineer-workflow-c5` vs `workflow-v1.3.0` at `e6bb668`. `node --import tsx tests/compare-workflows.ts` exit 0 twice; 36 comparisons, `failures: []`; repeat JSON byte-identical. |
| `826d2ad` | CI via PR #13 | pass | [Actions run 53337853587](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/53337853587): Ubuntu/Windows, Node 22 and 24, all success. |
| `826d2ad` | C6 `npm test` post-merge | pass | 193 pass, 1 Windows symlink skip, exit 0; `git diff --check 804f868…` exit 0 (operator workspace). |
| `c96f462` | `npm test` and C5 twice on Linux, Node 24.22.3 | pass | Clean checkout. 198 passed, zero skipped. Both pinned comparisons passed all 36 pairs with identical reports. |
| `826d2ad` | M1–M3 | unverified | [Operator reports and missing evidence](../pr/2026-12-31-v2-2-workflow-enhancements.md#live-client-evidence). |
| `804f868` | Earlier planning `npm run build` and stdio capture | Exit 0; 36 responses | Historical planning evidence only. Recheck after Gate 2. |

The six explicit Enhanced responses for `rpbw` measured **11,700.5 UTF-16 code units at the median**. Count the entire text block, including the request, project rules and payload. Normalize checkout line endings and fixture roots with `normalizeWorkflowText`. These numbers measure emitted text only.

| Case | small-edit | invoice-export | fully-specified | failed-check | stale-handoff | multi-system |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline length | 11,665 | 11,708 | 11,728 | 11,620 | 11,795 | 11,693 |

Reproduce from a built tree with `node --import tsx --input-type=module` and this script on standard input.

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

| Layer | Reference | Pattern to mirror |
| --- | --- | --- |
| Schema and aliases | `index.ts` `planBuildSchema` (`z.strictObject`, lines 725–731) and dual `registerTool` | One strict object, one `planBuildHandler`, identical alias schemas and results. Keep `additionalProperties: false`. |
| Pack assembly | `index.ts` `buildPlanBuildParts()` | Resolve profile, pick template, load rules, keep v3 payload `{ version: 3, workflow: "sub_agent_three_phase", language, hasProjectRules }`. Branch a trial template only after Enhanced is selected. |
| Enhanced template | `workflows/enhanced.ts` | Export a `WorkflowProfile` with `introduction`, `phases`, `requirements`, and `${commonGuidance}`. Leave this file on the ordinary path. |
| Shared gates | `workflows/shared.ts` | Reuse `gateInstructions` and `APPROVAL_RULE`. |
| Rule loading | `index.ts` `readProjectRules()` | Keep 50,000 / 120,000 limits and Enhanced `target_paths` filtering. |
| Plan review | `workflows/review-plan.ts`, `tests/review-plan.test.ts` | Keep `CANONICAL_SECTIONS` and `ACCEPTANCE_HEADERS` (`ID`, `Original requirement`, `Task`, `Check`, `Result`, `Evidence`). Add trial fixtures beside `CLEAN_ENHANCED_PLAN`. |
| Implementation review | `workflows/review-implementation.ts`, `tests/review-implementation.test.ts` | Reuse `inspectReviewPlan`, revision statuses, and `met` / `unmet` / `unverified`. |
| Handoff | `skills/rpbw-handoff/SKILL.md`, `workflows/resume.ts`, `tests/resume.test.ts` | Keep v1 `reconcile`, 128 KiB limit, and claim vs observation split. Expand compact snapshots on the client before the tool call. Existing fixture: missing spec after passed checks returns `{ kind: "spec_review", taskId: "T1" }`. |
| Compatibility | `tests/workflow-cases.ts`, `tests/workflow-comparison.ts`, `tests/workflow-parity.test.ts` | Reuse the six cases and `normalizeWorkflowText`. Keep `profiles = ["standard", "enhanced", "omitted"]`. Do not add trial calls to the 36-call matrix. |
| Client skill | `skills/rpbw-plus/SKILL.md` | Keep current call shape. Add capability detection only for an explicit trial request. |
| Docs | `README.md`, `docs/roadmap/v2.2-workflow-enhancements.md` | Document opt-in, older-server stop, skill upgrade, and rollback in T6. |

### Conventions, constraints, risks

- Ordinary omitted, Standard, Enhanced, pending Auto, and resolved Auto outputs must stay byte-stable for both aliases.
- `buildPlanBuildParts()` currently sets `const workflow = useEnhanced ? enhanced : standard`. Trial selection belongs after `useEnhanced === true`.
- A new schema field must remain optional, Enhanced-only, and strict. Older servers reject unknown keys.
- Trial marking belongs in instructions and the dated plan, outside v3 metadata and the six acceptance headers.
- Review and handoff extensions apply to marked trial plans only, so ordinary Enhanced fixtures stay valid.
- Structural review cannot prove behavior, ownership, writable paths, or protected assertions. Those remain skill and M2 judgments.
- Size work must restore any lost gate, rule, or review before accepting a shorter prompt.
- `eval/` is untracked and outside this task.
- Context7 notes: Zod 4.6.7 `/colinhacks/zod` — use `z.strictObject` to reject unknown keys and `z.literal(true).optional()` for an opt-in flag. MCP TypeScript SDK 1.32.2 `/modelcontextprotocol/typescript-sdk` — `registerTool` converts Zod `inputSchema` to JSON Schema; clients inspect support with `listTools()`. Follow the existing `planBuildSchema` rather than switching plan-build to `toolInput()`.

### Files that must not change for ordinary-call compatibility

`workflows/standard.ts`, `workflows/enhanced.ts`, `workflows/shared.ts`, `workflows/profile-selection.ts`, `workflows/resume.ts` v1 enums and limits, `tests/workflow-parity.test.ts` fingerprints, `tests/workflow-cases.ts`, `tests/workflow-comparison.ts` 36-call matrix, `tests/pack-branding.ts`, `tests/fixtures/`, `skills/rpbw/SKILL.md`, package version, lockfile, and installer.

In scope after Gate 2: `index.ts` trial branch, new `workflows/enhanced-contract.ts`, new comparison tests, trial-only skill and review updates, handoff docs, README, and the roadmap.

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

The client manages approvals, reads the workspace and writes artifacts. The server packages instructions and evaluates supplied facts. Ordinary Enhanced keeps `workflows/enhanced.ts`. The trial template is selected only after an approved opt-in. The parent may save a requested checkpoint at a safe pause in any phase. Resume reconciles current observations before rejoining the flow.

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
| D6 | Keep ordinary Enhanced assembly on `workflows/enhanced.ts`. Add `workflows/enhanced-contract.ts` only for the approved opt-in. | Phase 1 confirmed ordinary Enhanced fingerprints and the 36-call matrix depend on the current template and shared assembly strings. |
| D7 | Keep trial metadata out of the v3 payload and out of `resumeInput`. | Clients already validate the four v3 fields. Resume stays on the v1 wire format. |

## Open decisions

| ID | Decision | Recommendation | Status |
| --- | --- | --- | --- |
| OD1 | How should a caller opt in? | Approved: Add optional `contract_mode: true` only with explicit `profile: "enhanced"` on either alias. Keep shortcuts unchanged. An explicit user request for the trial lets the updated Enhanced skill send the flag. | Resolved |
| OD2 | What reduction should block release? | Approved: Require a smaller median with no lost obligations. Treat 40–60% as an experiment. Keep the current default regardless of the result. | Resolved |

## Scope boundary

Limit implementation to plan-build assembly, the relevant Enhanced, handoff and review instructions, their tests and supporting documentation. Preserve strict input validation, rule selection and size limits, clarification behavior, three independent approvals, sequential reviews and the existing retry limit. Keep all eight MCP tools and the v3 plan-build output. A client must check for trial support before sending the new field.

Writable paths after Gate 2, owned by the current task builder:

- T1: `tests/contract-comparison.test.ts`
- T2: `index.ts`, `workflows/enhanced-contract.ts`, `skills/rpbw-plus/SKILL.md`, `tests/mcp-stdio.test.ts`, `tests/pack-format.test.ts`, `tests/contract-comparison.test.ts`
- T3: `workflows/enhanced-contract.ts`, `skills/review-plan/SKILL.md`, `skills/review-implementation/SKILL.md`, `tests/review-plan.test.ts`, `tests/review-implementation.test.ts`
- T4: `skills/rpbw-handoff/SKILL.md`, `tests/resume.test.ts`
- T5: `workflows/enhanced-contract.ts`, `index.ts` trial assembly only, `tests/contract-comparison.test.ts`
- T6: `README.md`, `docs/roadmap/v2.2-workflow-enhancements.md`, this plan’s evidence rows, `docs/pr/2026-12-31-v2-2-workflow-enhancements.md`

Protected assertions: ordinary Enhanced and Standard packs, parity digests, 36-call matrix, eight-tool inventory, v3 payload fields, v1 resume schema, six acceptance headers, ten plan sections.

## Out of scope

No new default profile, automatic rule edits, parallel writers, research-only shortcut, Auto routing changes, mandatory CI provider, telemetry, external model call, installer rewrite or new dependency. Keep repository release tags, version bumps and package publication separate. Do not edit `eval/`. See [later work](../roadmap/v2.2-workflow-enhancements.md#work-kept-separate).

## Tasks

Implement in order after receiving Gate 2 approval. OD1 and OD2 are resolved. For each task, supply the builder with the full task text, relevant decisions and reference patterns inline. Implementers must not read this plan file themselves. Run the build and relevant tests, record evidence, then conduct separate specification and quality reviews. Repeat affected checks and reviews after fixes. After two unsuccessful attempts on the same failure, stop and escalate.

At the first authorized point after Gate 2 and before implementation edits, run deferred C1 and the current C2/C3 baseline, then update Research context.

- [x] **T1 — Establish controls and measurements (R01, R09).** Owner: current builder. Writable paths: `tests/contract-comparison.test.ts`. Stop if ordinary comparison helpers or fixtures need to change.

  Create `tests/contract-comparison.test.ts` beside `tests/workflow-comparison.ts`. Import `cases` from `tests/workflow-cases.ts` and `captureWorkflows` / `normalizeWorkflowText` from `tests/workflow-comparison.ts`. Capture both aliases. For ordinary Enhanced, count `normalizeWorkflowText(record.text, fixtureRoot).length` once per case per alias and compare with the baseline table above. Count safeguards only in instructions outside the echoed user input: Gate 0/1/2, ten plan sections, six acceptance headers, spec-compliance then code-quality review, independent reviewer, and the two-attempt retry limit.

  Prove the checker detects in-memory mutations: delete a gate sentence, drop a required instruction, and remove a review mention. Do not write mutated fixtures to disk.

  Until T2 lands, C4 covers ordinary Enhanced measurement and the negative controls. Run C1, C2 and that baseline portion of C4.

- [x] **T2 — Assemble the opt-in contract (R01–R04).** Owner: current builder. Writable paths: `index.ts`, `workflows/enhanced-contract.ts`, `skills/rpbw-plus/SKILL.md`, `tests/mcp-stdio.test.ts`, `tests/pack-format.test.ts`, `tests/contract-comparison.test.ts`. Stop if `workflows/enhanced.ts`, `workflows/standard.ts`, `workflows/shared.ts` or `workflows/profile-selection.ts` would need ordinary-path edits.

  Thread the approved OD1 field through the shared strict schema. Add:

  ```ts
  contract_mode: z.literal(true).optional().describe(
    "Opt in to the Enhanced contract trial. Requires explicit profile \"enhanced\".",
  )
  ```

  to `planBuildSchema`. Keep `z.strictObject`. Reject the flag unless `profile` is explicitly `"enhanced"`. Use `.superRefine` if the combination cannot be expressed by the field schema alone. Pass the flag through `planBuildHandler`, `PlanBuildArgs` and `buildPlanBuildParts`. Select `enhancedContract` from `workflows/enhanced-contract.ts` only when the flag is set and Enhanced is selected. Reuse `gateInstructions` and `readProjectRules`. Keep the v3 payload unchanged. Mark the trial in generated instructions, for example `Profile: enhanced` plus a contract-trial marker, outside the payload.

  Mirror `workflows/enhanced.ts` for the first trial template so T2 can prove selection and compatibility before T5 shortens recaps.

  Update `skills/rpbw-plus/SKILL.md`: keep ordinary `RPBW+` unchanged. On an explicit trial request, call `listTools()`, confirm the advertised plan-build schema includes the approved field, then send the flag with `profile: "enhanced"`. If the field is absent or rejected, explain the upgrade and let the user choose ordinary Enhanced. Never silently downgrade an active trial.

  In `tests/mcp-stdio.test.ts`, extend the alias schema assertions so both plan-build tools advertise the optional field, still with `additionalProperties: false`. Cover omission, `contract_mode: "true"`, `false`, unknown keys, omitted profile, Standard, Auto, both aliases, Enhanced `target_paths` filtering, and recovery after rejection. In `tests/pack-format.test.ts`, assert the trial pack keeps Gates 0–2, clarification-is-not-approval, and the independent reviewer, while ordinary Enhanced text stays unchanged.

  Extend C4 to the twelve trial calls: six cases × two aliases. Run C1–C4.

  Context7: Zod `z.strictObject` and `z.literal(true)`; MCP `listTools()` for capability detection.

- [x] **T3 — Bound writes and verify outcomes (R05–R07).** Owner: current builder. Writable paths: `workflows/enhanced-contract.ts`, `skills/review-plan/SKILL.md`, `skills/review-implementation/SKILL.md`, `tests/review-plan.test.ts`, `tests/review-implementation.test.ts`. Stop if ordinary Enhanced review fixtures would need new required fields.

  Add task ownership, writable paths, protected assertions and scope-escalation stops to the trial template. Keep the six acceptance columns. Put ownership in Tasks, as in the invoice excerpt above.

  Extend the review skills for marked trial plans only. Plan review checks unique IDs, owners, writable paths and protected assertions. Implementation review compares changed paths and tests with approved scope, treats a deleted assertion, narrower fixture or skipped test as a finding, and allows an approved expectation update that preserves coverage. Keep `met` / `unmet` / `unverified`. A missing run stays `unverified`. Do not infer a clean tree from matching commit IDs.

  Add positive and negative fixtures to `tests/review-plan.test.ts` and `tests/review-implementation.test.ts`. Existing `CLEAN_ENHANCED_PLAN` and `CLEAN_DONE_ENHANCED_PLAN` must still pass. Check instructions and structural signals in C3 and C4. Use M2 for judgments about the substance of a change.

- [x] **T4 — Round-trip the handoff (R08).** Owner: current builder. Writable paths: `skills/rpbw-handoff/SKILL.md`, `tests/resume.test.ts`. Stop if `workflows/resume.ts` v1 fields or the 128 KiB limit would need to change.

  Document an optional compact block and a worked example in the handoff skill. Preserve the human-readable tables. The block names each repository snapshot once and refers to it by ID from check and review events. Include plan reference, task, role, run IDs, prerequisite links and pending reviews. The client validates references and expands them into v1 `repo` proofs before calling `rpbw_resume`. Keep trial metadata local. Obtain approvals and current facts independently.

  In `tests/resume.test.ts`, add a helper that expands shared snapshots into valid v1 input, calls `reconcile`, and compares the action with the original uncompressed case. Start from the existing `execution()` fixture whose missing spec returns `{ kind: "spec_review", taskId: "T1" }`. Test unknown snapshot IDs, duplicate runs, conflicting profiles, material plan changes, missing proof, copied approvals and the size limit. If expansion exceeds 128 KiB or a reference is missing, stop for reconciliation. Never truncate evidence.

  Run C2–C4 and M3.

- [x] **T5 — Shorten and compare (R09).** Owner: current builder. Writable paths: `workflows/enhanced-contract.ts`, trial-only assembly in `index.ts`, `tests/contract-comparison.test.ts`. Stop if ordinary Enhanced recap strings in `buildPlanBuildParts()` would change.

  Remove duplicate recaps from the trial template and its trial assembly path. Keep gate text, mandatory rules, original inputs, ten plan sections, six acceptance headers, both task reviews, the independent reviewer, failure rules and the two-attempt limit visible. Run C2, C4 and C5. Record each case and the median reduction as `100 × (1 − trial median / baseline median)`. Report regressions individually. Restore any lost safeguard before accepting size gains. Release requires a smaller median with no lost obligations. Treat 40–60% as an experiment. Keep the current Enhanced default regardless of the result.

- [ ] **T6 — Verify and document adoption (R01–R10).** Owner: current builder. Writable paths: `README.md`, `docs/roadmap/v2.2-workflow-enhancements.md`, this plan’s Result and Evidence cells, `docs/pr/2026-12-31-v2-2-workflow-enhancements.md`.

  Update README and the roadmap with the approved interface, capability detection, skill upgrade, fallback and measured limits. Document rollback: omit the flag, reload ordinary Enhanced, and merge a customized `rpbw-plus` skill with `git diff --no-index`. Rehearse opt-in, an older server, a customized skill and rollback. Record unresolved issues.

  Run all C and M checks on the final candidate. Rerun every acceptance command. Require a fresh independent review against the original request, approved decisions, diff, check results and every Acceptance criteria row. Save `docs/pr/2026-12-31-v2-2-workflow-enhancements.md` only after required checks and reviews pass. Use why-focused capability bullets rather than a file enumeration.

### Implementation details and failure cases

**Approved opt-in (OD1).** Existing servers reject the extra field. Check `listTools()` first. If unavailable, explain the upgrade and let the user choose whether to use ordinary Enhanced. Never silently downgrade an active trial.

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

The natural pauses are after T1, T3 and T5 once their checks and both reviews pass. This section creates no checkpoint. On request, record profile `enhanced`, the approved revision, remaining decisions, trial selection, working changes, evidence, pending reviews and one next action in the existing handoff format at `docs/handoffs/2026-12-31-v2-2-workflow-enhancements.md`.

**Next decision** — Keep T6 open until M1–M3 have redacted evidence for the revised trial and independent acceptance is repeated. Release packaging, version bump and npm publication remain out of scope.

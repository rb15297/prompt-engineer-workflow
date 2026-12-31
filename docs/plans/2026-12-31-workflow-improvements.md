# Workflow improvements for v2.1

**Profile:** `enhanced`

**Base** — [master at c9e56f8](https://github.com/rb15297/prompt-engineer-workflow/commit/c9e56f843f3308d3acfcc2165e1fdea4fb01a9a2) · server 2.0.0

**Approval** — Gate 0 “Go” approved research. Gate 1 “go” approved the plan. Gate 2 “go” approved local T1–T6 on plan commit `8e241f1` (SHA-256 `190e887945217795e36f7475a80e814f9be959f49f09a9b214a3aab5222ea4a0`). The three approvals were distinct chat messages.

## Goal

Original request — “find the best ways to improve this workflow https://github.com/rb15297/prompt-engineer-workflow”

The audit found three ways a user could receive misleading verification advice. A resume can reuse old checks as a fresh review, a formatting change can hide failed or missing evidence, and matching branch names can look like proof of the tested revision. Fix those first. Also prevent a misspelled profile from silently selecting Standard. Keep the server local and stateless, with approvals and semantic judgments in the client.

The original request is for recommendations. The v2.1 work below is the proposed first implementation slice. Later releases are options for separate approval. No release or publication is included.

## Acceptance criteria

R01 records the original request. R02–R13 track the v2.1 work approved at Gate 2. Phase 1 observations appear separately below.

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | “find the best ways to improve this workflow https://github.com/rb15297/prompt-engineer-workflow” | T6 | Independently trace each immediate recommendation to a reproduction, fix, test and remaining risk. Confirm the roadmap distinguishes measured facts from targets. | Pass | Independent acceptance A4 traced immediate recommendations to reproductions, fixes, tests and residual risks. Future roadmap targets are explicitly unmeasured. |
| R02 | Prevent reused checks from proving completion | T1 | A→B→C→A→B→C stops at acceptance. A→B→C→D→E→F completes for Enhanced. Exercise cross-task and nonadjacent reuse. | Pass | Reused IDs stop at acceptance and six distinct IDs complete. f584eaf (C2, C3). |
| R03 | Reconcile conflicting profile facts | T1 | Enhanced checkpoint and pending current choice block implementation. A pending checkpoint still asks for a choice. Missing optional current profile preserves the recorded choice. | Pass | Conflicting profiles block while absent observations preserve the recorded profile. f584eaf (C2, C3). |
| R04 | Never silently lose Enhanced acceptance evidence | T2 | Both reviews flag missing, malformed and empty tables. On the release plan, retain 18 IDs and R06 with the original header. A renamed header produces a visible structural finding. | Pass | Both reviewers flag malformed and mixed tables. Original 18 IDs and R06 warning preserved. ccf245d and 1ed4aaf (C2, C3). |
| R05 | Respect the declared status of open decisions | T2 | D6–D11 in the implementation plan produce zero false blockers. Changing one status to Open blocks both reviews even when the resolution text says approved. | Pass | Six resolved entries accepted and explicit Open blocks. ccf245d (C2, C3). |
| R06 | Separate failures, unknown results and passing evidence | T3 | Test explicit failures, counts, formatting, unknowns, incomplete evidence and passing controls. Preserve every affected ID in findings. | Pass | 19 evidence combinations and 32 count cases preserve IDs and severity order at 594963d, 45281f7 and 57250f1 (C2, C3). |
| R07 | Compare the exact tested and current revisions | T4 | Matching named branches and abbreviated IDs remain unverified. Full equal, different, missing, dirty and incomparable IDs have distinct expected outcomes. | Pass | Matched full IDs only. Abbreviations, matching labels and unequal lengths stay unverified. 9b9289a (C2–C4). |
| R08 | Reject invalid plan-build options on both aliases | T5 | A typo, unknown key or invalid profile errors without a usable pack. A valid call immediately afterwards succeeds. | Pass | Both aliases return errors without a pack for unknown keys and bad profiles. A valid Enhanced request succeeds afterwards at 1668873 (C4). |
| R09 | Preserve valid clients, aliases and default behavior | T5 | Check omitted, Standard, Enhanced and Auto on both tool names, schema parity, eight tool names and v3 result framing. | Pass | C4 at 1668873 verified eight tools, matching alias schemas, omitted and explicit profiles, Auto and v3 framing. |
| R10 | Explain migration and recovery | T5 | Walk through examples for stale checkpoints, malformed tables, unresolved revisions and extra keys. Each gives the client a specific corrective action. | Pass | S5 and Q5 checked all four recovery instructions in [Updating existing clients and checkpoints](../../README.md#updating-existing-clients-and-checkpoints) at 1668873. |
| R11 | Keep approval and review boundaries intact | T6 | Verify three fresh gates, separate task reviews, Enhanced independent acceptance and unchanged read-only flags. Review the diff for new file, Git, model or network access in workflow logic. | Pass | Gate messages and S1–S5 / Q1–Q5 recorded here. Final diff preserves templates and read-only flags. No workflow imports added for file, Git, model or network access. |
| R12 | Prevent regressions across the server | T6 | Run C1–C6 on the final candidate. Record exact revision, working changes, counts, skips and exit codes. | Pass | C1–C6 on clean f82204b exited 0. All 166 tests passed with no skips. |
| R13 | Require current evidence before completion | T6 | Compare each row with its tested snapshot and reviews. Obtain fresh independent acceptance, then save and read back the local PR summary. | Pass | A4 completed before the local [summary](../pr/2026-12-31-workflow-improvements.md) was saved. Parent readback verified the candidate ID, migration steps, limits and test counts. |

Run these commands from the repository root on Node 24.22.3 with the locked dependencies. C2 builds the stdio entry point required by C4. C5 also rebuilds through `pretest`. Use the existing Windows and Ubuntu CI matrix on Node 22 and 24 when remote execution is separately authorized. Report remote results separately.

| Check | Exact command | Expected outcome |
| --- | --- | --- |
| C1 | `node_modules/.bin/tsc --noEmit` | Type check exits 0 |
| C2 | `npm run build` | TypeScript emits the current server and exits 0 |
| C3 | `node --import tsx --test tests/resume.test.ts tests/review-plan.test.ts tests/review-implementation.test.ts` | Focused cases pass |
| C4 | `node --import tsx --test tests/mcp-stdio.test.ts tests/pack-format.test.ts tests/repo-root.test.ts tests/profile-selection.test.ts tests/workflow-parity.test.ts` | Protocol, skill and compatibility checks pass |
| C5 | `npm test` | Full suite exits 0 with no unexpected skips |
| C6 | `git diff --check c9e56f843f3308d3acfcc2165e1fdea4fb01a9a2` | No whitespace errors. Inspect new untracked files separately before inclusion. |

## Research context

### Baseline

The temporary checkout was prepared to run the Enhanced tool before research. Phase 1 made no tracked edits. All short references below refer to `c9e56f843f3308d3acfcc2165e1fdea4fb01a9a2`.

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| c9e56f8 | `git rev-parse HEAD`, `git --no-optional-locks status --short --branch`, `git diff --check`, `node --version` | Clean master, Node v24.22.3 | None |
| c9e56f8 | `node_modules/.bin/tsc --noEmit` | Passed | None |
| c9e56f8 | `for suite in tests/{debug-workflow,profile-selection,resume,review-implementation,review-plan,workflow-parity}.test.ts; do TSX_DISABLE_CACHE=1 node --import tsx "$suite" || exit; done` | 9 + 5 + 13 + 10 + 11 + 3 = 51 passing tests | Bash loop. Six files also passed together. |
| c9e56f8 | `node tests/invoice.test.ts` | One additional test passed outside the sandbox | In the sandbox, MCP returned -32000 connection closed. The same command passed on retry with broader process access. |
| c9e56f8 | `node --input-type=module` with in-memory calls to the compiled exports described in T1–T5 | Reproduced the four issue groups below | Behavioral gaps in passing code. These probes were exploratory, not committed tests. |
| c9e56f8 | GitHub Actions [push run 50719185285](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50719185285) | All four Ubuntu and Windows jobs passed | Existing remote evidence covers the base only |
| c9e56f8 | `npm run build`, `npm test` | Gate 2 baseline, both exited 0 before implementation. 148 passed, 0 skipped on Node 24.22.3. | Deferred during Phase 1 because of writes. Full suite used working stdio outside the sandbox. |
| c9e56f8 | Live Cursor behavior, token use and elapsed task time | not run | No live session was evaluated. The comparison suite measures emitted MCP instructions. |

### Reference implementations and constraints

| Layer | Reference | Pattern to preserve and observed risk |
| --- | --- | --- |
| Resume | [Reconciliation](../../workflows/resume.ts#L130-L158) and [completion test](../../tests/resume.test.ts#L159-L174) | Return one next action. Adjacent dependency checks currently permit previously used IDs. Current profile pending can still lead to implementation. |
| Checkpoint | [Handoff skill](../../skills/rpbw-handoff/SKILL.md#L26-L61) | Independently corroborate approvals and snapshot facts. The outgoing template omits details needed to reconstruct run dependencies. |
| Reviews | [Plan inspection](../../workflows/review-plan.ts#L401-L525) and [implementation inspection](../../workflows/review-implementation.ts#L453-L549) | Keep the pure TypeScript parser and typed findings. Two table scans can disagree. A missing column currently removes an entire table from inspection. |
| Real plans | [Release](2026-12-21-v2.0-release.md) and [implementation decisions](2026-12-19-review-implementation.md#L194-L205) | The eight historical plans are read-only examples. Mutate only in-memory copies. The release contains 18 IDs and an unverified R06. Six decorated statuses triggered a single false blocking finding. |
| Revision evidence | [Revision comparison](../../workflows/review-implementation.ts#L300-L324) and [resume schema](../../workflows/resume.ts#L5-L16) | Reuse the 40/64-character identifier convention. An arbitrary matching branch label currently returns matched. Resolve identity on the client. |
| MCP boundary | [Alias registration](../../index.ts#L704-L759), [strict debug input](../../workflows/debug-workflow.ts#L18-L38) and [stdio tests](../../tests/mcp-stdio.test.ts#L253-L267) | Share one alias schema. The current handler strips extras despite advertising a closed schema. Preserve the existing successful response format. |
| Prompt cost | [Enhanced instructions](../../workflows/enhanced.ts) and [comparison scope](../../tests/workflow-comparison.ts#L212-L237) | For the original request in the rule-free checkout, Standard emitted 6,536 characters and Enhanced 11,490. The Enhanced recap alone was 1,453. These are character counts, not token or latency measurements. |
| Client and upgrades | [Auto selector](../../workflows/profile-selection.ts#L41-L56), [installer](../../scripts/install-skills.ps1#L8-L25) and [CI](../../.github/workflows/ci.yml) | Punctuation can change a profile choice. Existing skill copies are preserved. Keep these policies stable in v2.1 and measure alternatives later. |

The MCP [tool specification](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2025-11-25/server/tools.mdx) supports schema validation. The OpenAI Agents SDK examples for [approval and resume](https://github.com/openai/openai-agents-python/blob/main/docs/human_in_the_loop.md) and [tracing](https://github.com/openai/openai-agents-python/blob/main/docs/tracing.md) inform later client-side work. No SDK adoption or hosted tracing is proposed.

## Architecture

Keep the existing eight MCP tools. The client collects approved facts, resolves Git identities and makes semantic judgments. The server validates inputs, checks consistency and returns instructions or one next action.

```mermaid
flowchart TD
    Client[Client with approved context] --> Alias[Shared plan-build input schema]
    Alias -->|Valid| Pack[Existing Standard, Enhanced or Auto pack]
    Alias -->|Invalid| Error[Input error]
    Client --> Resume[Resume reconciliation]
    Resume --> Proof[Check snapshot, run IDs and prerequisite order]
    Proof --> Action[One next action or blocker]
    Client --> Parsed[Shared Markdown inspection]
    Parsed --> Plan[Plan structure and decisions]
    Parsed --> Impl[Implementation evidence and results]
    Client --> Revisions[Compare full revision IDs]
    Revisions --> Impl
    Plan --> Advice[Read-only review findings]
    Impl --> Advice
    Advice --> Human[Client review and user decisions]
    Action --> Human
```

Keep the shared inspection helper in `workflows/review-plan.ts`. Return the existing public inspection result from `inspectPlanStructure`. Internally expose parsed acceptance rows and task lines to the implementation reviewer. Avoid serializing raw parsed rows into tool metadata. No new package or persistence layer is needed.

## Decisions

| ID | Decision | Reason and tradeoff |
| --- | --- | --- |
| D1 | Use unique run IDs across the active verification chain. Keep checkpoint references to the same observed event legal. | Prevent an earlier task review from satisfying final acceptance. Some older checkpoints will require targeted reruns. |
| D2 | Derive both review results from one parse. Reuse existing finding codes and severity ordering. | Keep v1 review output compatible. Explicitly flag unsupported structure instead of guessing how to interpret renamed columns. |
| D3 | Only full 40- or 64-digit hex commit IDs of the same length can match. Ignore case. | Prefix matching cannot establish identity. The MCP server can check shape and equality only. The client still establishes provenance and working-tree status. |
| D4 | Enforce the advertised closed input schema on both plan-build aliases at the proposed v2.1 boundary. Keep the v3 output, valid input names and omitted-profile default. | Clients sending undocumented extra keys must remove them before upgrading. Document this behavior change. Do not add a fallback that drops a failed profile request. |
| D5 | Preserve three approvals, both task reviews, fresh Enhanced acceptance, the local stdio server and the current comparison fixtures. | This slice improves deterministic advice. It cannot authenticate users or prove that a client obeyed an instruction. |
| D6 | Retain the installed dependency versions. Check new behavior through existing TypeScript and stdio tests. | No library migration or new dependency is required. |

## Open decisions

| ID | Topic | Resolution | Status |
| --- | --- | --- | --- |
| OD1 | Context7 availability | Context7 was unavailable in this session. Use the existing strict-input idiom in `workflows/debug-workflow.ts` and `workflows/resume.ts`. Checked the installed Zod 4.6.7 declaration and ran a local parse probe. An omitted profile selected Standard, a valid Enhanced profile was preserved and `profle` was rejected. No new third-party API is proposed. | Resolved |

## Scope boundary

Only T1–T6 below were approved for local implementation. Effort is relative engineering effort, including tests. Priority reflects the risk of misleading a user about readiness.

| Order | Group | Change | Benefit | Effort | Main risk and success measure |
| --- | --- | --- | --- | --- | --- |
| 1 | Core | Resume evidence and profile reconciliation | Prevent false completion and conflicting continuation | Medium | Avoid invalidating matching checkpoint copies. Pass R02–R03. |
| 2 | Core | Shared parsing and status classification | Surface missing proof and avoid unnecessary Gate 2 delays | Medium | Preserve Standard and fenced examples. Pass R04–R06. |
| 3 | Quick win | Full revision comparison | Remove false confidence in a moving branch | Small | Older callers must resolve prefixes. Pass R07. |
| 4 | Quick win | Strict alias input and migration guidance | Stop silent loss of Enhanced verification | Small | Reject previously ignored keys visibly. Pass R08–R10. |
| 5 | Core | Full verification and independent review | Protect existing clients and workflow guarantees | Medium | Require current evidence for R01 and R11–R13. |

### Later roadmap for separate approval

| Horizon | Evidence and opportunity | Proposed experiment and success measure | Effort and risk |
| --- | --- | --- | --- |
| v2.2 | The Enhanced pack repeats requirements. Review packs embed the instructions to invoke their own tools. | Remove duplicate invocation guidance first. Measure progressive loading against the existing six cases. Target 40–60% fewer initial Enhanced characters. Preserve every gate and review and check total conversation cost. | Medium. Moving critical rules out of view can lower compliance. Keep the current pack available during trials. |
| v2.2 | A research-only request currently enters the build sequence. Auto returns identical rule-free v3 metadata for pending and selected profiles. | Prototype an explicit research-only shortcut that ends with findings. Add versioned state for selection and the next action. Test equivalent punctuation variants and mixed tasks. Require zero edits in audit trials and unambiguous state in all fixtures. | Medium. Preserve explicit shortcuts, existing v3 clients and cautious fallback. |
| v2.2 | The outgoing handoff lacks some incoming proof fields. Skill upgrades require manual comparison. | Round-trip a compact optional checkpoint with shared snapshots under 128 KiB. Preview updates only for known old copies. Verify zero changes to customized copies and dry runs. | Medium. Keep independent approval evidence and legacy reading. |
| v2.3 | The 36-pair comparison checks emitted text. Cursor outcomes are unverified. | Repeat bounded edit, export, migration, stale handoff, failed check and interruption trials with the same model and starting revision. Record exact inputs, tool calls, user stops, edits, retries, token usage and elapsed time locally. Target zero unauthorized edits or gate skips, all seeded omissions detected and under 5% unnecessary questions. | Medium. Report model, sample sizes and variance. Redact evidence and keep logs opt-in. |
| v3.0 | Ten Enhanced tasks prescribe at least 31 implementation and review assignments before retries. | After approved research, suggest effort by risk and parallelize only tasks with disjoint ownership and verified dependencies. Compare median tokens and duration to v2.3, targeting 30% and 25% reductions respectively with no lost verification. | High. Check client capabilities, cap concurrency and fall back to serial work when dependencies overlap. Never silently lower an explicit profile. |

## Out of scope

Do not edit prior plans, release records, historical comparison pins, CI, the installer, package versions, lockfile, dependencies, `workflows/standard.ts`, `workflows/enhanced.ts`, `workflows/shared.ts` or `workflows/profile-selection.ts`. Preserve all unrelated local work. Exclude new agents, persistent memory, external model calls, hosted telemetry and changes to approval policy. No push, PR creation, merge, tag, package publication or live Cursor claim follows from this plan.

## Tasks

After Gate 2, verify the approved plan digest and base, run C2 and C5 before editing implementation files, then update the baseline. Preserve the original plan digest separately from routine evidence updates. Work in order so overlapping test files have one owner at a time.

For each task, give a fresh implementer its full instructions, approved decisions and reference patterns inline. Keep the plan with the parent. Demonstrate each defect before the fix, then rerun the relevant build and tests. Record outcomes against the tested revision and uncommitted snapshot. Request a specification review followed by a separate quality review. Mark a task complete only after both and all relevant checks pass.

### T1 — Reconcile current evidence

- [x] Update `workflows/resume.ts`, `tests/resume.test.ts` and `skills/rpbw-handoff/SKILL.md`. Use `follows`, `evidenceStatus` and the existing action ordering. Run C2 and C3.

**T1 verification** at `f584eaf` — Five new regression cases failed on the base. C2 and C3 then exited 0, with 40 individual tests confirmed and 6 additional handoff checks passing. Spec review S1 and quality review Q1 passed in order.

Count each active proof once, including checks across tasks. Reject reused nonadjacent IDs, repeated dependencies, references to future steps and cycles. Preserve the prior failure and snapshot checks. On a collision request the earliest affected verification step with `verification_stale`. A failed check must still block. Compare checkpoint and observed copies of the same event without registering them twice. Tell the outgoing skill to record run IDs, prerequisites and the tested snapshot in its existing evidence column.

```ts
// Example for the first final step after task verification.
const rerun = { ...passed, run: "D", after: ["C"] }
const independent = { ...passed, run: "E", after: ["D"] }
const summary = { ...passed, run: "F", after: ["E"] }
```

Replace the current recycled positive fixture with genuinely distinct runs. Retain the old sequence as a negative case. Cover a second task, an unchanged earlier pass, valid Standard completion without an independent step and an explicit pending observation conflicting with a resolved checkpoint. Use the existing `profile_conflict` blocker for that contradiction. Preserve `choose_profile` for a pending checkpoint.

### T2 — Parse a plan once per request

- [x] Update `workflows/review-plan.ts`, `workflows/review-implementation.ts`, `tests/review-plan.test.ts` and `tests/review-implementation.test.ts`. Reuse heading, fenced-content, table and ID helpers. Run C2 and C3.

**T2 verification** at `ccf245d` — Five original cases failed on the base. S2 found mixed-table omissions with two renamed columns. Q2 found a hidden unchecked task after nested headings. Reproduced and corrected both. C2 and C3 exited 0 with 46 individual tests passing. Replayed all eight historical plans. S2 and Q2 passed again in order.

Retain the existing Enhanced indicators, including profile metadata and the baseline table. For Enhanced plans require a nonempty table with the six unique canonical columns. Surface missing, duplicated or renamed required headers and empty bodies as `incomplete_acceptance_rows` in both reviewers. Retain IDs from valid rows and existing duplicate-ID checks. Do not impose the table on ordinary Standard prose. An explicit Status or State takes precedence over narrative Resolution. Normalize Markdown around the status word before checking a trailing decision reference. Treat contradictory explicit statuses as unresolved.

```ts
const damaged = releasePlan.replace("| Evidence |", "| Proof |")
const decorated = "**Resolved** (D6)"
```

Use read-only historical fixtures in the tests. Cover both directions of the status change, CRLF, fenced examples, escaped pipes, blank bodies and the unchanged release plan. Avoid a second section scan in the implementation reviewer.

### T3 — Classify results conservatively

- [x] Update `workflows/review-implementation.ts` and `tests/review-implementation.test.ts` using the shared rows from T2. Run C2 and C3.

**T3 verification** at `594963d` — Confirmed missed failures and placeholder evidence before correction. S3 and Q3 identified zero-count labels and a decorated failure after a pass. Added controls for both. C2 and C3 exited 0 with 47 tests. S3 and Q3 passed in order on the corrected code.

Keep planning-time `not run` legal. During acceptance, distinguish an explicit failure from missing proof. Recognize positive failure counts and decorated failures before testing pass markers. Avoid counting zero failures as a failure. Require affirmative passing evidence. Route unknown and skipped outcomes to `unrecorded_acceptance_results`. Do not infer semantic acceptance from a syntactically valid row.

```ts
const failures = ["Failed", "1 failed", "❌ Failed", "4 passed, 1 failed"]
const unverified = ["not run", "skipped", "unclear"]
const passesWithEvidence = ["Pass", "Passed", "4 passed, 0 failed"]
```

Check each class with a requirement ID and include a passing label with blank evidence as a negative control. Preserve existing failure and unrecorded codes and ordering.

### T4 — Require concrete revision identity

- [x] Update `workflows/review-implementation.ts`, `skills/review-implementation/SKILL.md`, `tests/review-implementation.test.ts` and `tests/mcp-stdio.test.ts`. Check related assertions in `tests/repo-root.test.ts` and `tests/pack-format.test.ts`. Run C2–C4.

**T4 verification** at `9b9289a` — A seven-character prefix incorrectly matched before the fix. C2 through C4 exited 0, 49 focused and 83 contract tests passed. Repeated C4 after the final skill wording. S4 and Q4 passed in order.

```ts
const fullCommit = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i
```

Replace prefix matching with equality of normalized full IDs. Treat mixed lengths, both identical short strings and matching `feature/export` labels as `unverified_revision`. Preserve missing, uncompared, stale and dirty cases. Keep dirty status visible separately when unknown. State that a match compares supplied IDs only. Require the client to resolve abbreviations independently and never infer clean working changes from equal IDs. Keep all Git commands outside the server.

Change the prefix-match assertions to explicit negative cases. In `tests/mcp-stdio.test.ts` use unequal full IDs for the stale fixture, equal full IDs for the dirty fixture and full IDs for the framing and recovery fixtures. Keep the original severity ordering, marker preservation and post-error recovery assertions. In `tests/repo-root.test.ts`, update the skill assertion that singles out prefixes shorter than seven characters to cover all unresolved abbreviations. Keep the read-only resolution instructions.

### T5 — Validate both aliases and document migration

- [x] Update `index.ts`, `tests/mcp-stdio.test.ts` and `README.md`. Follow the strict object pattern in `workflows/debug-workflow.ts` and keep shared handler registration. Run C2 and C4.

**T5 verification** at `1668873` — The base returned Standard on both names for `profle`. The new tests reject malformed input and preserve the next valid call. C2 and C4 exited 0 with 83 tests passing and zero skips. S5 and Q5 passed in order.

```ts
// Change only the plan-build input declaration. Retain all current descriptions.
const planBuildSchema = z.strictObject({
  profile: profileSchema.default("standard"),
  ...codingTaskSchema,
  ...projectSchema,
})
```

Replace the ignored-extra assertion with rejection tests for both aliases. Test `profle: "enhanced"`, an unrelated unknown key, bad profile values, omitted profile, supported explicit profiles and a valid call after an error. Check `isError`, absent structured success data and no generated plan on invalid input. Confirm the advertised schema and actual SDK handler agree. Do not change the shared input helper for unrelated tools.

Document exactly which clients need changes. Remove unknown keys, send the intended profile explicitly, preserve all original task inputs on correction, resolve revisions, and rerun missing proof. Never retry a rejected Enhanced request as Standard.

### T6 — Verify the candidate and summarize it locally

- [x] Rerun C1–C6 on the final candidate. Record branch, revision, staged, unstaged and untracked changes, commands and exit codes. Update this plan and prepare `docs/pr/YYYY-MM-DD-workflow-improvements.md` with the execution date after acceptance.

**First verification run** — Tested `a4eeebd8761ff86e84f6ffefbc582b671c85de5b` on `codex/workflow-reliability`, Linux with Node 24.22.3. No staged, unstaged or untracked changes before or after C1–C6. This run was superseded after independent review identified a second, malformed table that both reviewers skipped.

| Run | Outcome | Exit |
| --- | --- | --- |
| C1 | TypeScript type check passed | 0 |
| C2 | Compiled server successfully | 0 |
| C3 | Three focused files passed. A second run with `--test-isolation=none` counted 49 passing cases. | 0 |
| C4 | 83 protocol and compatibility tests passed | 0 |
| C5 | 163 tests passed, up from 148 at baseline. No failures, cancellations, skips or pending tests. | 0 |
| C6 | Diff whitespace check passed. No protected files changed. | 0 |

The test counts overlap. C4 and C5 used the same working subprocess permissions as the baseline. Additional in-memory MCP checks on the compiled candidate verified the two aliases, immediate Enhanced recovery, correct and malformed historical evidence, mixed results, profile conflicts, reused and fresh proof chains and both review tools’ read-only flags. No live editor or hosted CI run was performed for this candidate.

S6 and Q6 passed on the first run. Independent review A1 withheld acceptance because `ID / Requirement / Task / Check / Outcome / Proof` was missed after a valid table. The additional test reproduced this omission. During correction, a supplemental command labeled R1 triggered an incorrect warning. A second control reproduced that case. Both checks must pass before acceptance.

**R04 correction** at `1ed4aaf` — A further control with ID `REQ-3` showed why ID spelling was unreliable. The shared parser now uses heading combinations to recognize malformed secondary tables. C2 and C3 passed, including 50 focused tests. Both reviewers warned on the damaged release fixture while retaining its 18 valid IDs. Supplemental command tables passed with C1 and R1 labels. Fresh specification and quality reviews passed in order.

**Second verification run** — `103f7e4bfef2417b6b7e41f6a794ec07e6970ff2` on `codex/workflow-reliability`, Linux and Node v24.22.3. The index, tracked files and untracked file list were clean before and after the six commands. Independent review confirmed the R04 correction but found that two zero-count result formats were incorrectly blocking. This run is superseded.

| Run | Outcome | Exit |
| --- | --- | --- |
| Second C1 | No TypeScript errors | 0 |
| Second C2 | Compiled the server | 0 |
| Second C3 | 50 focused tests passed | 0 |
| Second C4 | 83 compatibility tests passed | 0 |
| Second C5 | All 164 tests passed. No failures, cancellations, skips or pending tests. | 0 |
| Second C6 | No whitespace issues relative to c9e56f8 | 0 |

The full suite includes the focused and compatibility tests. The compiled MCP smoke checks passed again for both aliases, both reviewers, profile conflicts and fresh versus reused run chains. The independent review’s exact R19 reproduction raised a visible structural warning in both reviewers while retaining the valid table’s 18 IDs and the R06 unverified finding.

**R06 correction** at `45281f7` — Independent review A2 reproduced blocking findings on `Failures 0` and `Failed (0)`. Follow-up reviews identified a later positive count after a zero and a passing count assigned to the next label. The reviewer now consumes each count once. Added paired positive and zero controls for 12 formats. C2, C3 and 51 focused tests passed, followed by renewed specification and quality approvals.

**Third verification run** — Tested `44029dc54ed153f62c40f52481f0406c5cd746e2` on `codex/workflow-reliability`, Linux and Node v24.22.3. Staged, unstaged and untracked changes were empty before and after these six commands. The two earlier runs above record the review findings and have been superseded.

| Run | Outcome | Exit |
| --- | --- | --- |
| Third C1 | TypeScript reported no errors | 0 |
| Third C2 | Server built successfully | 0 |
| Third C3 | 51 focused tests passed | 0 |
| Third C4 | 83 compatibility tests passed | 0 |
| Third C5 | Full suite passed 165 tests with no failures, cancellations, skips or pending tests | 0 |
| Third C6 | Diff against c9e56f8 had no whitespace errors | 0 |

The full suite includes C3 and C4. Additional compiled MCP checks confirmed malformed input rejection and recovery, distinct proof chains, profile conflicts, damaged and intact tables, read-only flags and all result examples raised during review. In particular, `Failures 0` and `Failed (0)` remain unverified and `Failed (0) Errors (2)` blocks. The damaged secondary table produced a warning in both reviewers alongside the 18 valid IDs. Independent review A3 confirmed those corrections but identified `1 test failed`, `2 tests failed` and `4 passed ❌ Failed` as unverified instead of blocking. This run is superseded.

**R06 follow-up** at `57250f1` — Reproduced all three phrases, then associated counts with the result across words such as “tests” and recognized explicit failures following another result. Added zero controls and positive cases. C2 and C3 passed with 52 focused tests. Both specification and quality reviews passed on the corrected implementation.

**Final acceptance run** — `f82204b3de61dfaba23cfa64044365b7152e00a1`, branch `codex/workflow-reliability`, Linux, Node 24.22.3. The checkout was clean with no staged, unstaged or untracked files before or after C1–C6. This run supersedes all earlier runs. Only the plan evidence and local summary follow this tested revision.

| Run | Outcome | Exit |
| --- | --- | --- |
| Final C1 | No type errors | 0 |
| Final C2 | Server built successfully | 0 |
| Final C3 | 52 focused tests passed | 0 |
| Final C4 | 83 compatibility tests passed | 0 |
| Final C5 | 166 tests passed, 18 more than baseline, zero failures, cancellations, skips or pending tests | 0 |
| Final C6 | No whitespace errors from c9e56f8 | 0 |

C5 includes C3 and C4. The compiled client checks repeated all prior controls. All three explicit failure examples raised blocking findings, zero-only counts remained unverified, and `4 passed, 0 failed` with evidence passed. Both reviewers detected the malformed secondary table, retained 18 original IDs and kept their approval boundaries. Both plan-build names rejected extra keys, accepted corrected Enhanced calls and retained their output schemas. Recycled proof stopped at acceptance and fresh proof completed.

**Independent acceptance A4** — Specification and quality reviewers approved the final verification evidence in order. A fresh reviewer compared the original request, decisions and all 13 rows with the diff and final checks at `f82204b`. The reviewer confirmed R01–R12 and found no outstanding issues in scope. The parent then saved and verified the summary to close R13.

Recheck the negative examples against corrected positive controls. Compare the final diff with the scope and protected files. Finish task reviews on the verification evidence. A fresh independent reviewer then checks the original request, approved decisions, every requirement and actual diff, including obligations omitted from this table. Record that verdict before writing the summary. The parent checks the saved summary and closes R13. Summarize user benefits, migration steps, verification and remaining limitations. Keep future roadmap targets distinct from measured outcomes.

For any failure, report immediately and pause dependent work. Compare with baseline and distinguish an existing defect, new regression and environment limitation. Never suppress a failing assertion to force a pass. Repair only within scope. Repeat relevant checks and reviews and the final suite and independent review after fixes. Escalate scope changes or new tradeoffs immediately. After two unsuccessful repairs of the same failure, stop with attempts, outputs and impact. Missing, stale or unresolved evidence blocks completion.

## Agent handoff

Suggested pause points are after T1, T3 or T5 once checks and both reviews pass. No handoff is created by default. Only on an explicit request, save `docs/handoffs/YYYY-MM-DD-workflow-improvements.md` using the [handoff skill](../../skills/rpbw-handoff/SKILL.md). Record the Enhanced profile, original request, phase, pending gate, plan identity, scope and protected files. Keep both tables below.

| Branch and SHA | Working changes | Approved gates and plan revision | Exact next action |
| --- | --- | --- | --- |
| Observed branch and commit | Staged, unstaged and untracked paths and fingerprints | Distinct approval references and approved plan identity | One verified action |

| Completed tasks | Pending checks and reviews | Evidence and revision | Blockers |
| --- | --- | --- | --- |
| IDs and checkbox state | Outstanding steps | Commands, results, run IDs, dependencies and snapshot | Unknowns, failures and decisions |

On resume, independently reconcile approvals, status, diffs, recent commits, plan revisions and evidence before editing. Preserve user work. Treat routine evidence updates as progress. Report material discrepancies and request fresh approval at the affected gate for changed scope, uncertain authority or a new tradeoff.

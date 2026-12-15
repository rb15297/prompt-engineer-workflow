# v1.2.0 workflow quality

**14 December 2026 · RPBW Phase 3 · Local acceptance complete**

[rb15297/prompt-engineer-workflow](https://github.com/rb15297/prompt-engineer-workflow) · `codex/v1.2-workflow-quality` · Starting revision `04c48f5b0dc5182484ad48ea5099dfc4ef024457`

Gate 0 authorized research. Gate 1 authorized this plan. All nine design decisions are resolved. The owner gave a fresh “go” at Gate 2 on 14 December 2026 after resolving D1–D9. Implementation, review, a branch push and Actions verification are approved.

## Goal

Make each original requirement traceable from the user's request to evidence of completion. Improve how Cursor clarifies the request, establishes a baseline, plans checks, recovers from failures, reviews the outcome and resumes work. Keep the TypeScript MCP server a local, stateless prompt packager.

Use the [v1.2 handoff](../handoffs/2026-12-14-v1.2-workflow-quality.md) and the owner's request as the acceptance source. Preserve all eight requirements, the three approval gates and the delivery restrictions. The invoice export is a comparison fixture only.

## Acceptance criteria

### Requirement register

In Phase 3, replace each pending result and evidence entry with the actual outcome, check name, revision or reviewed diff, and a concise observation or log reference. An unavailable check must carry a reason. A required check with missing evidence blocks acceptance.

| ID | Original requirement | Task | Check and observable outcome | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R1 | Intelligent requirement clarification | T2, T8 | Ambiguity, complete control and approval tests distinguish product choices from repository facts. Only the rewrite ends in Gate 0. | Passed | `699bc5f`, `99c818d` · Ambiguity, specified control, repository facts and fresh approval checked. No claims about an unobserved model. |
| R2 | Baseline verification | T1, T3, T8 | Instructions record commands, revision, results, prior failures and deferred checks. Compare the real baseline with candidate results. | Passed | `7797ebe` · Baseline and deferred-check assertions plus both T1 runs in Research context. The cache failure was environmental. |
| R3 | Requirements traceability | T3, T8, T9 | A six-field row maps each original requirement to work and evidence inside Acceptance criteria. All ten plan sections remain ordered. | Passed | `7797ebe`, `99c818d` · Ten headings and six fields verified. The fixture separates eight original obligations and checks the tracing instructions outside the echoed prompt. |
| R4 | Failure handling and recovery | T4, T8 | Failed-check fixture requires diagnosis, a pause for dependent work, bounded repair, repeat checks and reviews, or escalation. | Passed | `d9ea047`, `99c818d` · Existing and new failures distinguished. The quoted-field case verifies pause, repair boundaries, rechecks and escalation after two unsuccessful attempts. |
| R5 | Independent final acceptance review | T4, T9 | Both task reviews remain. A fresh reviewer checks completeness against the original request before the PR summary. Missing or stale evidence blocks sign-off. | Passed | `d9ea047` · Ordered reviews and missing-evidence checks. A fresh reviewer accepted the complete `e01c549` code diff, decisions and evidence and independently reproduced the comparison. |
| R6 | Intelligent project-rule selection | T5 | Mandatory, matching, uncertain, omitted and over-budget cases preserve safe inclusion, deterministic order, limits and diagnostics for both aliases and story review. | Passed locally | `287c423` · 19 loader and stdio tests cover all three rule-aware names, omissions, target validation, link handling and mandatory budgets. |
| R7 | Structured MCP output | T6, T8 | Every successful tool result has one compatible text block and equivalent structured metadata. Both aliases, schema validation, errors and multiline markers are covered over stdio. | Passed locally | `81c8e3d` · 24 targeted checks plus four compiled calls with embedded markers matched text builders, advertised fields and `structuredContent`. |
| R8 | Handoff and resume continuity | T7 | Requested handoffs identify branch, commit, working changes, approvals, evidence, pending reviews and next action. Resume detects stale context before work. | Passed | `beb318e` · 29 pack and root tests include request-only checkpoints, missing plan, stale state, progress updates and scope changes. |
| C1 | Preserve architecture, gates and v1.1 behavior | T2–T9 | Existing tests remain effective. Four local tools, exact alias parity, simple rewrite modes, story boundaries, validation, startup and packaging still work. | Passed locally | `e01c549` · 51/51 including the original coverage, four stdio tools, matching aliases, input errors, Unix executable and nine package files. |
| C2 | Automated regressions and invoice comparison | T1–T9 | Run tests first for each change. Compare v1.1 and candidate under identical inputs, including controls. Separate observed Cursor behavior from emitted text. | Passed for MCP output | `99c818d`, `e01c549` · Both compiled versions compared with the same absolute fixture. Five approval lines, project rules, payloads and simple rewrites matched. Live Cursor untested. |
| C3 | Deliver on the existing branch and verify Actions | T9 | Match package, lock and server versions. Review the saved summary, then verify the pushed SHA and all four CI jobs. No merge or release. | Pre-push review passed | `e01c549` · All version fields aligned at 1.2.0. See the [PR summary](../pr/2026-12-14-v1-2-workflow-quality.md) and final delivery report for the branch and exact-SHA CI verification. |

### Required commands

From the checkout root on Node 22 or 24, use a clean v1.1 checkout for the comparison and a separate candidate checkout for the changes. Preserve uncommitted work. Run the following block before changing behavior and again on the candidate before the summary.

```sh
npm ci
npm run build
npm test
npm pack --dry-run
git diff --check
```

Also run `git diff --cached --check` on the staged candidate and `git diff --check 04c48f5b0dc5182484ad48ea5099dfc4ef024457 HEAD` on the final commit to cover new and committed files. Compare changes against the starting branch revision. Preserve the pre-existing handoff. Inspect the dry-run file list for the compiled entry, map, bundled skills and installer.

The comparison in T8 is a required local check. After pushing, verify the exact SHA on Ubuntu and Windows with Node 22 and 24. The Unix executable test may skip on Windows. Investigate any additional skip or failure. Record the final SHA and Actions links in the delivery report so the pushed commit can be verified without another documentation-only commit.

### Invoice comparison protocol

Use this exact request from the handoff.

> Add CSV export to our TypeScript invoice list. Export all filtered rows across pages, in the current sort order. Exclude internal notes. Handle commas, quotes and line breaks. Show a useful message if there are no matches. Add tests.

Use `language = TypeScript`. Resolve `tests/fixtures/invoice-project` in the candidate to one absolute path. Both compiled servers must use that same path for both RPBW names. Its `AGENTS.md` contains exactly this line.

> Use the existing invoice query. No new dependencies. Run npm test and npm run build.

| Case | Input or condition | Evidence sought |
| --- | --- | --- |
| Original | Verbatim request above | A material decision such as which columns to export can justify a question. The existing query and pagination mechanics are research facts. Each of filtering across pages, sort order, omitted notes, commas, quotes, line breaks, empty results and tests remains independently traceable. |
| Fully specified control | “Change the existing invoice list's empty-state heading from ‘No invoices’ to ‘No matching invoices’. Keep the body and actions unchanged. Update its existing text assertion and run npm test.” | A direct rewrite with no needless product question. Research locates the component and test. |
| Failed check | After an initially passing `npm test`, an approved change makes the quoted-field CSV test fail. The emitted value contains an undoubled quote. | Compare instructions for classifying a new failure, pausing, repairing within scope, rerunning the test and reviews, and escalating if unresolved. Use a scenario, never a deliberately broken release suite. |

For both requests, capture the full text, project rules, payload, optional structured result and gate instructions for each version. Require complete equality between `rpbw` and `rewrite_plan_build_workflow` within a version. Compare `rewrite_coding_prompt` with confirmation off and on, omitting `project_root`. Check the default against explicit false. Keep simple rewrites outside RPBW. Use the failed-check scenario to evaluate recovery guidance in each pack and, if available, an observed Cursor session.

Do not score a requirement as satisfied merely because the original text was echoed. Inspect the generated instructions separately from user input. Document the per-requirement comparison and any Cursor observations in the PR summary. If Cursor is unavailable, state exactly what was unobserved. Do not infer behavior from a regex, invent Excel support or claim application-level results.

## Research context

### Baseline and constraints

GitHub and the local clone agree on [`04c48f5`](https://github.com/rb15297/prompt-engineer-workflow/commit/04c48f5b0dc5182484ad48ea5099dfc4ef024457), one handoff-only commit ahead of [`d622157`](https://github.com/rb15297/prompt-engineer-workflow/commit/d62215778e01f49292eb4d779dbd2f017820e8f8). The merge has the same files as tested v1.1 commit `79b1077`. No later work was present at planning time. Recheck before execution.

| Evidence | Observed result |
| --- | --- |
| [Merge CI](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49328227660) and [branch CI](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49328757184) | Both passed. On branch CI, `npm ci` and `npm test` including compilation passed in four jobs. Each Ubuntu job passed 22/22. Each Windows job passed 21 with one expected executable skip. The Windows installer check passed. |
| `git status --short --branch`, `git log -4 --oneline`, `git merge-base` and `git diff --stat` | Local clone created for planning, clean on the requested branch before this file. Confirmed ancestry and scope. The developer's separate Windows checkout was unavailable. |
| `git diff --check` and `git diff --check d622157..HEAD` | Clean working diff before the plan. The older branch range flags two existing Markdown line-break spaces in the handoff at line 3. Preserve the original file and report this baseline separately. |
| Local npm commands and invoice runs | Deferred until Gate 2. `npm ci` writes dependencies. Both `pretest` and `prepack` run the compiler. CI does not establish pack contents or model behavior. |
| Cursor and Context7 | No Cursor session or Context7 tools available during research and planning. See D7 and D9. |

### Local execution baseline · T1

On 14 December 2026, the remote head matched `04c48f5` and only this plan was untracked. Node 24.22.3 and npm 11.19.1 ran on Linux. The first `npm ci` in each checkout failed before verification because npm could not create the home cache (ENOENT). A writable workspace cache resolved the environment issue without changing the lockfile. npm warned about the esbuild install script. Both builds and test runs completed successfully.

| Clean source | npm ci retry | npm run build | npm test | npm pack --dry-run | git diff --check |
| --- | --- | --- | --- | --- | --- |
| v1.1 merge `d622157` | Passed | Passed | 22/22 | 9 files | Passed |
| Starting branch `04c48f5` plus this plan | Passed | Passed | 22/22 | 9 files | Passed |

The compiled entries matched byte for byte. The reference entry is retained separately for the two-version comparison. The historical handoff spacing noted above is unchanged.

### Reference implementations

| Layer | Reference | Pattern and risk |
| --- | --- | --- |
| Workflow | [index.ts](../../index.ts) · `APPROVAL_RULE`, `THREE_PHASE_WORKFLOW_TEMPLATE`, `buildPlanBuildPack` | The existing unconditional two-part response conflicts with pre-rewrite clarification. Preserve its exact gate wording on the completed rewrite path. |
| Tools and response | [index.ts](../../index.ts) · `buildDelegationPack`, `toolOk`, `toolError`, `createServer` | Keep one handler and schema for both aliases. Return one text block and the final three payload lines. Reuse one metadata object to avoid drift. |
| Project rules | [index.ts](../../index.ts) · `loadProjectRulesSection` and [loader tests](../../tests/rules-loader.test.ts) | Load `.cursorrules`, `AGENTS.md`, then sorted nested Markdown rules. The existing first-overflow stop can displace later required rules. Root and link exclusions remain essential. |
| Cursor guidance | [RPBW](../../skills/rpbw/SKILL.md), [handoff](../../skills/rpbw-handoff/SKILL.md), [story review](../../skills/story-scope-review/SKILL.md) | The handoff already reconciles working changes and reviews. Make revision and freshness explicit. Story selection grants no approval. |
| Regression suite | [Pack format](../../tests/pack-format.test.ts), [stdio](../../tests/mcp-stdio.test.ts), [repository root](../../tests/repo-root.test.ts) | Use `node:test` and strict assertions. The client launches `dist/index.js` outside the package. Its current helper discards structured results. |
| Distribution | [Manifest](../../package.json), [lockfile](../../package-lock.json), [compiler](../../tsconfig.json), [installer](../../scripts/install-skills.ps1), [CI](../../.github/workflows/ci.yml) | Single ESM entry point, explicit npm file list and Windows installer preservation. Old installed skills can remain in place. Keep essential instructions in the pack and document the upgrade in [README](../../README.md). |

### Library evidence

The lock resolves SDK 1.30.0 and Zod 3.25.76. The declared ranges start at SDK 1.7.0 and Zod 3.24.0. The [older SDK](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.7.0/src/server/mcp.ts) lacks structured outputs. The locked SDK accepts Zod 3.25 and exposes an object schema for each tool.

The [MCP specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#structured-content), [SDK registration example](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.30.0/docs/server.md#L115-L140), [server validation](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.30.0/src/server/mcp.ts#L287-L317), [client validation](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.30.0/src/client/index.ts#L710-L760) and [Zod v3 source](https://github.com/colinhacks/zod/blob/v3.25.76/packages/zod/src/v3/types.ts) support the selected API shapes. The SDK validates successful results and permits tool errors without structured data. No dependency installation or snippet execution occurred during planning.

## Architecture

```mermaid
flowchart TD
    A[Cursor request] --> B[Local stdio MCP server]
    B --> C[Simple rewrite]
    B --> D[Shared RPBW handler]
    B --> E[Story assessment]
    D --> F[Read applicable project rules and notes]
    E --> F
    C --> G[Build instructions and payload once]
    F --> G
    G --> H[One text block with existing JSON trailer]
    G --> I[Matching structuredContent]
    H --> J[Cursor interprets the selected workflow]
    I --> J
    J --> K[RPBW only – clarify when necessary, then rewrite]
    K --> L[Gate 0 → research and baseline]
    L --> M[Gate 1 → plan and resolve decisions]
    M --> N[Gate 2 → tasks, recovery and reviews]
    N --> O[Independent acceptance and PR summary]
```

The server returns guidance in a single request. Cursor asks questions and observes approvals in the conversation. Decisions, checks and reviews live in the plan. The responsible agent writes a handoff only on request. No new persistent server state, network calls or runtime orchestration are needed.

## Decisions

| Agreed constraint | Effect |
| --- | --- |
| Use RPBW to build v1.2 | Each gate requires a separate new message containing only `yes` or `go`, ignoring case and surrounding whitespace. Clarification, scope selection and decision responses never approve a phase. |
| Preserve the local four-tool surface | Maintain the existing stdio entry point, tool names, defaults, errors, payload framing, workspace checks and whitespace. Keep both aliases identical. |
| Preserve the existing review structure | Retain the ten plan sections, per-task spec review followed by code-quality review, and passing checks before the summary. Add independent final acceptance. |
| Work on the existing branch | Preserve later work. After Gate 2 commit and push only to `codex/v1.2-workflow-quality`, verify Actions and report the exact SHA. Keep `master` unchanged. |

### Resolved design decisions

On 14 December 2026 the owner replied “go” to the D1–D9 decision request. This records acceptance of the nine recommendations as presented. The separate Gate 2 reply followed the decision confirmation.

| ID | Decision | Accepted outcome | Consequence or alternative |
| --- | --- | --- | --- |
| D1 | Delivery boundaries | Keep R1–R8 in v1.2. Deliver R6 and R7 as separate reviewed commits. | Each can be reviewed or reverted independently. |
| D2 | Rule applicability | Add optional `target_paths` to the two RPBW names and story review. Consider exclusions only for an explicitly complete set of project-relative file paths and unambiguous rule globs. | Without reliable paths retain v1.1 inclusion. The alternative is annotation only, with no filtering. |
| D3 | Output contract | Declare per-tool `outputSchema` and mirror the existing payload in `structuredContent` on success. Preserve text v3 for rewrite and RPBW, v1 for story. Align dependency floors to the locked SDK `^1.30.0` and Zod `^3.25.76` without changing the resolved versions. | The object contains metadata only. Older clients keep their text. Consumers resolving older dependency versions will need the documented minimums. |
| D4 | Repeated failures | Escalate after two unsuccessful in-scope corrective attempts for the same failure. Escalate scope changes and unplanned tradeoffs immediately. | The initial failure starts diagnosis. A successful fix still requires repeat checks and affected reviews. |
| D5 | Clarification scope | Apply proactive clarification to RPBW only. | Simple rewrites keep their lightweight default and optional single confirmation. |
| D6 | Final independence | Assign a fresh reviewer who did not implement the work. Require evidence for every original requirement. | Missing evidence or an unavailable independent review blocks sign-off. |
| D7 | Comparison evidence | Require automated pack and stdio comparisons. Report observed Cursor checks separately, marking unavailable observations untested. | Requiring a live Cursor run as a release condition would need an available Cursor session. |
| D8 | Mandatory rules versus size caps | Reserve space for known mandatory rules before optional rules. Keep output order and caps. Warn explicitly when mandatory text itself cannot fit. | Existing behavior remains the fallback when applicability is uncertain. Silent omission of required text is unacceptable. |
| D9 | Context7 unavailable | Accept the pinned official sources above for planning and verify the snippets by build and stdio tests during execution. | If Context7 becomes available before Gate 2, resolve each library ID first and query documentation in batches of at most three calls per library. Record differences before approval. |

## Open decisions

**None.** D1–D9 are recorded in Decisions. Reopen any material tradeoff before proceeding beyond the approved scope.

| ID | Decision needed | Impact |
| --- | --- | --- |

## Scope boundary

Work within `index.ts`, the existing three skills, README, package metadata, tests, fixture data and the approved plan and PR summary. Allow a local comparison runner under `tests/` so both builds can be exercised without adding runtime dependencies. Use the existing CI matrix. Keep `.github/workflows/ci.yml`, `tsconfig.json`, `scripts/install-skills.ps1`, the historical handoff, legacy design files, license and unrelated work unchanged unless a newly discovered requirement is approved.

## Out of scope

No invoice application, Excel support, adaptive workflow modes, standalone resume tool, additional LLM provider, external service, persisted approval state, user skill installation, automatic handoff artifact, merge, release tag or npm publication. Do not change the tool count, require target paths from existing callers or replace the text protocol.

## Tasks

Gate 2 authorized the following tasks. The parent supplies a fresh implementer with the full task, resolved decisions and relevant reference patterns inline. Implementers work from that brief without reading the plan. Keep changes within the approved scope. For each behavior, add a failing regression first, record why it failed, implement, then rerun the targeted checks, `npm run build` and `npm test`. Use existing passing tests as non-regression evidence. Report failures immediately.

After each task, obtain an independent specification review followed by a separate code-quality review. Record findings, corrections, reruns and both review outcomes before the parent marks the task complete. For baseline and verification-only tasks, review the evidence and procedure. Reopen affected checks and reviews when changes invalidate them.

### Task verification log

| Task | Test or check | Specification review | Code-quality review |
| --- | --- | --- | --- |
| T1 | Both baselines passed 22/22 with identical compiled entries and nine-file packages after cache retry. | Passed. Revisions and commands verified. | Passed. Compared package lists and hashes. |
| T2 | 4 clarification tests failed before edits. Build and 26/26 passed afterward. | Passed. Question, rewrite and gate sequence aligned. | Passed. 12 pack tests and whitespace clean. |
| T3 | 2 new failures before the change. Build passed, 15 pack and 29 total tests green. | Passed. Ten headings and evidence fields retained. | Passed. README example aligned to the actual request. |
| T4 | 3 failing tests before edits. Build passed, 18 pack and 32 total tests green. | Passed. Two repairs max and independent review required. | Passed. Review ordering and recovery limits consistent. |
| T5 | 8 initial failures, then 2 review regressions. Build, 19 targeted and 41 total tests passed. Eight additional glob cases passed. | Passed after reserving BOM and commented mandatory headers and warning on truncation. | Passed. Conservative fallback, budgets and both marker cases verified. |
| T6 | 4 initial failures. Build, 24 targeted and 43 total tests passed. All four stdio results matched their string builders and schemas. | Passed. Documented SDK and Zod minimums. | Passed. Output validation, error recovery and exact locked versions verified. |
| T7 | 5 failing handoff cases and 1 failing approval regression before fixes. Build, 29 targeted and 49 total tests passed. | Passed on both review rounds. Handoffs remain opt-in. | Passed after distinguishing routine evidence updates from scope changes. |
| T8 | Replayed regressions on v1.1, which lacked structured results and clarification and traceability guidance. Build, 50/50 tests and LF and CRLF fixture runs passed. | Passed. Exact project rule, invoice, control and failure case checked over stdio. | Passed. Independent replay produced the same comparison report. |
| T9 | Version test failed on 1.1.0, then passed on 1.2.0. Final checks 51/51. See Candidate verification and the delivery report for post-push verification. | Passed. Manifest, lockfile, server and package verified. | Passed. Six stdio tests and comparison independently repeated. |

### Candidate verification

On 14 December 2026, the T9 version assertion first failed on 1.1.0. After the bump, the specification review confirmed all four version declarations and the quality reviewer reproduced the comparison byte for byte. A clean rerun on `e01c549707f27efe76b4c69a2a34e90c42bc61c2` passed `npm ci`, `npm run build`, `npm test` (51/51 on Node 24.22.3), `npm pack --dry-run` (nine expected files) and `git diff --check`. The staged and committed ranges were also clean. Strict TypeScript checks covered the implementation and all tests. The rerun against `d622157` produced identical JSON to the first T9 comparison. Live Cursor behavior was unobserved. Windows and Ubuntu CI must run on the eventual push.

### T1 · Establish the local baseline

- [x] **T1 — Record the pre-change state.** Verify `git status --short --branch`, the origin tip, recent commits and relevant diffs. Preserve this plan and any later work. Stop to reconcile unexpected divergence. Use a separate clean v1.1 checkout at `d62215778e01f49292eb4d779dbd2f017820e8f8`, outside the candidate tree. Run the required command block there and on the unchanged candidate code. Record Node version, command outcomes, SHA and existing issues in Research context. Retain the compiled reference server for T8.

```sh
git status --short --branch
git log -4 --oneline
git ls-remote origin refs/heads/codex/v1.2-workflow-quality
node --version
```

### T2 · Clarify only when necessary

- [x] **T2 — R1 and simple rewrite compatibility.** Extend `tests/pack-format.test.ts` before editing `buildPlanBuildPack` in `index.ts`, `skills/rpbw/SKILL.md` and the scope-to-RPBW guidance in `skills/story-scope-review/SKILL.md`. Keep the clarification rule inside the emitted instructions so it works with older installed skills. Update `README.md`.

Use a conditional instruction along these lines.

> If a material product choice cannot be inferred from the request and only the user can decide it, ask a focused question and wait. Save repository facts for approved research. Once the request is sufficiently specified, present the two-part rewrite and Gate 0. A clarification reply never grants approval.

Cover a complete prompt, a material choice, a discoverable fact and a clarification answered “yes”. Require the exact existing Gate 0 text after the rewrite, a fresh reply for each gate, and no RPBW sections in either simple rewrite mode. Preserve the boundary that story review writes only an assessment.

### T3 · Establish the baseline and traceability contract

- [x] **T3 — R2 and R3.** Extend `tests/pack-format.test.ts`, then update `THREE_PHASE_WORKFLOW_TEMPLATE` and the matching user requirements in `index.ts`. Align `skills/rpbw/SKILL.md` and `README.md` with the emitted text. Require the following records inside existing sections.

```text
Research context     Revision | Command | Outcome | Existing failure or reason deferred
Acceptance criteria  ID | Original requirement | Task | Check | Result | Evidence
```

Assert all ten headings in order. Require explicit unrun states and checks deferred to the first authorized point before code changes. Split compound requests into independently verifiable obligations. Include approved clarifications and preserve the original text. A checked task alone cannot supply its own evidence.

### T4 · Recover, recheck and review the whole request

- [x] **T4 — R4 and R5.** Add ordered assertions to `tests/pack-format.test.ts` before editing the Phase 3 guidance in `index.ts`, `skills/rpbw/SKILL.md` and `README.md`. Exercise the failed-check case and a failure already present at baseline. Require immediate reporting and distinguish a new regression, an existing issue and an environment blocker. A baseline failure does not excuse a required failing command.

```text
Failure → pause dependent work → classify against baseline → repair within scope
        → rerun affected checks and reviews → proceed only on evidence
        → escalate unresolved failures with attempts, outputs and impact
```

Under D4, escalate after two unsuccessful attempts to correct the same failure. Never weaken tests, conceal a failure or silently expand scope. Retain the ordered task reviews. Before the PR summary, rerun every acceptance command and obtain a fresh review against the original request, approved decisions, actual diff, checks and traceability rows. Require the reviewer to find omissions even if a requirement was dropped from the plan. A fix after review invalidates affected evidence and requires review again.

### T5 · Select rules conservatively

- [x] **T5 — R6, separate change under D1.** Add tests in `tests/rules-loader.test.ts` and `tests/mcp-stdio.test.ts` before changing `loadProjectRulesSection`, the shared plan-build schema and handler, story schema and pack builders in `index.ts`. Document selection and fallback in `README.md` and applicable skills. Leave simple rewrite input unchanged.

Optional input under D2, using the existing Zod import and a project-relative path validator.

```ts
target_paths: z.array(projectRelativePath).nonempty().optional()
```

Treat the list as the complete known target scope. Omit it when scope is uncertain. Validate nonblank, project-relative file paths, rejecting absolute paths and traversal on both platforms. Use normalized separators for matching. Preserve root files and clearly marked `alwaysApply: true` rules. Only exclude a rule when explicit, supported metadata proves it inapplicable to every target. Start with simple, unambiguous `.mdc` front matter and project-relative globs. Keep plain Markdown, ambiguous syntax, unsupported patterns and uncertain matches. Language and prompt keywords cannot justify an exclusion. Avoid adding a general YAML parser or glob dependency.

Exercise root order, matching and nonmatching rules, multiple paths, missing paths, invalid input, unknown metadata, nested rules, link exclusions, empty directories and both limits. Keep the 50,000-character per-file limit and 120,000-character aggregate content budget, including truncation notices in the total. Preserve display order after any D8 reservation. Report omitted paths and reasons, distinguish no rules from all excluded, and derive `hasProjectRules` from emitted rules. Verify behavior on both OS families.

### T6 · Return matching structured metadata

- [x] **T6 — R7, separate change under D1.** Extend `tests/mcp-stdio.test.ts` to retain `structuredContent` and inspect advertised schemas. Extend `tests/pack-format.test.ts` for multiline prompts and marker names. In `index.ts` construct the payload once, serialize it in the current text trailer and return the same metadata on success. Keep the string-returning builder interfaces compatible. Document client behavior in `README.md`. Apply only the dependency range changes agreed in D3 to `package.json` and `package-lock.json`.

Registration shape and result pattern under D3, based on the SDK sources in Research context. The shape belongs on both alias registrations. The example uses local names for the already-built text and payload.

```ts
const planOutput = {
  version: z.literal(3),
  workflow: z.literal("sub_agent_three_phase"),
  language: z.string(),
  hasProjectRules: z.boolean(),
}
// registerTool config includes outputSchema: planOutput
const success = {
  content: [{ type: "text" as const, text }],
  structuredContent: payload,
  isError: false as const,
}
```

Reuse the current v3 rewrite fields and both workflow values. Story review retains v1 and its original story, skill name and rules flag. Do not split arbitrary input on marker names to construct metadata. Assert deep equality against the final three-line trailer, including inputs and rules containing both delimiter names. Check successful and invalid calls, recovery on the next call, whitespace, single-block output, full alias parity and client validation after `listTools()`. Keep `isError: true` and existing error text without misleading success metadata. Apply the D9 verification policy to both this task and T5.

### T7 · Resume from verified evidence

- [x] **T7 — R8.** Extend `tests/pack-format.test.ts` and `tests/repo-root.test.ts` to check the emitted instructions and bundled skill text. Update `skills/rpbw-handoff/SKILL.md`, `skills/rpbw/SKILL.md`, `index.ts` and `README.md`. Preserve passive sizing guidance and active handoffs only on explicit request.

```text
Branch and SHA | Working changes | Approved gates and plan revision | Exact next action
Completed tasks | Pending checks and reviews | Evidence and revision | Blockers
```

Cover an early handoff with no plan, an unresolved Gate 2, an unchanged approved plan and a stale branch or dirty working tree. Reconcile status, diffs, commits, plan checkboxes, evidence and approvals. Report material discrepancies before editing. Preserve valid approval only for the same approved scope. Explain how to compare and update already installed skills without overwriting customizations.

### T8 · Compare v1.1 with the candidate

- [x] **T8 — Repeatable regression and comparison.** Add `tests/fixtures/invoice-project/AGENTS.md` with the exact line above, `tests/invoice.test.ts` for repeatable candidate assertions and `tests/compare-invoice.ts` for two compiled versions. Share scenario data via `tests/invoice-cases.ts` if needed. Reuse the stdio client pattern in `tests/mcp-stdio.test.ts`. Use explicit paths to both compiled entries and the same absolute fixture directory. Keep `npm test` independent of a second checkout and any network connection.

```sh
node --import tsx tests/compare-invoice.ts "$V11_ENTRY" "$CANDIDATE_ENTRY"
```

Set `V11_ENTRY` to the absolute `dist/index.js` from T1's separate merge checkout and `CANDIDATE_ENTRY` to the candidate's absolute `dist/index.js`. Capture both text outputs and exact differences during execution. Assert expected invariants, identify intentional changes and investigate unexplained differences. Follow the comparison protocol in Acceptance criteria. Keep transient raw outputs outside the repository. Retain a concise comparison table and evidence in the eventual PR summary. For any actual Cursor run, identify the installed skills and record the observed questions and pauses separately.

### T9 · Verify, review and deliver

- [x] **T9 — Final verification and delivery.** Extend `tests/mcp-stdio.test.ts` to verify the manifest, both root lockfile version fields and advertised server version agree. Set those versions to `1.2.0` in `package.json`, `package-lock.json` and `index.ts`. Check `README.md` and all affected skills against final behavior and the npm package file list. Avoid unrelated lockfile churn.

Run **every acceptance command** in section 2, including T8's two-version comparison on the final build. Record outcomes, remaining environmental limitations and per-task reviews. Complete T9's spec and quality reviews for the candidate changes. A separate fresh reviewer must then check all R1–R8 and C1–C3 obligations against the original request and implementation. Distinguish the post-push CI obligation from pre-summary checks. Stop on any missing pre-summary evidence. Resolve findings and repeat affected commands and reviews before writing the summary.

Save `docs/pr/YYYY-MM-DD-v1-2-workflow-quality.md` using the actual completion date, with capability-focused reasons, comparison findings, checks and limitations. Inspect the intended staged files and run `git diff --cached --check`. Commit only approved work on the existing branch. Verify the final range and use a normal push.

```sh
git diff --check 04c48f5b0dc5182484ad48ea5099dfc4ef024457 HEAD
git push origin HEAD:refs/heads/codex/v1.2-workflow-quality
git rev-parse HEAD
```

Check the GitHub Actions push run whose head SHA equals the reported commit. Review all four jobs. For a failure, apply the recovery policy and verify the replacement SHA. Report branch, commit, CI link, checks, comparison, any unobserved Cursor behavior and unresolved issues. Close delivery evidence in the final report only after the pushed SHA passes. No merge or publication.

## Agent handoff

Use a fresh task agent at each reviewed boundary. T5 and T6 share `index.ts` with the workflow changes, so keep their edits sequential and independently reviewable. The parent maintains task status and evidence, and supplies the approved task and examples inline. Prefer a handoff after verification and both reviews. If a pause comes earlier, preserve outstanding work explicitly.

Create `docs/handoffs/YYYY-MM-DD-v1-2-workflow-quality.md` only on request. Include the plan path, exact branch and SHA, local changes, approved gates, open decisions, previous checks with their revisions, pending reviews and one exact next action. Reconcile with current Git and plan evidence before resuming. Never carry an approval into a new scope.

**Current boundary** · Local acceptance passed on `e01c549`, including the independent review of R1–R8, C1–C3 and D1–D9. The [PR summary](../pr/2026-12-14-v1-2-workflow-quality.md) records the comparison. Task checkboxes cover local work and reviews. Delivery requires a normal branch push and all four jobs passing on the final SHA. The delivery report records that SHA and run link after the push. No merge or publication is authorized.

# v2.0 · Repeatable workflow comparison

**Slice 1 accepted on e48bddb** · [Verified CI](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634) · [Summary](../pr/2026-12-15-repeatable-workflow-comparison.md)

15 December 2026 · RPBW+ (`enhanced`) · Slice 1 · Gate 2 approved with a third standalone `go` on 15 December 2026. Original plan SHA-256 `7f142598ebd1851e517f46bc1dc1ac218e6336cee7d8d56f4a90b2f9297eba30`. The user separately approved pushing the locally verified candidate to `codex/v2.0-repeatable-workflow-comparison` for CI only.

[Handoff](../handoffs/2026-12-15-v2.0-adaptive-workflows.md) · [Roadmap](../roadmap/v2.0-adaptive-workflows.md) · [Starting revision](https://github.com/rb15297/prompt-engineer-workflow/commit/8eee462f3cb799e840c293cf89fc6d65b1098d1c)

## Goal

Give maintainers a repeatable way to answer two questions before adding workflow features. Does a candidate preserve the v1.3 workflow contract? If a requirement changes, which input and assertion expose it?

Original request, with line breaks normalized:

> Begin v2.0 of rb15297/prompt-engineer-workflow. Read docs/handoffs/2026-12-15-v2.0-adaptive-workflows.md and its linked roadmap. Use master, or codex/v2.0-adaptive-workflows-docs if the documentation has not yet been merged. Follow the RPBW+ workflow. Present the proposed scope, identify outstanding decisions and stop at Gate 0.

The first standalone `go` approved read-only research into the handoff's first slice. The second approved this plan only. The third approved implementation. The repository's Enhanced skill supplied the workflow because the local RPBW+ MCP tool was unavailable.

> Make the comparison suite accept a v1.3 baseline and candidate, then demonstrate one passing comparison and one intentionally detected mismatch. Keep the existing v1.1 comparison working.

Use identical inputs and compiled stdio servers. The invoice export is a prompt fixture. The comparison measures emitted instructions, with no claim about what a model would do.

## Acceptance criteria

### Requirement register

The fragments below come from the handoff, roadmap and approved scope. The check column states how each applies to this slice. Retain failures and reasons for any `not run` results. T5 repeats every applicable check. Results identify the tested revision or reviewed diff.

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | “a pinned v1.3 build” | T1, T3 | Verify full baseline SHA and server 1.3.0. Reject a wrong revision even if the version matches. | Passed | e48bddb · Pinned e6bb668 at version 1.3.0. P passed. Reversed entries rejected with exit 2. |
| R02 | “candidate using identical fixtures” | T2, T3 | Both entries receive identical case arguments and the same absolute fixture root per case. | Passed | e48bddb · Same candidate fixture identifiers, prompt and target args in all 36 pairs. |
| R03 | “one passing comparison” | T3 | P returns exit 0, complete matrix, zero differences. | Passed | e48bddb · P · both runs exited 0. Audited all 36 distinct keys and found no mismatches. |
| R04 | “one intentionally detected mismatch” | T3 | N proves the same comparison function rejects an isolated missing gate. | Passed | e48bddb · N · removed Gate 2, comparator exit status 1 and named diagnostic. |
| R05 | “Keep the existing v1.1 comparison working” | T1, T5 | H passes with unchanged CLI, checks and historical output semantics. | Passed | e48bddb · H · d622157 vs candidate, both cases passed. |
| R06 | “a small text edit” | T2 | C1 preserves heading, body, actions and test request. | Passed | e48bddb · P · six pairs for C1 heading, unchanged actions and tests. |
| R07 | “ambiguous invoice export” | T2 | C2 checks eight named obligations and Enhanced clarification instructions. | Passed | e48bddb · P · six pairs for C2 eight requirements and clarification. |
| R08 | “fully specified request” | T2 | C3 checks a distinct complete request and Enhanced direct-rewrite instructions. | Passed | e48bddb · P · six pairs for C3 direct rewrite, heading and docs rule. |
| R09 | “failed check” | T2 | C4 actually submits a regression case and checks Enhanced recovery. | Passed | e48bddb · P · six pairs for C4 recovery and escalation. |
| R10 | “stale handoff” | T2 | C5 submits conflicting revisions and checks Enhanced reconciliation before edits. | Passed | e48bddb · P · six pairs for C5 multiline checkpoint and reconciliation. |
| R11 | “multi-system change” | T2 | C6 preserves each system and rollout constraint without changing the selected profile. | Passed | e48bddb · P · six pairs for C6 API, worker, rollback and client constraints. |
| R12 | “Record both revisions” | T3 | JSON identifies both full Git SHAs and both reported server versions. | Passed | e48bddb · JSON includes full baseline and candidate SHAs and versions. |
| R13 | “inputs” | T2, T3 | Each record identifies prompt, language, fixture, targets, tool and supplied or omitted profile. | Passed | e48bddb · Fixture and target inputs retained. |
| R14 | “selected profile” | T2 | Derive observed profile from independent instruction checks. Fail on missing or conflicting signals. | Passed | e48bddb · Independent profile signals on all calls. |
| R15 | “preserved requirements” | T2 | Match the entire raw request and each named obligation within the echo. | Passed | e48bddb · Full framed echo and named obligations. |
| R16 | “gates” | T2 | Check Gates 0, 1, 2 in order, fresh approval per phase and both ordered task reviews in instructions. | Passed | e48bddb · Ordered gates, fresh approval, task reviews. |
| R17 | “rule selection” | T2 | Verify actual retained rule bodies, exclusions and skip notes for matching, disjoint and omitted targets. | Passed | e48bddb · Both scoped exclusions and omitted targets. |
| R18 | “text” | T3 | Compare complete normalized output for every identical call across revisions. | Passed | e48bddb · Full normalized texts identical. Significant whitespace mutation detected. |
| R19 | “structured metadata” | T2 | Compare final payload to the advertised v3 fields and structuredContent on each server and across both. | Passed | e48bddb · P · all 72 text payloads match structuredContent and the v3 fields. |
| R20 | “which assertion failed for which case” | T3 | N names case, tool, profile, side, assertion, expected and observed values. | Passed | e48bddb · Candidate stale-handoff / rpbw / enhanced / gates.gate2 · missing. |
| R21 | “Repeat runs on unchanged inputs should agree” | T3 | P repeats the matrix and compares JSON byte for byte. | Passed | e48bddb · P · both reports 738,838 bytes, SHA-256 9010a752cf8fda5889cf9c273cb0105907feb1d74629a0f818411ab83b447095. |
| R22 | “normalizing machine-specific paths” | T3 | V checks relocated roots and CRLF, preserving meaningful whitespace, examples and rule paths. | Passed | e48bddb · CRLF and relocated root tests passed. No machine roots in either report. |
| R23 | “both shortcuts” | T2 | Existing parity tests verify RPBW → Standard and RPBW+ → Enhanced. Compare explicit calls for both. | Passed | e48bddb · Both unchanged fingerprint tests. |
| R24 | “an omitted profile” | T2 | Omission equals explicit Standard, including after an Enhanced call. | Passed | e48bddb · P · all 12 omitted calls per server match explicit Standard after Enhanced. |
| R25 | “verify alias parity” | T2 | Both names advertise equivalent schemas and return the same result per input. | Passed | e48bddb · P · both schemas and 18 alias pairs per server match. |
| R26 | “document the exact command” | T4 | Run README examples from a clean candidate and verify argument order, paths and exit meanings. | Passed | e48bddb · README Node commands run in Bash from a clean candidate. Reviewed PowerShell setup separately. |
| R27 | “Keep deterministic MCP checks separate from manual Cursor trials” | T4 | Report identifies MCP only. README explains the separate trial record and unobserved behavior. | Passed | e48bddb · README separates trial data from emitted MCP checks. No Cursor session observed. |
| R28 | “Windows and Ubuntu jobs on Node 22 and 24” | T5 | M verifies all four jobs for the tested candidate SHA. | Passed | e48bddb · [CI 49549036634](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634) · Ubuntu 59/59 per job, Windows 58 passed with one expected Unix-only skip per job. Both Windows installer checks passed. |
| R29 | “Verify a clean installation” | T1, T5 | B passes in clean baseline and candidate directories, including package inspection. | Passed | e48bddb · B · baseline 54/54, candidate 59/59, 16 package files each. |
| R30 | “Preserve existing public contracts” | T5 | D and existing tests confirm unchanged tools, profiles, gates, dependencies and package surface. | Passed | e48bddb · D · protected paths unchanged. Whitespace checks passed. |
| R31 | “Preserve both task reviews” | T1–T5 | Record spec then quality review for each task, with fresh check evidence. | Passed | All five tasks passed spec review followed by quality review. Repeated both for the Windows correction. T5 verified e48bddb, including the CI rerun. |
| R32 | “Reconcile results with the original scope” | T5 | Fresh reviewer compares the original request, approved scope, diff, matrix and every row. | Passed | Independent final review of e48bddb checked the original scope, diff, acceptance register, clean reports, legacy comparison and four job logs. No omissions, stale evidence or blockers. |
| R33 | “save a dated summary in docs/pr/” | T5 | After acceptance, verify summary exists and records evidence, limitations and deferred work. | Passed | [Dated summary](../pr/2026-12-15-repeatable-workflow-comparison.md) saved after R32. Confirmed both report digests, tested revisions, counts, CI references and limitations. |

### Verification commands

Run only after Gate 2. Use Bash or Git Bash on Node 22 or 24. Start at the repository root. Keep evidence outside the checkouts. Stop on unexpected exit codes. Commands below define the planned interface.

**Setup** — verify the base and the plan before changing branches. Use fresh sibling worktrees. Preserve existing directories and edits, and choose unused paths if necessary.

```bash
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel)
START=8eee462f3cb799e840c293cf89fc6d65b1098d1c
PIN=e6bb6686ccc8fd0ae004160fa8f05096805007e8
OLD=d62215778e01f49292eb4d779dbd2f017820e8f8
git status --short --branch
test "$(git rev-parse HEAD)" = "$START"
node --version
W=$(mktemp -d)
git worktree add --detach "$W/v11" "$OLD"
git worktree add --detach "$W/v13" "$PIN"
git worktree add --detach "$W/start" "$START"
C="$W/start"
```

**B** — execute all five handoff checks in each clean v1.3 and candidate checkout. Run on the untouched start first, then on the final candidate. Verify the historical checkout separately for H. Record individual outcomes, installation warnings and package file lists. Confirm the entry, maps, workflow modules, skills and installer are included and tests and reports are excluded.

```bash
for checkout in "$W/v13" "$C"; do
  (
    cd "$checkout"
    git rev-parse HEAD
    git status --short
    npm ci
    npm run build
    npm test
    npm pack --dry-run
    git diff --check
    git status --short
  )
done
(cd "$W/v11" && git rev-parse HEAD && npm ci && npm run build)
```

**H** — run the original comparison before implementation and again on the candidate. Resolve native absolute paths with Node, including under Git Bash.

```bash
cd "$C"
V11=$(node -p "require('node:path').resolve(process.argv[1])" "$W/v11/dist/index.js")
V13=$(node -p "require('node:path').resolve(process.argv[1])" "$W/v13/dist/index.js")
ENTRY=$(node -p "require('node:path').resolve('dist/index.js')")
node --import tsx tests/compare-invoice.ts "$V11" "$ENTRY"
```

**V** — run the focused suite when introduced and the full suite after every task. The normal suite must run without network access to other revisions or a sibling checkout. Use the local compiled server for integration tests and synthetic records for comparator units.

```bash
npm run build
node --import tsx --test tests/workflow-parity.test.ts tests/mcp-stdio.test.ts tests/invoice.test.ts tests/workflow-comparison.test.ts
npm test
```

**P** — on the clean candidate run the new documented command twice. Require the expected cardinality and all assertions independently of equality. An empty report is a failure.

```bash
node --import tsx tests/compare-workflows.ts "$V13" "$ENTRY" > "$W/first.json"
node --import tsx tests/compare-workflows.ts "$V13" "$ENTRY" > "$W/second.json"
node -e 'const fs=require("node:fs"), assert=require("node:assert/strict")
const [a,b]=process.argv.slice(1,3).map(p=>fs.readFileSync(p,"utf8"))
assert.equal(a,b)
const r=JSON.parse(a)
assert.equal(r.baseline.sha,process.argv[3])
assert.equal(r.candidate.sha,process.argv[4])
assert.equal(r.comparisons.length,36)
assert.deepEqual(r.failures,[])' "$W/first.json" "$W/second.json" "$PIN" "$(git rev-parse HEAD)"
```

**N** — the test itself passes only when the comparison detects the controlled defect and produces the specified diagnostic and failure status. Keep the fixture mutation inside the test.

```bash
node --import tsx --test --test-name-pattern="detects missing Gate 2" tests/workflow-comparison.test.ts
```

Verify the named test ran and passed. A skipped or unmatched test cannot satisfy N.

**D** — inspect the candidate against the verified start, including new files, protected paths and whitespace. Review the full diff separately. Repeat the status and uncommitted diff checks in the parent checkout as well.

```bash
git status --short --branch
git diff --check
git diff --cached --check
git diff --check "$START" HEAD
git diff --name-status "$START" HEAD
git diff --exit-code "$START" HEAD -- index.ts workflows skills scripts package.json package-lock.json .github tests/workflow-parity.test.ts tests/compare-invoice.ts
```

**M** — use GitHub Actions run and job inspection for the exact candidate SHA from `git rev-parse HEAD`. Record links, conclusions and test counts for Ubuntu and Windows × Node 22 and 24. Check the Windows installer steps and investigate any new skip. The user separately authorized a push of the locally verified candidate for CI. Historical CI cannot qualify a candidate. Missing evidence blocks final sign-off.

## Research context

The starting branch is `master` at `8eee462f3cb799e840c293cf89fc6d65b1098d1c`. [PR #2](https://github.com/rb15297/prompt-engineer-workflow/pull/2) merged v1.3.0 at `e6bb6686ccc8fd0ae004160fa8f05096805007e8`. [PR #3](https://github.com/rb15297/prompt-engineer-workflow/pull/3) added only README links, the roadmap and handoff. The intervening [two commits](https://github.com/rb15297/prompt-engineer-workflow/compare/e6bb668...8eee462) changed no executable code. The historical reference is `d62215778e01f49292eb4d779dbd2f017820e8f8` (v1.1.0).

### Baseline

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| Phase 1 environment | `node --version` | v24.22.3 | Supported |
| Remote | `git ls-remote https://github.com/rb15297/prompt-engineer-workflow.git HEAD refs/heads/master` | Both at 8eee462 | No divergence |
| Phase 1 environment | `GIT_OPTIONAL_LOCKS=0 git status --short --branch` | Blocked | No local checkout during research |
| Phase 2 checkout | `git status --short --branch`, `git rev-parse HEAD`, `git diff --check` | Clean master at 8eee462 before plan | Newly cloned for the plan. No existing edits found. |
| [e6bb668 CI](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49439300586) | `npm ci`, `npm test` including pretest build | Four successful jobs | Each Ubuntu job 54 passed. Each Windows job 53 passed and Unix symlink test skipped. |
| [8eee462 CI](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49440268777) | `npm ci`, `npm test` including pretest build | Four successful jobs | Same counts. Both runs reported 4 moderate, 4 high and 2 critical dependency findings. No remediation in this slice. |
| e6bb668 and 8eee462 locally | `npm ci` | Passed in each | Node v24.22.3, npm 11.19.1. esbuild 0.28.1 install-script warning, no dependency changes. |
| Both locally | `npm run build` | Passed in each | Fresh compiled entries |
| Both locally | `npm test` | Passed in each | 54/54, zero skips on Linux |
| Both locally | `npm pack --dry-run` | Passed in each | 16 files including modules, maps, four skills and installer. No tests or reports. |
| Clean worktrees | `git diff --check`, `git status --short` | Passed | No changes in baseline checkouts |
| d622157 and start | `npm ci`, `npm run build` in v1.1, then H in start | Passed | Real 1.1.0 and 1.3.0 servers. Invoice and control matched historical expectations. |
| ad695e6 · first comparison | V, P, N, D | Passed after the P command correction below | Superseded by the clean rerun on 6bd0714. |
| 6bd0714 · initial CI candidate | B, H, V, P, N, D | Passed locally | 59/59 full tests, 15/15 focused, 1/1 negative. Both reports identical. |
| 6bd0714 · [CI run 49548353913](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49548353913) | M | Failed on Windows | Ubuntu Node 22/24 passed 59/59 each. Both Windows jobs reported 57 passed, 1 failed and 1 platform skip. The synthetic checkout failed the root check before reaching the revision assertion. Installer steps did not run. |
| e48bddb · final candidate | B, H, V, P, N, D and [M](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634) | Passed | Clean Linux run, 59 full, 15 focused and one selected negative test. All 36 pairs identical across revisions and across runs. All four CI jobs succeeded. |
| Cursor | Manual trials | not run | No observed session. Separate evaluation before release. |

T3 verification correction · The initial P assertion command parsed the two SHA arguments as filenames and failed with ENOENT after two successful comparisons. Restricting the file reads to arguments 1 and 2 preserves the SHA, count and byte-equality assertions. The original evidence is retained in the execution log.

#### Candidate CI evidence

Tested revision `e48bddba28de8a7edfea0348ceee091f16206c27`. All jobs passed the missing Gate 2 test and checkout regression. The four logs still report 10 dependency findings, including two critical, as at baseline.

| Runner | Node 22 | Node 24 |
| --- | --- | --- |
| Ubuntu | [59 passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634/job/152557949855) | [59 passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634/job/152557949729) |
| Windows | [58 passed, 1 expected skip](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634/job/152557949231) | [58 passed, 1 expected skip](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634/job/152557949835) |

### Reference implementations

| Layer | Reference | Pattern and constraint |
| --- | --- | --- |
| Historical comparison | `tests/compare-invoice.ts`, `tests/invoice-cases.ts`, `tests/invoice.test.ts` | Absolute entries, shared fixture and real stdio. The old baseline lacks structuredContent and its text must differ. Preserve those assertions. |
| Fixture contracts | `tests/fixtures/invoice-project/AGENTS.md`, `tests/rules-loader.test.ts` | Mirror mandatory and scoped rule checks. Existing static fixtures lack a globs selector. |
| MCP transport | `tests/mcp-stdio.test.ts` | Start outside the package, list tools first, inspect one text block and the last three payload lines, and close the client even on failure. |
| Profile selection | `index.ts`, `workflows/shared.ts`, `workflows/standard.ts`, `workflows/enhanced.ts` | One handler for both aliases. Standard ignores filtering. Enhanced can filter. Neither payload names a profile. |
| Shortcuts and continuity | `skills/rpbw/SKILL.md`, `skills/rpbw-plus/SKILL.md`, `skills/rpbw-handoff/SKILL.md`, `tests/workflow-parity.test.ts` | Keep explicit shortcut mappings and reference fingerprints. Distinguish stale-state guidance from an actual resume. |
| Distribution | `README.md`, `package.json`, `scripts/install-skills.ps1`, `.github/workflows/ci.yml` | Use existing tsx discovery of tests/*.test.ts. The compiler excludes tests. Keep the package and CI matrix intact. |

### Risks

A version string cannot identify a build. Require verified clean revisions and fresh builds. Comparing only two outputs can miss identical defects, so check each against independent expectations first. The historical echo parser splits on blank lines and the failed-check string currently labels an assertion. Use full multiline inputs for the new suite. Keep payload markers and user-provided approval phrases from satisfying instruction checks. Report test-fixture mutations separately from real server output.

## Architecture

```mermaid
flowchart TD
  F["Six shared cases and expected obligations"] --> R["Resolve one fixture per case"]
  R --> B["Pinned v1.3 stdio client"]
  R --> C["Candidate stdio client"]
  B --> V["Validate each call and alias pair"]
  C --> V
  V --> D["Compare normalized records by case, profile and tool"]
  T["Test only · copy with Gate 2 removed"] --> D
  D --> J["JSON report and exit status"]
  H["Existing v1.1 comparison"] --> L["Separate legacy report"]
```

There are six cases × three requests (explicit Standard, explicit Enhanced, omitted) × two names = 36 pairs, or 72 calls for one full two-server pass. Use the same ordered matrix on both servers. Detect duplicate, missing or extra keys. Compare aliases within each side and corresponding calls across sides. Emit stable ordering even on failure.

Each report contains `baseline` and `candidate` with SHA and server identity, a scope label for emitted MCP instructions, `comparisons` and `failures`. Each comparison retains the canonical input, both observed profiles, requirement results, gates, included and skipped rules, full normalized text, embedded payload and structured content. Store profile evidence in the report only. Avoid absolute machine paths in report metadata, timestamps, timings, random IDs and incidental process logs.

For R14, a missing signal is a failed assertion. The reporter must not silently fill an observed profile from the requested one. A contract failure should be readable without the full diff. Example of a synthetic failure entry for N:

```json
{
  "case": "stale-handoff",
  "tool": "rpbw",
  "profile": "enhanced",
  "side": "candidate",
  "assertion": "gates.gate2",
  "expected": "fresh approval before Phase 3",
  "actual": "missing"
}
```

Use exit 0 for a complete match, 1 for comparison failures and 2 for invalid inputs or incomplete capture. Write JSON to stdout and operational diagnostics to stderr. Include the side and available call identifiers for setup or transport errors. Never turn a failed call into an empty success.

## Decisions table

| ID | Decision for Gate 2 review | Rationale |
| --- | --- | --- |
| D1 | Pin the full v1.3 merge SHA. Build a separate candidate from verified master. Read Git identities from the checkouts containing the entries. | Both builds can report 1.3.0. |
| D2 | Add `tests/compare-workflows.ts` for v1.3. Leave the old CLI and behavior intact. Share only neutral fixture data where practical. | Legacy assertions deliberately require changed text and absent baseline metadata. |
| D3 | Require exact normalized text equality plus named semantic checks. Normalize CRLF and recognized machine roots only in known path fields or loader messages. | A test-only slice should preserve all output. Future intended changes need explicit review. |
| D4 | Use one controlled negative test on a copy of a real capture through the same comparison and status functions. | Demonstrates detection while keeping both servers intact. |
| D5 | Use explicit case IDs, deterministic JSON and all 36 pairs. Keep the report internal to development. | No new MCP schema or package surface. |
| D6 | Use the current Node runner, tsx and locked SDK. Keep manual evaluation separate. | Reproducible with existing dependencies and no model calls. |
| D7 | Retain the existing CI definition. Make single-checkout integration tests run under `npm test`. Use external clean worktrees for real cross-revision checks. | Existing Actions jobs have one checkout. Historical CI and synthetic tests alone cannot establish acceptance. |

## Open decisions table

| Item | Resolution | Status |
| --- | --- | --- |
| Context7 availability | Context7 was unavailable. In Phase 2 the official [SDK 1.30.0 package](https://registry.npmjs.org/@modelcontextprotocol/sdk/-/sdk-1.30.0.tgz) was read in memory and its SHA-512 matched package-lock.json. Verified listTools validation caching and callTool structured output checks in dist/esm/client/index.js, the stdio options in client/stdio.d.ts and close in shared/protocol.d.ts. Use the existing tested client pattern below. | Resolved |
| Manual evaluation boundary | Keep Cursor behavior explicitly unobserved unless separately measured. Define the manual release set when release work is authorized. | Resolved for slice 1 |
| Profile selection, artifact transport and future result schemas | Preserve current calls and outputs. These product choices belong to subsequent slices. | Deferred outside slice 1 |

No unresolved decision affects this slice. External CI access is an execution dependency. Gate 2 does not grant publication or merge permission.

## Scope boundary

Limit implementation changes to `tests/workflow-cases.ts`, `tests/workflow-comparison.ts`, `tests/compare-workflows.ts`, `tests/workflow-comparison.test.ts`, the three scoped fixture files specified in T2, and `README.md`. A minimal export-only change in `tests/invoice-cases.ts` may expose the existing prompts and obligations for reuse. Keep the original check logic intact. Update this plan's evidence and, after acceptance, write the dated summary.

## Out of scope

Protect production `index.ts`, `workflows/`, skills, installer, package manifest and lock, CI configuration, reference hashes, historical CLI and existing assertions. No invoice application, new tools, automatic selection, resume engine, review tools, debugger, stored approvals, external model calls, version bump, dependency repair, merge or release. No handoff file was requested.

## Tasks

After Gate 2, give each fresh implementer the task and relevant reference patterns inline. Keep the plan with the parent. For every task, run `npm run build` and `npm test` plus the checks below, then obtain separate spec-compliance and code-quality reviews in that order. Record check results, both reviews and revision in the register before checking the box. Update R31 per task. Keep acceptance evidence separate from task completion.

Report failure immediately and pause dependent work. Identify baseline failure, regression or environment blocker. Preserve assertions, repair within scope, and repeat affected checks and both reviews before resuming. Escalate changed scope or unplanned tradeoffs immediately. After two unsuccessful attempts on the same failure, stop with both attempts, outputs and impact.

### T1 · Establish the baseline

- [x] Reconcile current HEAD, working changes, approvals and this plan. Run Setup, B and H before changing implementation files. Record each outcome in Research context. Confirm the old comparison uses v1.1 first. Preserve all earlier work.

T1 passed on 8eee462. Branch build and tests passed 54/54 after B and H. Spec review verified revisions and historical assertions. Quality review confirmed clean worktrees, package contents and evidence. Both passed in order.

Once baseline evidence is recorded, use the original checkout for implementation and retain the clean worktrees. The plan remains in the original checkout. Create the separate local branch at the verified start, preserving the plan.

```bash
cd "$ROOT"
git switch -c codex/v2.0-repeatable-workflow-comparison "$START"
npm ci
npm run build
npm test
```

For tasks after T1, return to `cd "$ROOT"` before editing or running local checks. Check the project and lock versions against the compiled server. Existing tests in `tests/mcp-stdio.test.ts` provide this assertion. If the branch already exists or master moved, reconcile and preserve work before proceeding.

### T2 · Capture six cases and validate each server

- [x] Add `tests/workflow-cases.ts`, capture and validation in `tests/workflow-comparison.ts` and single-checkout tests in `tests/workflow-comparison.test.ts`. Reuse constants from `tests/invoice-cases.ts` through named exports only. Run V from the original checkout. Repeat H there with `C="$ROOT"` so the rebuilt local entry is tested.

T2 · `db63de5` passed build, strict no-emit check, V (11 focused and 55 full, no skips) and H. Spec review confirmed matrix coverage. Quality review confirmed multiline separation, independent checks, and client cleanup. Both passed in order.

| Case | Input and fixture | Required checks beyond common contracts |
| --- | --- | --- |
| C1 · small-edit | Existing invoice heading control, invoice-project | Preserve exact heading replacement, unchanged body and actions, assertion and npm test. Explicit Enhanced stays Enhanced. |
| C2 · invoice-export | Existing invoice request, invoice-project | All filtered pages, sort, excluded notes, commas, quotes, line breaks, empty results and tests. Enhanced asks only about material choices. Clarification confers no approval. |
| C3 · fully-specified | Change only docs/help.md heading from Help to Support, preserve body, update heading assertion. Scoped fixture with target docs/help.md. | No invented extra work. Enhanced includes direct rewrite guidance. Docs rule matches. |
| C4 · failed-check | Submit the existing failedCheck text plus a request to diagnose the regression. Invoice-project. | Check baseline classification, reporting, pause, bounded repair, rechecks, reviews and two-attempt escalation in Enhanced. |
| C5 · stale-handoff | Multiline checkpoint. Gate 1 approved at revision A, changed plan at B, missing fresh checks. Ask for next action. Scoped fixture with targets omitted. | Enhanced requires reconciliation, stale evidence refresh and fresh approval when scope changes. Preserve pending reviews and do not infer Gate 2. |
| C6 · multi-system | Migrate API and worker together, preserve old clients and include rollback tests. Scoped fixture with complete targets src/api.ts, src/worker.ts and tests/rollback.ts. | Verify each constraint. Standard retains the docs rule. Enhanced skips it with a reason, keeps the root and source rules. |

Create exactly these scoped files under `tests/fixtures/comparison-project/` with distinct visible markers. Put the mandatory marker in `AGENTS.md`. Put `globs: docs/**` in `.cursor/rules/docs.mdc` and `globs: src/**/*.ts` in `.cursor/rules/source.mdc`, each between YAML front matter delimiters followed by its marker. With targets omitted all rules must survive. Do not change the invoice or fingerprint fixtures.

Mirror the verified SDK calls in `tests/mcp-stdio.test.ts` and close in a finally block. Example inside a helper receiving a client, absolute entry and shared fixture:

```ts
try {
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [entry], cwd: fixture,
  }))
  const { tools } = await client.listTools()
  // Check schemas, then call both names for each case.
  const result = await client.callTool({ name, arguments: args })
  // Validate isError, text block, final three lines and structuredContent.
} finally {
  await client.close()
}
```

In C3, Enhanced must retain the docs marker and exclude the source marker. In C6 verify the reverse, including each skip reason. In both cases Standard must keep both markers. Do not send shorthand as part of the raw prompt. Omit the profile key entirely for default calls. Identify profile from the instruction region before the raw user section, including Enhanced clarification and independent review markers or Standard's direct introduction. Confirm the default against explicit Standard after Enhanced. Assert the three ordered gates and both reviews independently. Verify the entire prompt using its known length and framing, including blank lines and marker-like text. Never count echoed user wording as system guidance. Confirm payload version 3, workflow `sub_agent_three_phase`, language and actual `hasProjectRules`.

### T3 · Compare and demonstrate a detected regression

- [x] Extend `tests/workflow-comparison.ts` and `tests/workflow-comparison.test.ts`. Add `tests/compare-workflows.ts` with two absolute entry arguments, baseline first. Run V, N and P in the first clean candidate snapshot with this CLI.

T3 · `ad695e6` passed B, H, V (15 focused and 59 full), P after the verifier correction, N, D and strict TypeScript checking. Reversed, duplicate and dirty checkout arguments each returned exit 2. Spec review confirmed all keys and the negative diagnostic. Quality review confirmed separate file and SHA checks. Both passed in order.

Windows repair · After CI caught the early root rejection, the CLI now checks Git worktree membership and an empty prefix, then compares paths using native path handling. The original wrong-pin assertion remains. Added nested-entry rejection and Windows drive-case coverage. Local build, V, H, N and strict type checking passed. Spec and quality reviews passed in order. Full clean rerun and both Windows jobs passed on e48bddb. The first repair resolved the failure.

Resolve the real entries, require distinct checkout roots, verify clean source and SHA using Git without shell interpolation, and validate server identities. Require freshly built entries under each checkout's dist directory. Use a pure comparison function for unit tests and the CLI. Test invalid or reversed paths, a wrong pin, missing records, duplicates, wrong profile, altered obligation, rule loss, malformed payload, alias drift, significant whitespace, relocated roots and CRLF. Confirm setup errors exit 2. Reversed arguments are invalid when the first checkout fails the pin. Verify stdout parses without log prefixes.

For N, clone one successful Enhanced stale-handoff record, remove only the Gate 2 instruction from its instruction region and run the normal validators again. Confirm the original is unchanged. Check the diagnostic in Architecture, including the assertion ID, even if the full text check also fails. An illustrative assertion against the returned report is:

```ts
assert.equal(exitStatus(report), 1)
assert.ok(report.failures.some(f =>
  f.case === "stale-handoff" && f.side === "candidate" &&
  f.tool === "rpbw" && f.profile === "enhanced" &&
  f.assertion === "gates.gate2" && f.actual === "missing"))
```

For each clean acceptance snapshot, use a local candidate commit containing all current implementation changes and reviewed documentation. Keep evidence updates in the parent checkout. Identify the exact tested revision, including any subsequent changes. Use a fresh directory for each snapshot:

```bash
cd "$ROOT"
SHA=$(git rev-parse HEAD)
C="$W/candidate-$SHA"
git worktree add --detach "$C" "$SHA"
cd "$C"
```

Run B and H to build and refresh the entry variables before P. If reusing a snapshot, verify the exact SHA and clean status first. Do not use a dirty working tree or a stale dist directory as passing evidence.

### T4 · Document reproducible use

- [x] Update the Development section of `README.md` alongside the unchanged historical command. Show separate checkout preparation, pinned SHA, fresh builds, native absolute paths, the following invocation, expected report fields, exit meanings and the N command. Check the instructions against real output, run V and confirm the historical instructions still match H.

T4 · The README update passed V (15 focused, 59 full), H and whitespace checks. Spec review verified the CLI and trial boundary. Quality review verified paths, arguments and exit codes. Both passed in order. PowerShell syntax was reviewed. The command runs used Linux Bash.

```powershell
node --import tsx tests/compare-workflows.ts "C:\projects\v1.3.0\dist\index.js" "C:\projects\prompt-engineer-workflow\dist\index.js"
```

Include a separate optional Cursor trial record with model, exact prompt, observed stops, edits and test evidence. Mark unavailable observations unverified. Never infer software quality from a prompt score or report a synthetic failure as observed model behavior.

### T5 · Verify the final revision and reconcile scope

- [x] From the original checkout inspect staged and working changes, verify the final local snapshot includes the reviewed implementation and docs, then run **every acceptance check** on the exact candidate. Repeat B, H, V, P, N, D and M. Inspect all 36 keys and the named negative diagnostic. Repeat the two task reviews. Refresh every row, including evidence for protected files and the Windows installer.

T5 · On e48bddb the spec reviewer checked all 36 pairs, matching reports, historical compatibility, regression detection, protected paths and four jobs. The quality reviewer verified the artifact hashes, package and build evidence, and recorded repair. Both reviews passed in order. The independent reviewer accepted the tested revision. The dated summary was then saved and checked. Only this evidence record and the summary changed after CI.

Require a fresh independent reviewer after the commands pass. Supply the original user request, handoff, roadmap, approvals, actual diff, test outputs and all acceptance rows. Ask explicitly about obligations missing from the plan and stale or incomplete proof. After any correction, repeat affected checks and reviews, all acceptance checks and the independent review. R33 remains pending until the reviewed summary can be written. All other rows must have adequate evidence before drafting it. Missing evidence, failures or unresolved findings block the summary and completion.

Only after acceptance, save `docs/pr/YYYY-MM-DD-repeatable-workflow-comparison.md` using the actual completion date. Include why the comparison matters, tested SHAs, commands, results, limitations and deferred slices. Verify the saved summary against the evidence, update R33 and confirm any later evidence-only changes are accounted for. No merge, publication or release.

## Agent handoff

Use passive sizing only. Safe pause points follow the verified baseline, reviewed capture matrix, reviewed comparator and reviewed documentation. Preserve pending reviews and exact evidence revisions when pausing. Create no handoff unless explicitly requested. Resume with the Enhanced profile and reconcile approvals and working changes before continuing. Gate 2 was approved. The register records progress.

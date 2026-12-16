# v2.0 slice 2 · Opt-in automatic profile selection

15 December 2026 · RPBW+ (`enhanced`) · Plan revision 1 · Original acceptance at `b5f0ea8` · [Security follow-up at 773804c](#security-follow-up)

[Handoff](../handoffs/2026-12-15-v2.0-profile-selection.md) · [Roadmap](../roadmap/v2.0-adaptive-workflows.md) · [Slice 1 acceptance](../pr/2026-12-15-repeatable-workflow-comparison.md) · [Base 73aeab7](https://github.com/rb15297/prompt-engineer-workflow/commit/73aeab7c5ad6bc4d636725642e4a71c8a37ebacf)

## Goal

Help someone who has no preference choose between the two shipped workflows. Make the choice understandable and reversible before research. Keep the default and every explicit choice intact.

Original request, with line breaks normalized

> Begin v2.0 slice 2 of rb15297/prompt-engineer-workflow: Opt-in automatic profile selection.
>
> Read docs/handoffs/2026-12-15-v2.0-profile-selection.md and its linked roadmap and slice 1 acceptance summary.
>
> Use master if it contains the completed slice 1 comparison suite and this handoff. Otherwise use codex/v2.0-repeatable-workflow-comparison.
>
> Follow the RPBW+ Enhanced workflow.
>
> Preserve existing Standard and Enhanced behavior, explicit profile choices, approval gates and backward compatibility.
>
> Present the proposed scope, identify outstanding design decisions, provide recommendations and show the rewritten prompt.
>
> Stop at Gate 0 before research.
>
> Keep research, planning and execution approvals separate.
> Do not push, merge or publish without separate approval.

Gate 0 followed the rewrite. The first standalone `go` authorized research. The second followed the research report at Gate 1 and authorized this plan. Neither approved execution or any remote change. The repository Enhanced skill supplied the workflow because the local tool was unavailable. Design choices below belong to this proposal. The third standalone `go` at Gate 2 approved local execution of revision 1, SHA-256 `e2dd1c440cbe3d24c69cff8bc924c09662fd0bf2db4abe43d249d015e707a26f`. No remote actions were approved.

## Acceptance criteria

The quoted phrases come from the request, handoff, roadmap and Enhanced workflow. The checks make the proposed decisions testable. Record the exact revision and result after each check. The execution record below tracks the evidence for each task. The phase history above and research baseline below are separate.

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | “Otherwise use codex/v2.0-repeatable-workflow-comparison” | T1 | S confirms ancestry, approved plan and local branch before edits. | Passed | S · clean base 73aeab7 plus approved plan, both remote tips unchanged. |
| R02 | “Only an explicit opt-in may trigger selection” | T2 | F exercises auto on both aliases. Plain text mentioning Auto cannot trigger selection. | Passed | 8ff7ba5 · Both aliases accept exact auto. Omission with AUTO in task text stays Standard. |
| R03 | “Preserve plain RPBW” | T3 | F checks Standard skill routing even for a migration and a task starting with AUTO. | Passed | 5f849ba · Standard skill preserves plain RPBW, migration and AUTO task text. |
| R04 | “omitted profile as Standard” | T2 | F, P compare omission with explicit Standard after other calls. | Passed | 8ff7ba5 · Omission equals Standard after explicit profiles. |
| R05 | “Preserve RPBW+ as Enhanced even for a small edit” | T3 | F checks Enhanced skill and explicit Enhanced copy edit. | Passed | 5f849ba · RPBW+ copy edit stays Enhanced. Skill and pack fingerprints checked. |
| R06 | “Explicit choices always win” | T2 | F checks both opposing choices bypass selection with no Auto text. | Passed | 8ff7ba5 · Opposing explicit calls bypass selection. |
| R07 | “existing Standard … behavior” | T2 | F, P preserve Standard hash, instructions and unfiltered rules. | Passed | 8ff7ba5 · Standard hash and source/docs rules preserved. |
| R08 | “Enhanced behavior” | T2 | F, P, H preserve Enhanced hash, clarification, evidence, recovery and independent review. | Passed | 8ff7ba5 · Enhanced hash, clarification and review guidance preserved. |
| R09 | “a bounded copy edit” | T2 | F selects Standard for the existing heading and assertion change. | Passed | 8ff7ba5 · Invoice and help heading edits selected Standard. |
| R10 | “a migration spanning several systems” | T2 | F selects Enhanced for the API and worker migration with compatibility and rollback. | Passed | 8ff7ba5 · API and worker migration selected Enhanced. |
| R11 | “an uncertain case” | T2 | F verifies the documented uncertainty response for ambiguous and conflicting signals. | Passed | 8ff7ba5 · Mixed, quoted, negated and uncertain inputs ask. No rule reads. |
| R12 | “show the chosen profile” | T2 | F checks one actual profile inside Part A before the exact Gate 0 instruction. | Passed | 8ff7ba5 · One selection in Part A before Part B. |
| R13 | “and rationale before Gate 0” | T2 | F matches a stable task-specific reason and an override option for both profiles. | Passed | 8ff7ba5 · Both choices show reason and alternative. |
| R14 | “allow override before research” | T2 | F checks reissue in both directions, discarded previous instructions and fresh Gate 0. | Passed | 8ff7ba5 · Reissue in each direction equals explicit call, fresh Gate 0. |
| R15 | “preserve the raw requirements” | T2 | F checks full original whitespace, Unicode and embedded markers. D checks separate clarifications. | Passed | 8ff7ba5 · Raw Unicode and markers retained. Clarifications kept separately. |
| R16 | “project-rule filtering” | T2 | F tests both override directions, supplied and omitted paths, retained bodies, skip notes and hasProjectRules. | Passed | 8ff7ba5 · Bodies, skip notes and last rule filtered with and without targets. |
| R17 | “Selection, clarification and override grant no phase approval” | T2 | F checks each event separately, including yes or go during clarification. | Passed | 8ff7ba5 · Each event excluded. Bare yes or go leaves choice pending. |
| R18 | “approval gates” | T2 | F, N, P check independent ordered gates, review order and no premature research. | Passed | 8ff7ba5 · Ordered fresh gates and reviews preserved. |
| R19 | “verify alias parity” | T2 | F compares advertised schemas, text, trailers, errors and structured results across both names. | Passed | 8ff7ba5 · Matching schemas, text, trailers, errors and recovery. |
| R20 | “Preserve existing text” | T4 | P compares all 36 original pairs twice against pinned v1.3.0. | Passed | b5f0ea8 · 36/36 pairs twice, identical reports and identical comparison records to T1. |
| R21 | “and metadata for old calls” | T2 | F, P verify exact v3 output properties and final trailer equality with structuredContent. | Passed | 8ff7ba5 · Exact four fields and trailer equals structuredContent. |
| R22 | “Preserve other invalid-input checks” | T2 | F checks unknown string, blank, null, boolean, invalid paths, missing root and successful next call. | Passed | 8ff7ba5 · Unknown string, invalid types, roots and paths rejected. Next calls succeeded. |
| R23 | “local and stateless” | T2 | D confirms no external calls, persistence or new dependencies. | Passed | 8ff7ba5 · No state, network or dependency changes. |
| R24 | “No automatic story splitting” | T3 | F and D confirm no story tool dispatch or new story artifacts. | Passed | 5f849ba · No automatic story routing. Unresolved selection stops at one question. |
| R25 | “scope expansion” | T3 | D checks no added work, automatic routing to later tools or extra profiles. | Passed | 5f849ba · Documentation and skill diff preserve scope and both existing profiles. |
| R26 | “which profile a handoff records” | T3 | F checks final profile, pending selection and resume without reclassification. No automatic file. | Passed | 5f849ba · Pending choice, resolved resume and fresh approval checks passed. |
| R27 | “Document the fallback” | T3 | F and D check README and bundled skill examples including unsupported servers. | Passed | 5f849ba · README, skill and tests cover exact opt-in and unsupported server behavior. |
| R28 | “historical v1.1 check” | T4 | H passes both original cases against the pinned historical build. | Passed | b5f0ea8 · Invoice and control passed against d622157. |
| R29 | “Separate emitted instructions from observed Cursor behavior” | T4 | M explicitly records any unobserved editor behavior. | Passed | b5f0ea8 · Emitted instructions and bundled skill text only. Cursor unobserved. |
| R30 | “backward compatibility” | T4 | B and D verify package contents, version agreement and clean installation. | Passed | b5f0ea8 · Clean Node 22 and 24 builds, 18 package paths, 1.3.0 versions and protected files verified. |
| R31 | “Keep research, planning and execution approvals separate” | T1 | S verifies three distinct messages and current plan digest before execution. | Passed | S · three separate go messages and plan SHA-256 verified. |
| R32 | “Do not push” | T1–T4 | D reviews command history for separate authorization before any push. | Passed | Local branch and commits only. No push. |
| R33 | “merge” | T1–T4 | D verifies no merge without separate approval. | Passed | No merge performed. |
| R34 | “publish” | T1–T4 | D verifies no publication or release without separate approval. | Passed | Package preview only. No release or publication. |
| R35 | “spec-compliance and then code-quality reviews” | T1–T4 | V records both reviews in order for each task after passing checks. | Passed | T1–T4 · Spec then quality passed, including T2 spec re-review. See execution record. |
| R36 | “fresh independent reviewer” | T4 | V confirms the original request against the final diff and every row. | Passed | b5f0ea8 · Independent acceptance verified the original request, D1–D9, diff, evidence and all 39 rows. No omissions or open findings. |
| R37 | “Save the PR summary” | T4 | V confirms dated local summary after independent acceptance. | Passed | [Local summary](../pr/2026-12-15-opt-in-profile-selection.md) saved and read back after independent acceptance. |
| R38 | “Windows and Ubuntu matrix” | T4 | M records exact candidate evidence or clearly deferred release coverage. | Passed | Debian 13 x86_64, Node 22.24.0 and 24.22.3 passed. Ubuntu and Windows deferred to release verification. |
| R39 | “Keep the server local and stateless” | T2 | F repeats the same input after conflicting calls and checks deterministic reasons. | Passed | 8ff7ba5 · Repeated and interleaved choices stable. |

### Verification commands

Run only in Phase 3. Use Bash with Node 22 or 24. Keep logs and reports outside worktrees. Stop on unexpected status. Persist the command, exit code, revision and a concise result for each check in this plan. Record installation warnings separately.

**S — provenance and setup.** Verify the approved digest against the chat record. Reconcile remote tips, new commits, status, staged and unstaged diffs and untracked files. Preserve user changes. A material discrepancy requires a decision before editing. Use an unused local branch and fresh worktrees. No remote write is involved.

```bash
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"
PLAN=docs/plans/2026-12-15-opt-in-profile-selection.md
START=73aeab7c5ad6bc4d636725642e4a71c8a37ebacf
PIN=e6bb6686ccc8fd0ae004160fa8f05096805007e8
OLD=d62215778e01f49292eb4d779dbd2f017820e8f8
git ls-remote origin refs/heads/master refs/heads/codex/v2.0-repeatable-workflow-comparison
git status --short --branch
git diff
git diff --cached
git log -4 --oneline
test "$(git rev-parse HEAD)" = "$START"
sha256sum "$PLAN"
node --version
git switch -c codex/v2.0-opt-in-profile-selection "$START"
W=$(mktemp -d)
git worktree add --detach "$W/v11" "$OLD"
git worktree add --detach "$W/v13" "$PIN"
git worktree add --detach "$W/start" "$START"
C="$W/start"
```

**B — clean builds.** Use the untouched start before implementation. At final acceptance use a clean detached worktree of the reviewed local candidate commit with all relevant new files included. Keep evolving plan evidence in the parent checkout. The comparison CLI rejects dirty trees, including untracked files. Never hide changes with a reset or relax its check.

```bash
(cd "$W/v11" && npm ci && npm run build)
for dir in "$W/v13" "$C"; do
  (
    cd "$dir"
    git rev-parse HEAD
    test -z "$(git status --porcelain --untracked-files=all)"
    npm ci
    npm run build
    npm test
    npm pack --dry-run
    git diff --check
    test -z "$(git status --porcelain --untracked-files=all)"
  )
done
```

Inspect the actual package list. Expect the existing entry point, maps, workflows, four skills and installer, plus the new workflow module and map on the candidate. Exclude tests and reports. Check package, lock and server versions agree.

**H, P, N — historical, pinned and negative checks.** Run this block on the untouched start and again on the clean candidate after B. The CLI must verify two distinct compiled checkouts. Compare both reports byte for byte. Require the named negative test to run, detect the missing gate on the intended record and pass.

```bash
(
  cd "$C"
  V11=$(node -p "require('node:path').resolve(process.argv[1])" "$W/v11/dist/index.js")
  V13=$(node -p "require('node:path').resolve(process.argv[1])" "$W/v13/dist/index.js")
  ENTRY=$(node -p "require('node:path').resolve('dist/index.js')")
  REV=$(git rev-parse HEAD)
  node --import tsx tests/compare-invoice.ts "$V11" "$ENTRY" > "$W/$REV-invoice.json"
  node --import tsx tests/compare-workflows.ts "$V13" "$ENTRY" > "$W/$REV-1.json"
  node --import tsx tests/compare-workflows.ts "$V13" "$ENTRY" > "$W/$REV-2.json"
  cmp "$W/$REV-1.json" "$W/$REV-2.json"
  node -e 'const a=require("node:assert/strict"), r=JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"))
  a.equal(r.baseline.sha,process.argv[2])
  a.equal(r.candidate.sha,process.argv[3])
  a.equal(r.comparisons.length,36)
  a.deepEqual(r.failures,[])' "$W/$REV-1.json" "$PIN" "$REV"
  node --import tsx --test --test-name-pattern="detects missing Gate 2" tests/workflow-comparison.test.ts
)
```

**F — task checks.** Install dependencies in the implementation checkout with `npm ci` after the clean baseline. Run from the relevant root after every task and again on the candidate. Include the new file from T2 onward. Require the Auto tests to run at final acceptance.

```bash
npm run build
node --import tsx --test tests/workflow-parity.test.ts tests/mcp-stdio.test.ts tests/pack-format.test.ts tests/repo-root.test.ts tests/rules-loader.test.ts
node --import tsx --test tests/profile-selection.test.ts
npm test
```

**D — scope and compatibility.** Inspect both the complete diff and new files. The last command must show no protected changes. Check command and authorization records for remote actions.

```bash
git status --short --branch
git diff --check
git diff --cached --check
git diff --check "$START" HEAD
git diff --name-status "$START" HEAD
git diff --exit-code "$START" HEAD -- workflows/shared.ts workflows/standard.ts workflows/enhanced.ts \
  package.json package-lock.json scripts .github tests/workflow-parity.test.ts tests/fixtures \
  tests/workflow-comparison.ts tests/workflow-cases.ts tests/workflow-comparison.test.ts \
  tests/compare-workflows.ts tests/compare-invoice.ts tests/invoice-cases.ts
```

**M — environment evidence.** Record actual OS, Node, candidate SHA, counts, skips and installer outcomes. The supported matrix is Ubuntu and Windows × Node 22 and 24. Use B and F where available and inspect exact-SHA CI if available. Windows installer checks mirror `.github/workflows/ci.yml`, including preservation of an existing customized skill. The full platform matrix is a release requirement. Slice acceptance requires a truthful coverage report and all locally applicable checks. Do not trigger remote work under Gate 2. Record missing environments as unverified and leave release readiness open. Historical CI cannot qualify a new SHA. Keep optional Cursor trials separate. For each trial record the model, exact invocation, selected profile, observed stops, override, edits and checks. No observed run means no behavioral claim.

**V — review evidence.** Record check results before spec review, then code-quality review. Before independent final acceptance, verify all required acceptance commands, product obligations and per-task reviews against the current revision. Missing required evidence blocks completion. Close the independent-review row after review and the summary row only after the local file exists.

## Research context

The selected branch was seven commits ahead of master and zero behind. Master at `8eee462` lacked the slice 1 suite and handoff. The two commits after slice 1's tested implementation `e48bddb` changed documentation only. Phase 1 used GitHub source at `73aeab7` and independent read-only reviews of the contract and chat behavior. Phase 2 obtained a local clone solely to save the plan. Its initial status was clean, matching the remote branch. Both historical commits resolve by full SHA.

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| Workspace, Phase 1 | `git --no-optional-locks status --short --branch` | No checkout initially | Resolved during planning with a fresh local clone. |
| 73aeab7 | GitHub compare commits from master, e48bddb and e6bb668 | Reviewed ancestry and changed paths | No production drift from the v1.3 pin. |
| 73aeab7 | `git rev-parse HEAD`, `git --no-optional-locks status --short --branch` | Local HEAD and clean pre-plan status confirmed | Plan is the only intended working change. |
| 73aeab7 | `node --version`, static version check | Node v24.22.3, package, server and lock 1.3.0 | No local build. |
| 73aeab7 | `node --input-type=module-typescript --check` via stdin, then parser below | 12/12 sources parsed with corrected command | First invocation treated ES modules as scripts. Syntax only. |
| 73aeab7 | [CI 49559821335](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49559821335) | All four jobs passed, Windows installer passed | CI runs single-checkout tests. |
| e48bddb | [Accepted slice 1 evidence](../pr/2026-12-15-repeatable-workflow-comparison.md) | 36 pairs twice, v1.1 and negative check passed | Inherited. Ten dependency findings reported, two critical. Remediation is separate. |
| 73aeab7 | B, H, P, N, F and D | not run | Builds and installs write to disk. Comparisons require clean compiled trees. Phase 1 had no local checkout for Git diff. New Auto tests do not exist yet. |
| Candidate | B, H, P, N, F, D, M, V | not run | Execution requires Gate 2. No Cursor behavior observed. |

Read-only parser used in Phase 1, each retrieved file supplied on stdin

```bash
node --experimental-vm-modules -e 'new (require("node:vm").SourceTextModule)(require("node:module").stripTypeScriptTypes(require("node:fs").readFileSync(0,"utf8")))'
```

### Reference implementations

| Area | Reference | Pattern to retain |
| --- | --- | --- |
| Dispatch | [index.ts](../../index.ts) · buildPlanBuildParts and planBuildHandler | Direct builders and both aliases share dispatch. The default is Standard. Resolve before loading rules. |
| Rule loading | [index.ts](../../index.ts) · loadProjectRulesSection and [loader tests](../../tests/rules-loader.test.ts) | Keep root checks, size limits, mandatory and uncertain matches, skip notes and complete relative target validation. Only Enhanced filters by targets. |
| Approval and profile obligations | [Shared](../../workflows/shared.ts), [Standard](../../workflows/standard.ts), [Enhanced](../../workflows/enhanced.ts) | Keep two parts, exact Gate 0 and a new standalone approval each time. Enhanced product clarification remains separate. |
| MCP result | [Stdio tests](../../tests/mcp-stdio.test.ts), [format tests](../../tests/pack-format.test.ts) | Use listTools before callTool. Compare the final three lines with structuredContent. Even optional extra fields break the exact schema. |
| Legacy evidence | [Parity](../../tests/workflow-parity.test.ts), [matrix](../../tests/workflow-comparison.ts), [CLI](../../tests/compare-workflows.ts) | Retain both SHA-256 fingerprints, six scenarios × three existing inputs × two names, pinned revision and build checks. |
| Chat | [RPBW](../../skills/rpbw/SKILL.md), [RPBW+](../../skills/rpbw-plus/SKILL.md), [handoff](../../skills/rpbw-handoff/SKILL.md) | The skill recognizes shortcuts. The server receives raw task text. Record the resolved profile and never infer approval on resume. |
| Distribution | [Manifest](../../package.json), [installer](../../scripts/install-skills.ps1) | Imported modules under dist/workflows and existing skills are already included. Installer preserves customized copies. |

## Architecture

```mermaid
flowchart TD
  A["Chat skill or direct client"] --> B["Either MCP name · common validation"]
  B --> C{"Requested profile"}
  C -->|omitted or standard| S["Standard · all rules within limits"]
  C -->|enhanced| E["Enhanced · filter only with complete targets"]
  C -->|auto| D{"Local evidence from the supplied request"}
  D -->|bounded copy only| S
  D -->|coordinated migration| E
  D -->|unclear or conflicting| Q["Ask one choice question and wait"]
  Q -->|explicit choice with original input| B
  S --> P["Existing workflow and v3 trailer"]
  E --> P
  P --> R["Rewrite · explain Auto choice inside Part A"]
  R --> G["Part B · Gate 0 and stop"]
  G -->|override before research| B
  G -->|fresh standalone approval| H["Research only · stop at Gate 1"]
```

### Selection examples and boundaries

| Supplied request with Auto | Expected response | Reason |
| --- | --- | --- |
| Change only the empty-state heading. Keep the body and actions unchanged. Update its assertion. | Standard | A bounded copy change with no change in behavior. |
| Migrate the API and worker together. Preserve old clients and add rollback tests. | Enhanced | Coordinated migration with compatibility and recovery risk. |
| Improve invoice export. | Ask | The request does not establish the scope. |
| Rename a heading and migrate two services. | Ask | Mixed work needs a user choice. Never split it. |
| Change only the label from “Migration” to “Rollback”. | Standard | Quoted display text supplies no operational migration evidence. |

The selector examines a derived copy only. Recognize an explicit text-edit action plus a specific copy target and an explicit bound such as “only”, a from/to replacement or unchanged surrounding behavior. Allow assertion maintenance and test commands. Require a migration action plus coordination across named components or an explicit multi-system scope for Enhanced. Compatibility or rollback can support that reason. No single keyword, number of files, prompt length or task language is sufficient. Exclude quoted examples, code and negated actions as positive evidence. Unrecognized adjunct work, unreliable parsing, contradictory or insufficient evidence goes to the question. Document limited coverage of English cues and use the same fallback for unsupported phrasing. Never alter the echoed task.

### Uncertainty and reissue

For a valid unresolved Auto request return a successful **clarification-only** instruction pack using existing framing. Its next steps ask one question and wait.

> I can't tell how much coordination this change needs. Which workflow should I use, Standard for a bounded edit or Enhanced for extra verification?

Include the original raw task, no selected workflow instructions, no Gate 0 invitation and no project rule bodies. Validate the root and arguments even on this route. Keep the existing four-field v3 trailer with `hasProjectRules: false` because no rules were emitted. The workflow field identifies the requested workflow family. Only opt-in clients can receive this response. They must read the instructions. No pending state is stored on the server.

A profile answer triggers a new explicit call with the same task, language, root and complete supplied targets. Preserve clarifications separately from the raw request. If the reply is unclear, keep the choice pending. A bare yes or go cannot resolve it. The client reports a user choice as such inside Part A, without changing the explicit server response. For a resolved automatic call, the server instructs the client to show the profile, the matched reason and the override option inside Part A. Keep any Enhanced product clarification before the rewrite. After an override discard the earlier pack, rebuild the rules and present a fresh Gate 0. After research starts, a profile change starts a fresh workflow.

## Decisions

Gate 2 approved the following design for local implementation.

| ID | Choice | Rationale |
| --- | --- | --- |
| D1 | Extend the input enum on both aliases with exact lowercase `auto`. Keep the default unchanged. | A single input prevents competing flags. Auto is a request to choose between two profiles. |
| D2 | Add the literal `RPBW-AUTO:` at the start of a message to the existing rpbw skill. | `RPBW AUTO …` already means Standard with AUTO in the task. Keep it intact. No extra tool or installed skill. |
| D3 | Resolve locally before rule loading. | Identical inputs give the same result. Cursor has richer context but choosing after packaging risks stale rules. |
| D4 | Use the narrow positive criteria above, then ask on uncertainty. | Predictability outweighs guessing at unsupported tasks. |
| D5 | One explicit-choice question, no provisional profile or approval. | A valid ambiguous request is recoverable. No misleading rule set appears before selection. |
| D6 | Keep v3 metadata and text-only rationale. | Exact schema checks reject even optional fields. A machine-readable selection would need separate contract approval. |
| D7 | Regenerate on override with all original inputs. | Enables correct filtering in both directions and prevents stale instructions. |
| D8 | Retain the final resolved profile in plans and requested checkpoints. | Pending selection records the outstanding question with no profile or approvals. Resume the outstanding choice, never rerun selection on an established profile. |
| D9 | Keep manifest, lock and server release versions at 1.3.0 for this development slice. | No release requested. Detect Auto support from the advertised input schema. Release versioning remains separate. |

## Open decisions

| Topic | Status | Resolution within this proposal |
| --- | --- | --- |
| Chat and uncertainty | Resolved at Gate 2 | D2 and D5 specify defaults. A different user choice requires updating the affected criteria before execution. |
| Unresolved response and output compatibility | Resolved | D6 and the clarification-only contract above avoid a schema change. Clients needing structured resolution are outside this slice. |
| Context7 unavailable | Resolved within existing APIs | No Context7 tool was available. Use only the existing Zod 3.25.76 enum/default and MCP SDK 1.30.0 registration, validation and result patterns already exercised in index.ts and stdio tests. No new dependency or third-party API is proposed. If one becomes necessary, pause and reopen this decision. If available, resolve library ID then query docs, at most three calls per library batch, and verify before use. |

## Scope boundary

Change only profile selection and its opt-in instructions, focused tests, affected skill guidance, README, this plan and the eventual local summary. Keep existing workflows, raw requirements, project rules and MCP error behavior intact. Preserve unrelated working changes. Protect all paths in D. No changes to the other two tools.

## Out of scope

Additional profiles, scoring by an external model, persistent state, automatic story review or splitting, larger scope, later roadmap tools, dependency remediation, a new metadata protocol, version bump and release work. No push, merge, publication, remote CI trigger or external PR creation is authorized.

## Tasks

After Gate 2 the parent supplies the full task text, matching requirements and references inline to a fresh implementer for each task. Implementers must not read the plan themselves. The parent owns evidence updates. After each task run the relevant build and tests, then a fresh spec-compliance review and a separate code-quality review in that order. Record revision, commands, outcomes, findings and resolution before checking off any task.

- [x] **T1 · Establish the untouched implementation baseline.** Run S, B, H, P, N, the existing F checks and D before implementation edits. Verify both historical pins and clean worktrees. Record the deferred results and existing problems in this plan. No production changes. Review the baseline and evidence before T2.
- [x] **T2 · Implement resolution, instruction generation and contract tests.** Add `workflows/profile-selection.ts` and `tests/profile-selection.test.ts`. Update `index.ts` and `tests/mcp-stdio.test.ts`. Keep resolution pure, with fixed human-readable reasons. Use this internal shape.

```ts
type ResolvedProfile = "standard" | "enhanced"
type Selection =
  | { kind: "selected", profile: ResolvedProfile, reason: string }
  | { kind: "ask", question: string }
```

  Widen the requested profile only. Invoke the selector solely for Auto in the common builder. Reuse existing validation, extracting only the shared root checks if necessary. Handle the pending case before rule reads. For a resolved profile pass targets only to Enhanced. Reuse existing templates and append opt-in instructions only when requested. Leave legacy text, approval constants and output schema unchanged. Preserve the original JSON trailer.

  Use existing stdio helpers and comparison fixtures. Replace only the now-valid Auto entry in the invalid list with an unknown string such as `"strict"`. Test every example above on both aliases, repeat after other profiles, include malformed requests and check recovery. Verify the pending pack cannot request research. Exercise both override sequences by explicit reissue against direct calls. Verify source and docs rules with `["docs/help.md"]`, no targets, and a fixture where filtering drops the only rule. Check instructions separately from user echoes. Run F, D and both reviews.

- [x] **T3 · Document chat, override and resume.** Update `skills/rpbw/SKILL.md`, `skills/rpbw-handoff/SKILL.md`, `README.md` and `tests/repo-root.test.ts`. Keep the existing Standard and Enhanced pack fingerprints and installer contract. Add exact invocation and upgrade examples.

```text
RPBW-AUTO: Change only the heading from Help to Support.
RPBW AUTO is the label to replace.
RPBW+: Change only the heading from Help to Support.
```

  The first opts in. The second remains Standard with the original AUTO text. The third remains Enhanced. An empty opt-in asks for a task without calling a tool. Strip only the invocation and separator. Supply targets only when complete and known without research. Detect unsupported Auto and request an upgrade or explicit alternative without silently retrying. Explain installer preservation of existing skill copies. Show both MCP aliases, the pending question, explicit reissue, final profile, gate separation and the limits of text-only results. Test the bundled instructions as text. Run F, package preview, D and both reviews.

- [x] **T4 · Verify the clean candidate and obtain independent acceptance.** Review all intended paths, including new files. Record the local implementation commit and set the candidate for B, H, P, N, F and D.

```bash
REV=$(git rev-parse HEAD)
C="$W/candidate-$REV"
git worktree add --detach "$C" "$REV"
```

  Verify S provenance again without recreating the branch. Rerun every acceptance command, including F and D in the candidate, inspect the parent status, and record M. Complete the ordered task reviews. Obtain a fresh independent review of the original user requirements, decisions, actual diff, check results and every criterion, including anything omitted from this plan. After fixes rerun affected checks and reviews, all acceptance commands and independent review at the new revision. Save `docs/pr/YYYY-MM-DD-opt-in-profile-selection.md` using the actual completion date only after acceptance. Explain why the behavior matters, evidence, limitations and deferred release work. Verify that the summary and evidence updates introduce no product changes. No remote action.

**Failure handling.** Report any failed check or review immediately and pause dependent work. Classify against the baseline as regression, existing defect or environment blocker. Never loosen tests. Repair only within approved scope. Rerun affected checks and reviews and require fresh evidence. Escalate new scope or trade-offs immediately. After two failed attempts on one issue, stop with both attempts, outputs and impact. Missing, stale or unresolved required evidence blocks the summary and completion.

### Execution record

**T1 · S** — 15 December 2026. Approved digest matched. Both remote tips and local HEAD matched the research baseline. The working tree held only this untracked plan. Created local branch `codex/v2.0-opt-in-profile-selection` at `73aeab7` and separate worktrees at the three pinned revisions. All Git setup checks exited 0. The T1 through T4 records supersede the historical Phase 1 deferrals only where a result is recorded.

**T1 · B, H, P, N, F, D** — Debian 13 x86_64, Node 24.22.3. First v1.1 `npm ci` exited 254 (default cache ENOENT). Setting `npm_config_cache="$W/npm-cache"` fixed it. All subsequent commands exited 0. npm warned about esbuild 0.28.1 postinstall allowScripts coverage. No policy or dependency change. v1.1 d622157 built and both invoice cases passed. v1.3 e6bb668 passed 54/54. Base 73aeab7 passed 59/59, existing focused checks 53/53 and missing Gate 2 detection 1/1. Both previews had the same 16 paths. The two 36-pair reports had no failures, verified SHAs and identical bytes (SHA-256 `53c12754ae5de8451026cebdce0b8cc4578e95b647868f626d716359ad2c9a67`). Detached trees clean. Diff checks passed. New Auto tests deferred to T2.

**T1 · V** — Spec review passed, then quality review passed. Updated the register introduction to reflect available evidence. Parent `npm ci` also passed using the workspace cache.

**T2 · F, D** — Initial specification review requested the exact empty-state example in both alias calls and SDK output validation during override checks. Added both. On staged tree `8ff7ba5fb4f91a46043a2d11d741814005dfbe7f`, `node_modules/.bin/tsc --noEmit --strict --skipLibCheck --target es2022 --module nodenext --allowImportingTsExtensions tests/profile-selection.test.ts tests/mcp-stdio.test.ts`, F and D exited 0. Focused 56/56, selector 5/5 and full suite 67/67 on Node 24.22.3. The original baseline also passed 59/59 on Node 22.24.0 using a temporary runtime outside the repository.

**T2 · V** — Spec re-review passed, then the separate code-quality review passed. Commit `6e5434d` contains the tested tree `8ff7ba5`.

**T3 · F, D, packaging** — Staged tree `5f849ba7214141bff1f2fee1a1dfb117b525db44`. Node 24.22.3, focused 59/59, selector 5/5, full 70/70. F, D and `npm pack --dry-run` exited 0. A separate manual file-list assertion omitted LICENSE and exited 1. Compared directly against the verified 16-path baseline including LICENSE plus the selector module and source map. Exact 18-path comparison passed (exit 0). No repository change needed.

**T3 · V** — Spec review passed followed by code-quality review. Commit `b5f0ea8` matches tree `5f849ba`. The README also points to the live Auto instructions and labels the initial handoff as historical.

**T4 · S, B, F, D, M** — Verified parent and remote tips, approval record and ancestry against `73aeab7`. Candidate `b5f0ea858229b1f3903a2e5a1dfd6ccca256a55d` uses tree `5f849ba`. Clean detached worktrees on Debian 13 x86_64, Node 22.24.0 and 24.22.3, npm 11.19.1. `npm ci`, `npm run build`, `npm test`, `npm pack --dry-run`, status and whitespace checks all passed (exit 0) on each runtime. Both suites passed 70/70 with no skips. Both previews had the baseline 16 paths plus only the selector and map. Same esbuild install warning as T1. On Node 24 the F subsets passed 59/59 and 5/5. The T2 strict no-emit command with `tests/repo-root.test.ts` appended exited 0. Only eight intended implementation, test and guide files changed from the base. Protected paths unchanged.

No new GitHub run was triggered. Ubuntu and Windows × Node 22 and 24, including Windows installer checks, remain unverified for this revision. No Cursor trial was run. These are release evidence gaps. The automated results measure emitted MCP instructions and bundled skill text. The local slice scope does not establish release readiness.

**T4 · H, P, N** — Node 24.22.3, commands exited 0. Rebuilt v1.1.0 at `d622157` and v1.3.0 at `e6bb668` from clean installs. v1.3.0 passed 54/54 and previewed 16 files. H passed both requests (report SHA-256 `ee81c7a3d897b7d2150fbefe0901b969d955d8c6ba41a1d9aba4292b168f29da`). P produced 36 unique pairs, zero failures twice, verified full SHAs, and byte-identical reports (SHA-256 `eb4c9965d66e1b011ecc90daef7986d09b111f7e0ef16093a9baa65fbf231c16`). The comparison records equal T1 in full. N detected the missing Gate 2 (1/1). All verification worktrees remained clean.

**T4 · V** — Specification review passed, followed by code-quality review. Both verified the clean candidate, historical results and scope against the plan. No outstanding task-review findings.

**T4 · Independent acceptance** — The fresh reviewer confirmed `b5f0ea8` against the original request, decisions, diff, test evidence and register, including five additional checks of the compiled candidate. No omissions or unresolved findings. The [summary](../pr/2026-12-15-opt-in-profile-selection.md) was saved and checked after that review. The original plan and summary were documentation-only additions to the tested candidate. All local slice tasks were complete. No remote action had been approved at that point.

### Security follow-up

The 39-row acceptance register and the four task reviews above cover the original slice. The user separately requested a security scan and fixes after that acceptance. Commit [773804c](https://github.com/rb15297/prompt-engineer-workflow/commit/773804c1f307bae432b5d1d86c7eb44984798db1) updates dependencies, validates local file reads, simplifies pattern matching and adds regression coverage. The package version remains 1.3.0.

| Verification | Result at 773804c |
| --- | --- |
| `npm ci` and `npm run build` | Passed on Debian 13 x86_64 with Node 24.22.3. npm repeated the existing esbuild install-script warning. |
| `npm audit --audit=true --include=dev --json` and the same command with `--package-lock-only` | Both reported zero known vulnerabilities. The pre-fix lockfile audit flagged 10 packages, including 2 critical, 4 high and 4 moderate. |
| `node --import tsx --test tests/*.test.ts` | 72/72 on each of Node 22.24.0 and 24.22.3. No skips. Includes checks for redirected skill paths, changed files and input schema compatibility. |
| Strict TypeScript and SDK checks | No-emit checks passed for the affected tests. Compared `listTools()` on both compiled servers. All four tool definitions matched the original candidate after preserving `additionalProperties: false` on Zod 4. |
| H and P from the verification commands | Both historical invoice cases passed. Verified 36/36 matching pairs against the pinned v1.3.0 build. The repeated report was byte-identical, SHA-256 `1f4e0381d001db0965c569db57ef4906d36bdbf71b9250eecb5f0d699ac85175`. The comparison records also matched T4. |
| `npm pack --dry-run --json` | Verified all 16 baseline paths plus the selector and its source map. |
| ESLint security and regex checks on 18 TypeScript files | No regex errors remained. Reviewed 50 dynamic file-access warnings and 8 indexed lookup warnings. No further actionable finding. |
| Local `detect-secrets scan --no-verify` | The three flagged values were one pinned Git revision and two workflow fingerprints. |

**CI scope.** On 16 December 2026 UTC the user separately approved pushing `codex/v2.0-opt-in-profile-selection` for CI only. Verify the exact pushed revision in [GitHub Actions](https://github.com/rb15297/prompt-engineer-workflow/actions/workflows/ci.yml?query=branch%3Acodex%2Fv2.0-opt-in-profile-selection), including both Windows installer steps. The earlier slice approvals do not authorize PR creation, merge, publication or release. Local results cover emitted instructions and bundled skill text. Live Cursor behavior remains unverified.

## Agent handoff

Passive sizing only. After passing checks and both reviews, T1, T2 and T3 are possible stopping points. Keep dispatch and its contract tests together. Create no handoff file by default. Only on an explicit handoff request use `skills/rpbw-handoff/SKILL.md` and save `docs/handoffs/YYYY-MM-DD-opt-in-profile-selection.md` with the original request, clarifications, profile, phase, pending gate, plan path and these two tables.

```text
Branch and SHA | Working changes | Approved gates and plan revision | Exact next action
Completed tasks | Pending checks and reviews | Evidence and revision | Blockers
```

Record staged, unstaged and untracked work, approvals, exact commands, outcomes and tested revision. Resume this development workflow as Enhanced. Reconcile state before edits. Preserve verified approvals only for unchanged scope and routine evidence updates. A discrepancy or changed decision requires fresh approval at the affected gate. No checkpoint grants approval.

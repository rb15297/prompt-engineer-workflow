# v2.0 slice 3 · Resume from a handoff

15 December 2026 · RPBW+ · `enhanced` · Plan revision 1 · Gate 2 approved

[Roadmap](../roadmap/v2.0-adaptive-workflows.md) · [Slice 1](../pr/2026-12-15-repeatable-workflow-comparison.md) · [Slice 2](../pr/2026-12-15-opt-in-profile-selection.md) · [Handoff conventions](../../skills/rpbw-handoff/SKILL.md)

## Goal

Give a fresh chat one safe next step from an existing handoff. The caller reads the checkpoint, verifies authorization and gathers current facts within the approved boundary. A local stateless MCP tool compares those facts and identifies one action or one blocker. The user keeps control of the gates.

The first standalone `go` followed the slice 3 rewrite and approved read-only research. The second followed the research report and approved planning and saving this file. Neither approved execution. No approval carries over from slices 1 or 2. The local MCP tool was unavailable, so the parent followed [rpbw-plus](../../skills/rpbw-plus/SKILL.md) and [the Enhanced workflow](../../workflows/enhanced.ts) directly. No product clarification was added. Decisions below are proposed for review with this revision.

### Original request

Line wrapping normalized. The approval record above is separate from the request.

> Begin v2.0 slice 3 of rb15297/prompt-engineer-workflow: Resume from a handoff (rpbw_resume).
>
> Use the latest master branch. PR #4 was merged at 37e27ac, completing slices 1 and 2, including security remediation.
>
> Read:
> - docs/roadmap/v2.0-adaptive-workflows.md
> - docs/pr/2026-12-15-repeatable-workflow-comparison.md
> - docs/pr/2026-12-15-opt-in-profile-selection.md
> - docs/plans/2026-12-15-opt-in-profile-selection.md
> - skills/rpbw-handoff/SKILL.md
>
> Follow the RPBW+ Enhanced workflow.
>
> If the local MCP tool is unavailable, disclose that and follow skills/rpbw-plus/SKILL.md directly.
>
> OBJECTIVE
>
> Implement the smallest independently testable increment of a reliable resume-from-handoff workflow that allows a fresh chat or agent to continue previously approved work safely and accurately.
>
> REQUIREMENTS
>
> - Reuse the existing handoff skill and conventions.
> - Preserve the originally selected workflow profile.
> - Never automatically reclassify a resumed workflow.
> - Preserve unresolved Auto selections and clarifications.
> - Reconcile branch, commit SHA, working changes, plan revision, completed tasks, approvals, verification evidence and outstanding reviews.
> - Identify stale evidence and material discrepancies.
> - Return one clear next action or a specific blocker.
> - Never infer approvals from missing information.
> - Never treat a pre-Gate 2 checkpoint as execution approval.
> - Require fresh approval when scope, decisions or authorization have materially changed.
> - Preserve existing Standard, Enhanced and Auto behavior, all approval gates and backward compatibility.
> - Keep the server local and stateless.
> - Preserve existing security protections.
>
> DESIGN DECISIONS
>
> Evaluate and provide recommendations for:
>
> 1. The rpbw_resume MCP interface and chat invocation.
> 2. Supplying handoff content versus file references.
> 3. Responsibility for repository inspection between Cursor and the MCP server.
> 4. Structured response schemas and versioning.
> 5. Missing, conflicting, incomplete or stale evidence.
> 6. Legacy handoffs without a recorded profile.
> 7. Approval preservation and invalidation rules.
> 8. Secure handling of untrusted handoff content.
> 9. Resume behavior before and after each approval gate.
>
> VALIDATION
>
> Preserve the existing regression suite and establish the current baseline before implementation.
>
> The previous accepted baseline included:
> - 72 passing tests on Linux with Node 22 and 24.
> - Successful Windows and Ubuntu CI.
> - 36/36 matching historical workflow comparisons.
> - Successful v1.1 invoice comparison.
> - Zero known npm audit vulnerabilities.
>
> Add dedicated coverage for:
>
> - A pre-plan pause.
> - A valid mid-execution checkpoint.
> - A changed plan or scope.
> - A different branch or revision.
> - Uncommitted working changes.
> - Missing or stale verification evidence.
> - Pending task reviews.
> - A legacy checkpoint without a profile.
> - An unresolved Auto selection.
> - Conflicting or missing approvals.
> - Malformed or untrusted handoff content.
>
> Keep automated MCP verification separate from observed Cursor behavior. Live Cursor validation remains outstanding from slice 2.
>
> Include a security scan and remediation of confirmed in-scope issues before acceptance.
>
> OUT OF SCOPE
>
> - Slice 4: review_plan.
> - Slice 5: review_implementation.
> - Slice 6: debug_workflow.
> - Additional workflow profiles.
> - Persistent server-side approval state.
> - Unrelated architectural changes.
> - Version bumps and releases.
>
> WORKFLOW AND APPROVALS
>
> Present the proposed scope, identify outstanding design decisions, provide recommendations and show the rewritten prompt.
>
> Stop at Gate 0 before research.
>
> Require separate, fresh, standalone yes or go approval for each gate:
>
> Gate 0 — Read-only research.
> Gate 1 — Planning and saving the Enhanced plan.
> Gate 2 — Implementation and verification.
>
> Do not inherit approvals from previous slices.
>
> After Gate 2 approval, use a separate implementation branch named codex/v2.0-resume-workflow.
>
> Follow all Enhanced requirement tracking, baseline verification, failure recovery, ordered task reviews and independent final acceptance requirements.
>
> Save the acceptance summary and update the relevant documentation before declaring completion.
>
> Do not push, create a pull request, merge, publish or release without separate explicit approval.
>
> Do not begin slice 4 automatically.

## Acceptance criteria

Each row quotes or identifies one obligation above. S, B, F, H, P, N, A, D and V refer to the checks below. Record the exact revision or staged tree, command, outcome and evidence after each check. A checkbox cannot substantiate a result. Record affected rows again when evidence changes.

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | Use the latest master branch | T1 | S verify master, merge and local tree | Passed | S · 37e27ac, five references in Research context, clean clone before plan |
| R02 | Read the five named files | T1 | S inspect research references and baseline | Passed | S · 37e27ac, five references in Research context, clean clone before plan |
| R03 | If the local MCP tool is unavailable, disclose that and follow skills/rpbw-plus/SKILL.md directly | T1 | V compare skills with the gate transcript | Passed | Transcript · disclosed skill fallback, scope, nine recommendations, rewrite and first go before Phase 1 |
| R04 | Present the proposed scope | T1 | V inspect pre-research response | Passed | Transcript · disclosed skill fallback, scope, nine recommendations, rewrite and first go before Phase 1 |
| R05 | identify outstanding design decisions | T1 | V verify all nine were raised | Passed | Transcript · disclosed skill fallback, scope, nine recommendations, rewrite and first go before Phase 1 |
| R06 | provide recommendations | T1 | V compare Gate 1 findings with D1–D9 | Passed | Transcript · disclosed skill fallback, scope, nine recommendations, rewrite and first go before Phase 1 |
| R07 | show the rewritten prompt | T1 | V confirm rewrite preceded Gate 0 | Passed | Transcript · disclosed skill fallback, scope, nine recommendations, rewrite and first go before Phase 1 |
| R08 | Stop at Gate 0 before research | T1 | S first standalone go before research | Passed | Transcript · disclosed skill fallback, scope, nine recommendations, rewrite and first go before Phase 1 |
| R09 | Gate 1 — Planning and saving the Enhanced plan | T1 | S separate second go before checkout and plan | Passed | Second standalone go after report, before local clone and plan |
| R10 | Gate 2 — Implementation and verification | T1 | S fresh third reply tied to plan hash before setup | Passed | S · third go approved revision 1, digest matched before switch at 37e27ac |
| R11 | Do not inherit approvals from previous slices | T1 | S verify slice-specific transcript | Passed | S · third go approved revision 1, digest matched before switch at 37e27ac |
| R12 | codex/v2.0-resume-workflow | T1 | S confirm local branch created only after Gate 2 | Passed | S · third go approved revision 1, digest matched before switch at 37e27ac |
| R13 | establish the current baseline before implementation | T1 | B F H P N A record untouched start before code edits | Passed | T1 · B F H P N A D recorded, original lint failure retained below |
| R14 | smallest independently testable increment | T2 | F standalone deterministic resolver and compiled MCP call | Passed | T2 · 378125d · pure resolver and SDK call |
| R15 | Reuse the existing handoff skill and conventions | T3 | F D retain both tables, short Standard note and opt-in saving | Passed | T3 · 9e9d5cf · handoff conventions and legacy skill tests |
| R16 | Preserve the originally selected workflow profile | T2 | F resume each profile even on opposite selection cues | Passed | T2 · 378125d · mid-execution profiles |
| R17 | Never automatically reclassify | T2 | F D no selector call or defaulting | Passed | T2 · 378125d · legacy and Auto, selector-free diff |
| R18 | An unresolved Auto selection | T2 | F pending choice only, bare yes or go cannot settle it | Passed | T2 · 378125d · pending Auto case |
| R19 | Preserve unresolved Auto selections and clarifications | T3 | F exact question, raw inputs and separate clarifications survive reissue | Passed | T3 · 9e9d5cf · Auto input, clarification and exact question guidance |
| R20 | A pre-plan pause | T2 | F no plan before and after each of Gates 0 and 1 | Passed | T2 · 378125d · gate and pre-plan pause |
| R21 | A valid mid-execution checkpoint | T2 | F verified T1 resumes T2 with all gates intact | Passed | T2 · 378125d · valid T1 to T2 |
| R22 | Reconcile branch | T2 | F changed branch blocks even with same SHA | Passed | T2 · 378125d · branch differs at same SHA |
| R23 | commit SHA | T2 | F changed HEAD on same branch requires reconciliation | Passed | T2 · 378125d · HEAD differs |
| R24 | Uncommitted working changes | T2 | F recorded dirty state, new staged, unstaged and untracked changes | Passed | T2 · 378125d · three dirty categories at same SHA |
| R25 | plan revision | T2 | F compare approved, recorded and current plan, allow progress only | Passed | T2 · 378125d · plan digest and progress comparison |
| R26 | completed tasks | T2 | F compare plan order, task IDs and boxes, reject skips | Passed | T2 · 378125d · task order and checked state |
| R27 | approvals | T2 | F verify contiguous replies and gate context | Passed | T2 · 378125d · independent gate observations |
| R28 | Missing or stale verification evidence | T2 | F missing check resumes verification | Passed | T2 · 378125d · ordered missing checks |
| R29 | Identify stale evidence | T2 | F stale revision or changed content at same path invalidates results | Passed | T2 · 378125d · dirty content freshness |
| R30 | Pending task reviews | T2 | F pending spec precedes quality, stale quality repeats | Passed | T2 · 378125d · spec then quality |
| R31 | material discrepancies | T2 | F D report conflicts before edits and preserve local changes | Passed | T2 · 378125d · branch, digest, dirty and approval blockers |
| R32 | one clear next action | T2 | F one typed action for each ready outcome | Passed | T2 · 378125d · single v1 action |
| R33 | a specific blocker | T2 | F highest priority reason with affected gate or task | Passed | T2 · 378125d · specific typed blocker |
| R34 | Never infer approvals from missing information | T2 | F absent approval proof cannot advance | Passed | T2 · 378125d · absent corroboration |
| R35 | Conflicting or missing approvals | T2 | F contradictory claims, reused replies and out-of-order gates | Passed | T2 · 378125d · missing, contradictory and reused approvals |
| R36 | Never treat a pre-Gate 2 checkpoint as execution approval | T2 | F pre-execution phase plus asserted Gate 2 cannot execute | Passed | T2 · 378125d · phase conflict |
| R37 | A changed plan or scope | T2 | F changed scope requires fresh approval at affected gate | Passed | T2 · 378125d · plan digest and changed scope |
| R38 | decisions ... materially changed | T2 | F new tradeoff or unresolved decision prevents Gate 2 and execution | Passed | T2 · 378125d · open decisions block execution |
| R39 | authorization ... materially changed | T2 | F revoked or uncertain authority invalidates dependent gates | Passed | T2 · 378125d · revoked gate |
| R40 | A legacy checkpoint without a profile | T2 | F approved plan, explicit choice, ambiguous invocation and conflict | Passed | T2 · 378125d · legacy resolution and profile conflict |
| R41 | Preserve existing Standard | T2 | F P both aliases, omitted profile, no Enhanced-only obligations | Passed | T2 · 378125d · Standard parity |
| R42 | Enhanced | T2 | F P retain evidence, recovery and independent acceptance | Passed | T2 · 378125d · Enhanced parity and acceptance |
| R43 | Auto behavior | T2 | F existing selection, ambiguity and override suite | Passed | T2 · 378125d · existing Auto suite |
| R44 | all approval gates | T2 | F before and after each gate, clarification grants none | Passed | T2 · 378125d · phase and gate boundaries |
| R45 | backward compatibility | T4 | D compare four existing definitions, parity hashes, package files and versions | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · four SDK definitions equal, parity hashes and exact package paths |
| R46 | Keep the server local | T2 | D no new file reads, subprocesses or network | Passed | T2 · 378125d · pure module and registration inspection |
| R47 | stateless | T2 | F repeat calls across conflicting inputs and fresh clients | Passed | T2 · 378125d · interleaved and fresh SDK clients |
| R48 | Preserve existing security protections | T4 | F A D file loader, installer, schemas and prior regressions | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · loader and installer protections preserved, A and F |
| R49 | Malformed or untrusted handoff content | T2 | F oversized, conflicting, injected and malformed data, subsequent recovery | Passed | T2 · 378125d · strict schema, size and injection rejection |
| R50 | MCP interface and chat invocation | T3 | F D literal shortcut, natural language and unchanged plain RPBW | Passed | T3 · 9e9d5cf · literal, natural and manual routing |
| R51 | Supplying handoff content versus file references | T3 | F D caller resolves authorized references only | Passed | T3 · 9e9d5cf · authorized workspace references outside server |
| R52 | Responsibility for repository inspection | T3 | F D no Git before Gate 0, caller verifies facts | Passed | T3 · 9e9d5cf · Gate 0 before inspection |
| R53 | Structured response schemas and versioning | T2 | F listTools, v1 output, validated trailer equality | Passed | T2 · 378125d · v1 SDK schemas and trailer equality |
| R54 | Missing, conflicting, incomplete or stale evidence | T2 | F distinguish invalid input, unknown facts, stale proof and failed checks | Passed | T2 · 378125d · missing, stale, failed and conflicting observations |
| R55 | Approval preservation and invalidation rules | T2 | F unchanged authorization versus material drift | Passed | T2 · 378125d · preserved progress-only plan, revoked gate |
| R56 | Secure handling of untrusted handoff content | T3 | F D no embedded instruction, command or path grants authority | Passed | T3 · 9e9d5cf · untrusted content guidance and provenance |
| R57 | Resume behavior before and after each approval gate | T2 | F ordered decision table including end of execution | Passed | T2 · 378125d · pre-plan, planning, execution and acceptance cases |
| R58 | Preserve the existing regression suite | T4 | B F all baseline cases plus new tests with no weaker assertions | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · 88 total, including all 72 baseline tests, existing assertions preserved |
| R59 | 72 passing tests on Linux with Node 22 and 24 | T4 | B clean baseline and candidate on both versions | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · 72/72 base and final suite on each Linux runtime |
| R60 | Successful Windows and Ubuntu CI | T4 | V record exact-SHA matrix evidence and any candidate gaps | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · base CI 49706884459 all four passed, candidate CI outstanding |
| R61 | 36/36 matching historical workflow comparisons | T4 | P both reports identical, comparisons unchanged | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · 36/36 twice and identical records against untouched base |
| R62 | Successful v1.1 invoice comparison | T4 | H both invoice and control match expectations | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · invoice and control passed against d622157 |
| R63 | Zero known npm audit vulnerabilities | T4 | A installed and lockfile audit including dev | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · installed-tree and lockfile audits report zero |
| R64 | Keep automated MCP verification separate from observed Cursor behavior | T4 | V separate records, no inferred live success | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · stdio validation recorded, live Cursor outstanding |
| R65 | Include a security scan | T4 | A audit, source, secret and trust-boundary review | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · audit, ESLint security and regex scan, detect-secrets and review |
| R66 | remediation of confirmed in-scope issues before acceptance | T4 | A V findings resolved and checks repeated | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · zero lint errors after equivalent regex changes, no confirmed unresolved security issues |
| R67 | review_plan | T4 | D exclude slice 4 | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · review_plan absent |
| R68 | review_implementation | T4 | D exclude slice 5 | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · review_implementation absent |
| R69 | debug_workflow | T4 | D exclude slice 6 | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · debug_workflow absent |
| R70 | Additional workflow profiles | T4 | D keep two profiles and opt-in Auto | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · profile and Auto contracts preserved |
| R71 | Persistent server-side approval state | T4 | D no stores or caches | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · pure reconciliation and no approval store |
| R72 | Unrelated architectural changes | T4 | D inspect full diff and new files | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · reviewed complete diff and scope |
| R73 | Version bumps | T4 | D package, lock and server stay at 1.3.0 | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · server, manifest and lock 1.3.0 |
| R74 | Enhanced requirement tracking | T1–T4 | V all rows updated with current evidence | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · register mapped to checks and evidence |
| R75 | failure recovery | T1–T4 | V inspect failures, reruns and two-attempt stop | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · failure, remediation and reruns recorded |
| R76 | ordered task reviews | T1–T4 | V checks then spec then quality before each checkbox | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · ordered reviews complete after checks |
| R77 | independent final acceptance | T4 | V fresh reviewer after final reruns, compare original request to diff | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · fresh independent review passed |
| R78 | update the relevant documentation | T3 | D F verify README, examples, upgrade and handoff guidance | Passed | T3 · 9e9d5cf · README and skills reviewed |
| R79 | Save the acceptance summary | T4 | V read back dated local summary after independent acceptance | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · summary saved and read back |
| R80 | Do not push | T4 | D verify action history | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · local commands and origin checked |
| R81 | create a pull request | T4 | D verify no external PR | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · local delivery |
| R82 | merge | T4 | D verify no merge | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · local branch history |
| R83 | publish | T4 | D verify no publication | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · dry-run package previews only |
| R84 | release | T4 | D verify no release | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · version and remote unchanged |
| R85 | Do not begin slice 4 automatically | T4 | D V stop at slice 3 acceptance | Passed | T4 · e37e82060b4ef443b9d5152f234603d9c1cef412 · slice 3 scope and acceptance |

### Verification commands

Phase 3 only. Use Bash and keep logs outside checkouts. Enable fail-fast behavior and capture exit codes, versions and concise results even on failure. Recheck the following setup facts at acceptance without creating the branch again.

**S · Authorization and provenance.** Compare the three distinct gate replies with their preceding requests. Compare the saved plan hash against the digest supplied in chat before its first progress update. Preserve that exact copy outside the checkout, then use it to distinguish evidence updates from material edits. Verify master still matches the researched revision, the branch name is unused and the plan is the sole initial change. Stop on unexpected differences.

```bash
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"
PLAN=docs/plans/2026-12-15-resume-workflow.md
BASE=37e27ac159f46788a1a222fbad5d60f0ca458caf
PIN=e6bb6686ccc8fd0ae004160fa8f05096805007e8
OLD=d62215778e01f49292eb4d779dbd2f017820e8f8
BRANCH=codex/v2.0-resume-workflow
git ls-remote origin refs/heads/master "refs/heads/$BRANCH"
git status --short --branch --untracked-files=all
git diff
git diff --cached
git log -4 --oneline
test "$(git rev-parse HEAD)" = "$BASE"
sha256sum "$PLAN"
# After the manual gate, digest and status checks above
W=$(mktemp -d)
cp "$PLAN" "$W/approved.md"
export npm_config_cache="$W/npm-cache"
git switch -c "$BRANCH" "$BASE"
git worktree add --detach "$W/v11" "$OLD"
git worktree add --detach "$W/v13" "$PIN"
git worktree add --detach "$W/base" "$BASE"
C="$W/base"
```

**B · Clean baseline and clean candidate.** Use separate clean trees for Node 22 and 24. Select each runtime by PATH and verify it before running. If necessary provision Node 22 under the scratch directory via `npm install --prefix "$W/node22" --no-save node@22` and prepend its `node_modules/.bin` in a subshell. On Node 24 build both pinned trees with `npm ci && npm run build` in each and run `npm test` in v1.3. Use the Node 24 tree for historical comparisons. Use `git worktree add --detach "$W/node22-$REV" "$REV"` for the other runtime where REV is the full tested commit. For each test tree set C to its absolute path.

```bash
(
  cd "$C"
  node --version
  npm --version
  REV=$(git rev-parse HEAD)
  test -z "$(git status --porcelain --untracked-files=all)"
  npm ci
  npm run build
  npm test
  npm pack --dry-run --json > "$W/$REV-$(node -v)-pack.json"
  git diff --check
  test -z "$(git status --porcelain --untracked-files=all)"
)
```

Require the 72 original Linux tests on both runtimes and all added cases on the candidate. Compare exact package paths. Expect the 18 existing paths plus only `dist/workflows/resume.js` and its map. Keep installer, four skills and license. No tests, scratch files or approval data in the package.

**F · Task and contract checks.** Run in the applicable tree after each task and again on the clean final candidate. In T1 use the clean base. Install dependencies in the implementation checkout after the untouched baseline. From T2 onward include the new suite explicitly. Exercise the compiled server over stdio through the SDK after listing tools.

```bash
npm run build
node --import tsx --test tests/mcp-stdio.test.ts tests/repo-root.test.ts tests/workflow-parity.test.ts tests/pack-format.test.ts tests/rules-loader.test.ts tests/profile-selection.test.ts
# From T2 onward
node --import tsx --test tests/resume.test.ts
node_modules/.bin/tsc --strict --noEmit --skipLibCheck --target es2022 --module nodenext --allowImportingTsExtensions tests/resume.test.ts tests/mcp-stdio.test.ts tests/repo-root.test.ts
npm test
```

**H, P, N · Historical comparisons and negative control.** Run from the untouched base and again from the clean candidate on Node 24. Rebuild both historical entries for the final pass. Preserve the absolute paths, compare both sets of full records, and require the named negative control to be selected and pass.

```bash
(
  cd "$C"
  REV=$(git rev-parse HEAD)
  ENTRY="$C/dist/index.js"
  node --import tsx tests/compare-invoice.ts "$W/v11/dist/index.js" "$ENTRY" > "$W/$REV-invoice.json"
  for n in 1 2; do
    node --import tsx tests/compare-workflows.ts "$W/v13/dist/index.js" "$ENTRY" > "$W/$REV-$n.json"
  done
  cmp "$W/$REV-1.json" "$W/$REV-2.json"
  node -e 'const a=require("node:assert/strict"),r=require(process.argv[1])
    a.equal(r.baseline.sha,process.argv[2])
    a.equal(r.candidate.sha,process.argv[3])
    a.equal(r.comparisons.length,36)
    a.deepEqual(r.failures,[])
    a.deepEqual(r.comparisons,require(process.argv[4]).comparisons)' \
    "$W/$REV-1.json" "$PIN" "$REV" "$W/$BASE-1.json"
  node --import tsx --test --test-name-pattern="detects missing Gate 2" tests/workflow-comparison.test.ts
)
```

**A · Security.** On both the clean baseline and candidate run the following in C. Keep scan tooling isolated from project dependencies. Record scanner versions, configuration and reviewed hits. Use the repository's installed TypeScript parser via a scratch ESLint configuration if needed, or install the TypeScript ESLint parser with the listed tooling as below. Never upload source, secrets or checkpoints. npm audit uses public dependency metadata.

```bash
npm audit --audit=true --include=dev --json
npm audit --audit=true --include=dev --package-lock-only --json
# Once in scratch before scanning
npm install --prefix "$W/scan" --no-save eslint@9 @typescript-eslint/parser@8 eslint-plugin-security eslint-plugin-regexp
python3 -m venv "$W/secret-scan"
"$W/secret-scan/bin/python" -m pip install detect-secrets
# Run for each revision from its root
"$W/scan/node_modules/.bin/eslint" --no-config-lookup --config "$W/scan/security.cjs" index.ts workflows/*.ts tests/*.ts
"$W/secret-scan/bin/detect-secrets" scan --no-verify > "$W/$(git rev-parse HEAD)-secrets.json"
```

Create the temporary `$W/scan/security.cjs` only during Phase 3 using this flat configuration.

```js
const security = require("eslint-plugin-security")
const regexp = require("eslint-plugin-regexp")
module.exports = [{
  files: ["**/*.ts"],
  languageOptions: { parser: require("@typescript-eslint/parser") },
  plugins: { security, regexp },
  rules: { ...security.configs.recommended.rules, ...regexp.configs["flat/recommended"].rules }
}]
```

Inspect all results including warnings, any ignored sources, false positives and prior findings. Trace each untrusted field through validation, reconciliation, rendering and errors. Review limits, prototype keys, prompt injection, accidental disclosure, resource consumption and the absence of new I/O. Repair confirmed in-scope problems before acceptance and add regression tests. Escalate material changes or unresolved findings. No automatic audit fix or weakening of protections.

**D · Scope and compatibility.** Inspect parent status, staged and unstaged changes, new files, commands and local history. In the parent, compare the complete candidate commit to BASE, then separately verify the plan and final summary. Include the two newly added source and test files in review even before staging.

```bash
git status --short --branch --untracked-files=all
git diff --check
git diff --cached --check
git diff --check "$BASE" HEAD
git diff --name-status "$BASE" HEAD
git diff --exit-code "$BASE" HEAD -- workflows/shared.ts workflows/standard.ts workflows/enhanced.ts workflows/profile-selection.ts package.json package-lock.json tsconfig.json scripts .github tests/fixtures tests/workflow-parity.test.ts tests/workflow-cases.ts tests/workflow-comparison.ts tests/workflow-comparison.test.ts tests/compare-workflows.ts tests/compare-invoice.ts
```

Use the SDK setup from `tests/mcp-stdio.test.ts` in the candidate root to list both compiled servers and compare all four prior definitions by name. Require one addition only.

```bash
node --input-type=module - "$W/base/dist/index.js" "$C/dist/index.js" <<'JS'
import assert from "node:assert/strict"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
async function list(entry) {
  const client = new Client({name:"compat",version:"1"})
  try {
    await client.connect(new StdioClientTransport({command:process.execPath,args:[entry]}))
    return (await client.listTools()).tools
  } finally { await client.close() }
}
const before = await list(process.argv[2])
const after = await list(process.argv[3])
assert.equal(before.length,4)
assert.equal(after.length,5)
for (const t of before) assert.deepEqual(after.find(x=>x.name===t.name),t)
assert.ok(after.some(t=>t.name==="rpbw_resume"))
JS
```

**V · Reviews and environment.** Record OS, runtime, SHA, command outcomes, skip counts, review order and remediation. Inspect available exact-SHA jobs for Ubuntu and Windows × Node 22 and 24, including Windows installer checks. Without separately authorized remote work, report missing candidate CI as unverified release evidence. Keep any observed Cursor trials in a separate record with model, exact invocation, stop, edits and checks. No live trial means no claim about editor behavior. The local acceptance criteria require actual MCP verification. Prior CI cannot qualify a different revision.

Before acceptance repeat B, F, H, P, N, A and D and recheck S provenance. Apply the review sequence in Tasks. Missing required local evidence, omissions or unresolved findings block the summary and completion.

## Research context

The starting revision is [37e27ac159f46788a1a222fbad5d60f0ca458caf](https://github.com/rb15297/prompt-engineer-workflow/commit/37e27ac159f46788a1a222fbad5d60f0ca458caf), the merge of PR #4. The two commits beyond security candidate `773804c` changed only the slice 2 plan and summary. Both pinned revisions are ancestors. Phase 1 used the GitHub connector, direct read-only checks and independent reviews of authorization and MCP compatibility. Phase 2 obtained a clean local master checkout to save this plan. Only test fixtures contain project rule files.

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| Workspace | `git --no-optional-locks status -sb` | No checkout during Phase 1 | Resolved by fresh checkout after Gate 1 |
| 37e27ac | `git ls-remote https://github.com/rb15297/prompt-engineer-workflow.git refs/heads/master refs/heads/codex/v2.0-resume-workflow` | Master confirmed twice, target branch absent | No remote writes |
| 37e27ac | GitHub PR #4, comparisons to 773804c, e6bb668 and d622157 | Correct merge, security fixes retained, pins verified | None |
| 37e27ac | `node --version` and manifest, lock and server inspection | Linux x86_64, Node 24.22.3, application 1.3.0, SDK 1.32.2, Zod 4.6.7 | Only Node 24 found locally |
| 37e27ac | `node --input-type=module-typescript --check` then parser below | All 18 TypeScript files parsed | Initial stdin invocation treated imports as CommonJS. Corrected parser checks syntax only |
| 37e27ac | [CI run 49706884459](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49706884459) and four job logs | Ubuntu 72/72 twice, Windows 71 passed and one expected Unix symlink skip twice. Installer passed twice. Each install reported zero vulnerabilities | Ubuntu Node 22.23.5 and 24.22.3, Windows 22.23.5 and 24.23.0. No cross-revision commands in CI |
| 773804c | [Prior security and comparison evidence](2026-12-15-opt-in-profile-selection.md#security-follow-up) | Both invoice cases, 36/36 twice, 18 package files, two clean audits | Historical evidence only |
| 37e27ac | `git status --short --branch`, `git rev-parse HEAD`, `git log -4 --oneline`, `git diff --stat`, `git diff --cached --stat` | Clean master on clone before this file | No implementation branch created |
| 37e27ac | Local B, F, H, P, N, A and compiled D | not run | Install, build, tests, scans and prepack write files. Comparisons require clean compiled worktrees. Run deferred checks before implementation edits |
| Candidate | B, F, H, P, N, A, D and V | not run | Awaiting Gate 2. No candidate, CI or live Cursor trial |
| 37e27ac | Deferred B F H P N A D after Gate 2 | Completed before product edits, see T1 below | Existing regex lint exit 1. Two equivalent spellings verified independently for T2. |

Successful parser for each retrieved source on stdin

```bash
node --experimental-vm-modules -e 'new (require("node:vm").SourceTextModule)(require("node:module").stripTypeScriptTypes(require("node:fs").readFileSync(0,"utf8")))'
```

### Reference implementations

| Layer | Reference | Pattern and constraint |
| --- | --- | --- |
| Scope | [Roadmap](../roadmap/v2.0-adaptive-workflows.md) and [slice 1 acceptance](../pr/2026-12-15-repeatable-workflow-comparison.md) | Keep the local tool independently testable. The historical stale-handoff case checks emitted guidance, so the new resolver needs separate tests. |
| Approval evidence | [Slice 2 plan](2026-12-15-opt-in-profile-selection.md) and [summary](../pr/2026-12-15-opt-in-profile-selection.md) | Retain the approved digest and distinguish evidence updates. The [slice 2 checkpoint](../handoffs/2026-12-15-v2.0-profile-selection.md) contains passing prior-slice checks and zero current approvals. |
| Chat | [Handoff](../../skills/rpbw-handoff/SKILL.md), [RPBW](../../skills/rpbw/SKILL.md), [RPBW+](../../skills/rpbw-plus/SKILL.md) | Preserve the note and two-table formats. Plain RPBW followed by whitespace selects Standard. Older v1.2 calls could mean Enhanced. |
| Gates | [Shared](../../workflows/shared.ts), [Standard](../../workflows/standard.ts), [Enhanced](../../workflows/enhanced.ts) | Preserve distinct standalone approvals, ordered reviews and the Enhanced evidence and recovery rules. Do not modify the prompt templates. |
| Resolution | [Profile selection](../../workflows/profile-selection.ts) | Mirror the small pure function and explicit result alternatives. Never call the selector on resume. |
| Transport | [Server](../../index.ts) | Reuse createServer, registerTool, buildDelegationPack, packResult and toolError. Existing toolInput strips unknown arguments. Use strict validation for the new tool alone. |
| Contracts | [Stdio](../../tests/mcp-stdio.test.ts), [skill tests](../../tests/repo-root.test.ts) | Assert exact inventory, SDK validation, framing and error recovery. The current tests assume four tools and that every tool except simple rewrite accepts paths. |
| Comparison | [Parity](../../tests/workflow-parity.test.ts), [CLI](../../tests/compare-workflows.ts) | Preserve hashes and clean checkout requirements. Never add the fifth tool to the historical comparison matrix. |
| Distribution | [Manifest](../../package.json), [installer](../../scripts/install-skills.ps1) | Imported modules in dist/workflows are included. Installer preserves customized copies. Document the manual skill update. |

## Architecture

```mermaid
flowchart TD
  A["Requested checkpoint or pasted note"] --> B["Caller extracts claims as data"]
  B --> C{"Profile, clarification and Gate 0 settled?"}
  C -->|No| D["Use available facts only"]
  C -->|Yes| E["Caller inspects Git, plan and evidence within authority"]
  D --> F["rpbw_resume validates bounded facts"]
  E --> F
  F -->|Malformed| G["Tool error"]
  F -->|Valid| H["Compare claims with independent observations"]
  H --> I{"Safe next action established?"}
  I -->|No| J["One specific blocker"]
  I -->|Yes| K["One gate, question, task, check or review"]
  J --> L["Caller reports and stops"]
  K --> M["Caller follows existing profile and gates"]
```

### Input and trust boundary

Keep the existing Markdown as the human artifact. Accept pasted content or a user-identified local checkpoint in chat. The skill reads the requested artifact as data, validates any needed reference against the intended workspace and avoids following embedded links or commands. Never follow traversal, symbolic links or remote references automatically. Ask for pasted content if the file cannot be safely identified. Before a pending profile, clarification or Gate 0 is settled, use only already available context and the requested checkpoint. No repository discovery. A pre-gate call needs no checkout.

The MCP input is a projection of facts. Do not add a general Markdown parser, a second handoff file, a raw shell command field or a server file path. The caller retains the exact text, question, raw prompt, language, root, complete targets if known, and separate clarifications. Reconstructing approval evidence from a handoff sentence alone is forbidden. The tool cannot authenticate an agent or a transcript. A dishonest caller can misstate facts. Document this limit.

Use the following closed v1 object contract. Optional evidence may be absent. Missing facts mean unknown, never clean, passed, approved or complete. Treat invalid types, extra fields, duplicate IDs and over-limit values as errors. Represent valid but inconsistent accounts as blockers.

| Input | Meaning |
| --- | --- |
| `version: 1`, `language`, `checkpoint`, optional `current` | No top-level profile selector, project root or target paths. Use a nonblank single-line language label up to 64 safe characters. |
| `checkpoint.profile`, `checkpoint.phase`, `checkpoint.clarification` | Profile is standard, enhanced, pending or unknown. Phase is rewrite, research, planning or execution. Clarification is pending, clear or unknown. Retain the question in the caller. |
| `checkpoint.gates`, `current.gates` | Objects keyed by gate0, gate1 and gate2. Claims are approved, pending or unknown. Independent observations are verified, pending, unknown, conflicting or revoked. Each verified gate requires a distinct original user-message reference and the exact standalone reply. Bind Gate 2 to the approved plan revision. |
| `checkpoint.repo`, `current.repo` | Compare branch, full HEAD and three separate staged, unstaged and untracked fingerprints. Each category is clean, unknown or a SHA-256 digest of the relevant path, status and content information. Use the same comparison basis on both sides. |
| `checkpoint.plan`, `current.plan` | Record none, draft, saved or unknown and the revision when available. Current facts include the approved revision, the independently compared checkpoint digest for a distinct third revision, comparison (same, progress only, material or unknown), open decisions (yes, no or unknown), and ordered task IDs with checkbox states. |
| `current.profile`, `current.research`, `current.change` | Corroborated profile or unknown, research incomplete, complete or unknown, and earliest affected gate for a material change (gate0, gate1, gate2, none or unknown). Unresolved scope blocks progression. |
| `checkpoint.completed`, `checkpoint.tasks`, `current.tasks` | Compare recorded completed IDs with the ordered plan and current evidence. Task records contain ID, work state (pending, in progress, implemented or unknown), required checks, spec review and quality review. A pending task can only start after all prior tasks qualify. |
| `current.acceptance`, `checkpoint.blocker`, `current.blocker` | Final rerun, Enhanced independent review and summary states. Explicit blockers cover failed checks, failed reviews, unresolved discrepancies or unknown context. Honor recorded blockers until independently reconciled. Use the retry_limit blocker for an exhausted two-attempt recovery and wait for the user to resolve it before resuming from updated workflow facts. |

Use fixed spec and quality keys for the two reviews. Each required check or review has a run ID, state (passed, failed, pending or unknown) and tested revision with relevant working fingerprints for a pass. Each review references the run IDs of its prerequisites. A rerun at the same snapshot requires fresh dependent proof. The caller derives the required list from the approved plan and marks missing proof explicitly. A missing list cannot mean all passed. Preserve recorded checks and pending reviews when comparing to actual evidence. Never upgrade a claim without corroboration. Verify earlier task proof at its recorded revision and compare relevant changes since then. A prior task may retain proof across later commits only when the caller independently establishes that the relevant inputs are unchanged. Unverified relevance means stale. Require final reruns against the current candidate. Exclude routine evidence-only updates from relevance only after inspecting the diff.

For older notes without fingerprints, let the caller compare the original diff and current content where available. If the dirty state cannot be established, return a reconciliation blocker. Never invent an empty snapshot. Before a plan exists, an absent plan is expected. A checkpoint written before Gate 0 can have no prior repository snapshot. After verified research approval the caller may establish that initial snapshot without treating it as proof of previous work.

Use fixed field names and enums. Limit each list to 100 entries, each identifier to 64 ASCII letters, digits, underscores, periods or hyphens, and branches to 255 characters without controls. Use full 40 or 64 hex Git IDs, or 64 hex content digests for plan identity. Resolve abbreviated references in the caller when authorized. Bound the serialized normalized request to 128 KiB. Never truncate evidence to fit. Keep nesting fixed, avoid arbitrary records and reject unknown keys at each level. Avoid quoting untrusted values in tool-authored directions or errors. Test actual SDK error behavior.

### Output

Use a dedicated v1 output schema with `version`, `workflow: "rpbw_resume"`, `language`, `profile`, `phase`, `status`, `discrepancies` and exactly one `nextAction`. Use fixed discrepancy codes, no executable prose from the checkpoint. A ready action carries a fixed kind and the applicable gate, task or check ID. A blocked action carries one specific reason and affected reference. Do not emit a second recommendation. Keep the final three-line JSON trailer equal to structuredContent. Use ordinary MCP tool errors without a success payload for invalid inputs. Version incompatible changes separately. No existing v3 metadata changes.

Valid mid-task result

```json
{"version":1,"workflow":"rpbw_resume","language":"TypeScript","profile":"enhanced","phase":"execution","status":"ready","discrepancies":[],"nextAction":{"kind":"spec_review","taskId":"T2"}}
```

Missing approval evidence

```json
{"version":1,"workflow":"rpbw_resume","language":"TypeScript","profile":"enhanced","phase":"planning","status":"blocked","discrepancies":["approval_unknown"],"nextAction":{"kind":"blocked","reason":"approval_unknown","gate":2}}
```

## Decisions

| ID | Recommendation | Reason |
| --- | --- | --- |
| D1 | Add only `rpbw_resume`. Route literal `RPBW-RESUME:` and natural resume requests through the handoff skill. | `RPBW Resume …` already invokes Standard. Preserve it. With no artifact ask for one. An absent tool must be disclosed. Retain the existing manual skill route without silently invoking another tool. |
| D2 | Accept normalized checkpoint facts from the caller. Leave file resolution, full notes and original inputs with the caller. | Supports old Markdown and pasted notes without trusting arbitrary prose or adding server file access. |
| D3 | Caller checks the repository after Gate 0 and independently verifies gate context. The server compares the two sets of facts. | The stdio server cannot verify message provenance or inspect a remote user's dirty tree from text. |
| D4 | Use the distinct v1 schema and existing result framing above. | Existing clients check exact v3 fields. Detect availability by tool discovery. |
| D5 | Distinguish malformed input, a blocker, failed evidence and a safely repeatable check. | Missing evidence is never a pass. Failure recovery takes precedence over dependent work. |
| D6 | Resolve a missing profile from a corroborated approved plan or unambiguous explicit invocation. Ask if uncertain. | v1.2 and v1.3 have different defaults. An unresolved Auto request keeps its original question. |
| D7 | Preserve verified authority for unchanged work. Require fresh approval at the earliest affected gate and invalidate dependent approvals. | A checkbox, a prior slice or a copied approval cannot extend authority. A post-approval profile change starts a fresh workflow. |
| D8 | Bounded strict inputs, fixed output actions, no embedded commands or arbitrary file access. | Keep previous file protections intact and limit injection, unintended disclosure and resource use. |
| D9 | Apply the ordered rules below, then stop at the first applicable outcome. | A deterministic action prevents a later task, a suggested next step or a success claim from skipping a gate or review. |

### Decision order and observable outcomes

1. Validate structure. Resolve pending Auto by asking only the saved profile question. A bare yes or go cannot resolve it. Preserve an outstanding product clarification as a clarification only. Never classify a resumed workflow. Conflicting profiles block. Unknown legacy profile requests identification. Do not inspect Git while the profile or Gate 0 is pending.
2. For every gate, require a new standalone yes or go, ignoring only case and surrounding whitespace, in response to that gate in this workflow. Validate ordered replies against the independent record. An explicit pending gate at the proper boundary yields the gate action. Missing, reused, conflicting, revoked or uncorroborated authorization blocks at the earliest affected gate. No later claim can bypass it. The caller must obtain fresh approval for uncertain authority. A pre-execution checkpoint claiming execution is inconsistent. Never promote it on that call.
3. After Gate 0, inspect branch, full HEAD, status, staged and unstaged diffs, untracked content and recent commits. Preserve all local changes. Compare with the recorded snapshot, approved plan and any current evidence. Missing current inspection yields a request for that evidence. An unexpected branch, revision, dirty state or plan mismatch blocks before edits. Explain the discrepancy and reconcile with the user. Do not switch, reset or clean automatically. After reconciliation supply verified updated facts, recheck relevant proof and retain unchanged approvals. Reconciliation itself grants no approval.
4. Classify changes against the original request and actual plan diff. A changed objective reopens Gate 0. Changed planning authority or a new planning scope reopens Gate 1. A material plan revision, changed decision or new tradeoff within authorized planning requires resolution and fresh Gate 2. If the impact is unclear, stop and clarify. A verified progress-only diff can preserve the approved identity despite a different file digest. Never rely on a progress label copied from a handoff.
5. Use the authorized phase below. A pending decision takes precedence over offering Gate 2. A saved plan alone cannot establish gate approval. A missing approved plan during claimed execution is a blocker. Preserve verified replies for earlier gates only. To advance beyond a pending gate, the caller must collect a fresh reply at that gate and use the resulting current workflow state. Never reinterpret the original pre-gate checkpoint as approval.
6. Within execution, compare the complete ordered plan, checkpoint and current task evidence. Block an unexplained skipped task, contradictory completion or failed check or review. Retain recorded failures until a fresh passing run resolves them. Preserve the two-attempt stop through the retry_limit blocker. For an implemented task with missing or stale proof, repeat the first affected check, then spec review, then quality review. A stale prerequisite invalidates dependent reviews. Honor pending reviews even when a checkbox is marked. Mark a task complete only after all three steps. For pending or in-progress work identify the first authorized task. Never execute a recorded free-text next action.
7. Once all tasks qualify, rerun outstanding acceptance commands. Enhanced then requires independent review of current evidence. Standard keeps its shorter requirements. Require the saved summary. If all obligations are verified, report completion and stop without starting other work.

| Verified boundary | One permitted outcome |
| --- | --- |
| Before Gate 0 | Resume the rewrite and present Gate 0 once profile and clarifications are settled |
| After Gate 0, research incomplete | Continue read-only research |
| Research complete, Gate 1 pending | Report findings and present Gate 1 |
| After Gate 1, no plan or draft | Continue planning |
| Saved plan with an open decision | Resolve the first decision |
| Saved plan with decisions resolved, Gate 2 pending | Present Gate 2 and wait |
| After Gate 2, verified unchanged authority | First outstanding authorized task, verification or review |
| Any unresolved inconsistency | One blocker identifying the missing fact or affected gate |

## Open decisions

| Topic | Status | Resolution for this plan |
| --- | --- | --- |
| Product scope and profile recovery | Resolved | D1–D9 define the proposal. There is no new profile, file format or persistent state. |
| Context7 unavailable | Resolved within existing APIs | No Context7 tool was exposed. Use the installed SDK 1.32.2 and Zod 4.6.7. Mirror the repository registration, schema and stdio test patterns. Verify strict object behavior, limits and generated schemas against installed types and runtime during T2. No new production library. If a new integration is needed, reopen the decision before proceeding. If Context7 becomes available use resolve-library-id then query-docs, at most three calls per library batch. |
| Platform and live editor evidence | Resolved | Require the local Linux matrix and automated MCP checks. Record candidate CI and Cursor observations separately. Remote activity needs its own authorization. |

All proposal decisions are resolved. The third standalone go approved this revision.

## Scope boundary

Limit product edits to `index.ts`, new `workflows/resume.ts`, `skills/rpbw-handoff/SKILL.md`, the routing note in `skills/rpbw/SKILL.md` and `README.md`. Test changes belong in new `tests/resume.test.ts`, `tests/mcp-stdio.test.ts` and `tests/repo-root.test.ts`. The exact candidate inventory in `tests/invoice-cases.ts` also includes the new tool. All invoice behavior assertions remain intact. Maintain this plan and the eventual dated local acceptance summary. Preserve the protected paths in D. Keep all four prior registrations, the current loader, both aliases and existing release versions unchanged.

Use local commits on the approved implementation branch to identify a clean candidate, with evidence updates outside the comparison worktree. Keep checks isolated from user work. Escalate any confirmed security issue needing a material expansion of these boundaries before changing additional paths.

## Out of scope

No review_plan, review_implementation, debug_workflow, additional profiles, persistent state, unrelated architecture, new runtime dependencies, version bumps or releases. Do not push, create a PR, merge, publish, trigger remote CI or release without separate explicit approval. No automatic slice 4, checkpoint creation or attempt to perform the resumed project work inside the MCP server.

## Tasks

Phase 3 requires a fresh standalone Gate 2 approval of this revision. The parent gives a fresh implementer each task's full instructions, relevant rows and references inline. Implementers must not read the plan file themselves. The parent owns the register. For each task record the revision, changed files, checks and outcomes, then dispatch a fresh specification-compliance reviewer followed by a separate code-quality reviewer. Check off only after checks and both reviews pass.

- [x] **T1 · Verify the untouched baseline.** Use S to confirm authorization, create the local branch and prepare clean worktrees. Run B, existing F, H, P, N, A and applicable D on the original base. Record results in Research context and the register before implementation edits. Check four existing definitions, versions, 18 package paths, two Linux runtimes, prior CI evidence and historical comparisons. Review the baseline and any existing failures. Only plan evidence changes here.
- [x] **T2 · Implement and test reconciliation.** Add `workflows/resume.ts` and `tests/resume.test.ts`. Register the single new tool in `index.ts` and extend `tests/mcp-stdio.test.ts`. Mirror the references above. Keep validation, a pure decision function and fixed action rendering in the resume module. Use closed objects, finite enums and an explicit single outcome. Example internal pattern follows.

```ts
type Outcome =
  | { status: "ready", nextAction: Action }
  | { status: "blocked", nextAction: Blocker }

// Keep the existing SDK registration and result path.
server.registerTool("rpbw_resume", resumeDefinition, async args =>
  packResult(buildResumeParts(args)))
```

Use the existing error path with safe fixed messages on invalid requests. Test each row in the decision order and all eleven user scenarios. Include recorded dirty work, different bytes at the same paths, routine plan evidence updates, missing plan, an open decision, stale proof with checked boxes, pending quality, duplicated gate references, unrelated slice approvals, pending clarification, final review differences and malicious instructions. Test lengths at and beyond limits, fake payload markers, traversal, control characters, unexpected nested keys and invalid versions. Require error recovery, no rule loading, no state leakage and no automatic execution.

Update exact inventory and symlink launch counts to five. Explicitly identify rule-aware tools in the existing loop and exercise the fifth with its own arguments. Preserve prior alias, input, invalid case and hash assertions. Verify SDK output validation, JSON trailer parity and repeated calls with independent clients. Run F, A and D including contract comparison after building. Record both reviews.

- [x] **T3 · Document and test chat behavior.** Update `skills/rpbw-handoff/SKILL.md`, `skills/rpbw/SKILL.md`, `README.md` and `tests/repo-root.test.ts`. Retain existing outgoing formats, original Auto inputs and clarifications, questions, gate stops and recovery instructions. Describe fact extraction, evidence provenance, partial records, trust limits and manual fallback. Show one complete direct call, one valid resume, one approval blocker and a pending Auto example. Include rebuild, reload and manual comparison of preserved installed skills. Test routing and the skill text independently from observed behavior.

```text
RPBW-RESUME: docs/handoffs/2026-12-15-v2.0-profile-selection.md
Resume from the handoff I pasted above.
RPBW Resume is the heading to rename.
```

The first example is a real pre-Gate 0 checkpoint. The second uses natural-language handoff routing. The third remains a Standard task. Run F, D and the package preview. Complete both reviews.

- [x] **T4 · Verify and accept a clean candidate.** Recheck S against the approved copy. Review the complete diff, intended untracked files and branch history. Create a clean detached candidate from the reviewed local implementation commit.

```bash
REV=$(git rev-parse HEAD)
C="$W/candidate-$REV"
git worktree add --detach "$C" "$REV"
```

Repeat every acceptance command as specified in V, including security remediation verification, both Linux runtimes, comparison records, package contents and all tool definitions. Verify S without replaying initial branch creation. Complete both T4 reviews. Have a fresh independent reviewer start with the original user request and approved decisions and compare every obligation, including possible omissions, against the actual diff, current check results and every row. The review and summary rows remain pending until their respective evidence exists.

After independent acceptance, save `docs/pr/YYYY-MM-DD-resume-workflow.md` using the actual completion date. Explain user benefits, tested revision, security findings and remediation, results, limitations and outstanding release evidence. Read it back, close the evidence rows and verify that only evidence and summary documentation changed after acceptance. Stop at slice 3. Do not create a remote PR.

### Failure recovery

Report each failed check or review immediately and pause dependent work. Compare against the baseline and record regression, existing problem or environment blocker. Never weaken tests or excuse existing issues. Correct only within approved scope. Stop for a material change or unplanned tradeoff. Rerun affected checks and both reviews and require fresh passing evidence. After two unsuccessful attempts on one failure, stop with both attempts, outputs and impact. After any final acceptance fix, repeat affected checks and reviews, all acceptance commands and independent review at the new revision. Missing or stale evidence, omissions and unresolved findings block completion.

### Execution record

Local execution approved. See the evidence below.

**T1 · Untouched baseline** — 15 December 2026. Three standalone go replies followed the respective slice 3 gates. Revision 1 SHA-256 `2daf2c473181ed1560d74cd27c81296b20b931d34234701a1f97ff3d2d75802e` matched before progress updates. Master and local HEAD were 37e27ac. Only the plan was untracked. Created codex/v2.0-resume-workflow locally. S and D status, whitespace and protected paths passed. Detached worktrees stayed clean.

B F H P N exited 0. Linux x86_64 npm 11.19.1 clean installs and builds, Node 22.24.0 and 24.22.3 each 72/72, no skips, identical 18 package paths. Node 24 focused suite 66/66. SDK inventory saved for comparison. Pin e6bb668 54/54. Both invoice cases passed against d622157. All 36 pairs matched twice with byte-identical reports, SHA-256 `37b6a777d6423e0751a0e732435cf3238a64d9ea7a80f259e5f85448c2a9f84d`. Negative control 1/1. npm warned about esbuild postinstall and scratch Node setup allowScripts coverage. No policy changes.

A · Both npm audits exited 0 with zero findings. detect-secrets 1.5.0 matched the pin and two parity hashes. ESLint 9.39.5 (deprecated scratch tool), security 4.2.1, regexp 3.3.3 and parser 8.76.0 exited 1 on the untouched base. Three existing regex style diagnostics at index.ts lines 29 and 110 (prefer-w, use-ignore-case and no-useless-escape). Reviewed 56 warnings for project and fixture file access, CLI paths and finite indexed test keys, no confirmed security issue. Paused dependent work. An isolated --fix-dry-run on index.ts found zero remaining errors with two equivalent character class spellings. Compared both predicates over all 65,536 UTF-16 code units, identical. Use those two spellings in T2 and repeat the full scan without disabling rules.

**T1 reviews** · Specification passed, then separate quality passed. Reviewer independently verified equivalence across the UTF-16 range. Parent npm ci passed.

**T2 · Resolver and stdio** — Full suite first failed 81/82 because the invoice helper expected four names for the new candidate. The baseline passed at four. Extended the exact candidate inventory to five and preserved the v1.1 inventory and invoice behavior assertions. The next run passed 82/82. Specification review then required ordered run references, a nonempty execution plan and final acceptance freshness after renewed task review. Added run dependencies and coverage. The quality review then required binding an independently corroborated third plan revision to its checkpoint digest. Added the field and the two comparison cases. Final T2 checks passed 84/84, focused 67/67, resume 11/11, strict no-emit and all four old tool definitions. Each correction was checked and reviewed. Final specification re-review passed, then quality re-review passed. The two equivalent regex spellings produced zero ESLint errors. Both audits reported zero known vulnerabilities and the secret scan reported the existing pin and two fingerprints. Review of the 66 lint warnings found only existing and bounded indexed lookups or reviewed file operations.

**T3 · Chat instructions** — README, handoff and routing skills and skill tests updated. Full 86/86, focused 69/69, resume 11/11, strict no-emit, contract and whitespace checks passed. Dry run included 20 expected paths. Specification review passed, then quality review passed. Live Cursor behavior remains unobserved.

**T4 · Clean candidate verification** — Tested 9e9789751c5d21945901831f64d08ef7fc8a25dc in detached clean trees. Node 22.24.0 and 24.22.3 each passed 86/86, no skips. Both 20-path package previews matched. Focused 69/69, dedicated resume 11/11 and strict no-emit passed. The two historical builds were refreshed. v1.1 invoice and control passed. The v1.3 comparator produced 36 matches twice with identical bytes (SHA-256 `ac62b4ad9492de4c614f99acefb6a5e6a7cbddc51d3afddca0c1cfba410405ae`) and records identical to the base. The missing Gate 2 negative check passed. The four existing definitions matched exactly. Both audits returned zero. ESLint returned zero errors and 66 reviewed warnings. The 56 baseline warnings cover existing file access and indexed test lookups. The ten resume warnings are finite lookups over fixed gate and working-state keys on validated objects. detect-secrets matched the same pin and two fingerprints. Exact baseline CI verified on 37e27ac. Candidate CI and live Cursor trials remain unverified. No remote write was performed.

**T4 · First candidate reviews** — Spec and quality passed in order. Independent acceptance blocked the first candidate. Recorded failed check or review evidence could become pending when the current fact was absent. Missing clarification could also pass after rewrite. Added failure reconciliation requiring a fresh passing run, a retry limit blocker and fail-closed clarification. Added regression tests and skill guidance. Fresh candidate checks and reviews supersede the prior result.

**T4 · Corrected candidate** — Full reruns passed at e37e82060b4ef443b9d5152f234603d9c1cef412, including 88/88 without skips on Linux Node 22.24.0 and 24.22.3, focused 69/69, dedicated resume 13/13, strict no-emit, exact 20-path packages and equality of all four prior schemas. Both v1.1 cases passed. Both 36-pair reports matched byte-for-byte (SHA-256 90d80acba0b23de3f77f0a64930a00f923cf34422605ebcb544b37a244c8c3e4), with identical records to the untouched baseline. The missing Gate 2 negative check passed. Both audits reported zero. The source and secret scans reproduced the zero-error result, 66 reviewed warnings and three known fingerprints described above. Both detached worktrees were clean. Affected specification and then quality re-reviews passed. Candidate CI and live Cursor remain unverified.

**T4 · Independent acceptance** — A fresh reviewer verified the original request, approved decisions, complete candidate diff, current evidence and all 85 requirements. They independently confirmed both fixes and the retry-limit behavior and ran the dedicated suite in the clean candidate (13/13). Accepted e37e82060b4ef443b9d5152f234603d9c1cef412 with no unresolved omissions. Saved and read back the [local acceptance summary](../pr/2026-12-16-resume-workflow.md). Final changes from the tested revision are limited to this evidence record and the summary.

## Agent handoff

Passive sizing only. After checks and both reviews, T1, T2 and T3 are possible boundaries. Keep the resolver and stdio contract tests together. Create no checkpoint on a pause alone. On explicit request follow [rpbw-handoff](../../skills/rpbw-handoff/SKILL.md) and save only `docs/handoffs/YYYY-MM-DD-resume-workflow.md`. Record Enhanced, original request and clarifications, scope, phase, pending gate, references, plan path, approved revision and these two tables.

```text
Branch and SHA | Working changes | Approved gates and plan revision | Exact next action
Completed tasks | Pending checks and reviews | Evidence and revision | Blockers
```

Record the actual replies and tested revisions, staged, unstaged and untracked work, commands, evidence, pending spec and quality reviews, failures and attempts. Reconcile against the checkout and authorization before resuming. A transfer grants no approval.

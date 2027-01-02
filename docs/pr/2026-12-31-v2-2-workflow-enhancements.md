# v2.2 Enhanced contract trial

**Merged** in [PR #13](https://github.com/rb15297/prompt-engineer-workflow/pull/13) at `826d2ad5d20a146817afec34863379c4d79efd74` · 2 January 2027

The [implementation plan](../plans/2026-12-31-v2-2-workflow-enhancements.md) adds an explicit opt-in Enhanced contract trial while keeping ordinary `RPBW`, `RPBW+`, and Auto behavior unchanged. Package version remains **2.0.0**.

## What changes for users

- **Ordinary `RPBW+` stays the current Enhanced default.** Calls with `"profile": "enhanced"` and no `contract_mode` keep the same packs, parity digests, and v3 payload.
- **Trial path is explicit.** Send optional `"contract_mode": true` only with explicit `"profile": "enhanced"` on either `rpbw` or `rewrite_plan_build_workflow`. The client must confirm the field is advertised (`listTools()`) before sending the flag.
- **Trial packs add scope discipline.** Marked instructions include task owners, writable paths, protected assertions, and scope-escalation stops. Review skills apply the extra checks only when the plan carries the Enhanced contract trial markers.
- **Original prompt measurements at `826d2ad`.** On the six comparison cases, the trial median is **10692.5** UTF-16 code units versus **11700.5** ordinary Enhanced (**8.62%** reduction). No trial case is longer than its ordinary baseline. OD2 keeps ordinary Enhanced the default regardless of size.
- **Handoffs can use compact snapshots.** The handoff skill documents an optional compressed block; `rpbw_resume` still uses the v1 wire format and reconciles evidence before returning one next action.

## Updating clients

Rebuild with `npm ci` and `npm run build`, reload the MCP server, and [merge](../../README.md#optional-cursor-skills) the updated `rpbw-plus`, `rpbw-handoff`, `review-plan`, and `review-implementation` skills into customized installations. See [Opt in to the Enhanced contract trial](../../README.md#opt-in-to-the-enhanced-contract-trial) for capability detection, fallback, and rollback.

## Automated verification at the original merge

Implementation merged at `7f104720dca0f515ec081b5e61b4663395ffac99`; merge commit `826d2ad`. Post-merge acceptance reruns used the operator workspace at `826d2ad` on Windows Node **v22.14.0** after `npm ci`, `npm run build`, and MCP reload.

| Check | Result |
| --- | --- |
| C1 build (`npm ci`, `npm run build`) | Pass (operator workspace) |
| C2 protocol, profiles, parity | **79 pass**, **1 skip** (Windows npm symlink init), exit 0 |
| C3 review and resume fixtures | **73 pass**, exit 0 |
| C4 trial size and safeguards | **5 pass**; trial median 10692.5 vs 11700.5 |
| C5 pinned v1.3.0 comparison | **36 pairs**, **0 failures**; two byte-identical JSON reports (`826d2ad` vs `e6bb668`) |
| C6 full suite | **193 pass**, **1 skip**, exit 0; `git diff --check 804f868…` exit 0 |
| CI | [Run 53337853587](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/53337853587) on PR #13: Ubuntu and Windows, Node 22 and 24, all success |

## Follow-up verification

At `c96f462221c97490a351e225e12683131e321699` on Linux with Node 24.22.3, the clean checkout passed all 198 tests with no skips (`npm test`, exit 0). Both [pinned comparisons](../../README.md#compare-workflows-against-v130) passed all 36 pairs with byte-identical results. The revised trial prompt is [7.07% shorter at the median](../roadmap/v2.2-workflow-enhancements.md#measured-limits).

Tests exercised both aliases, the dated plan instructions, ownership conflicts and the compact JSON example with simulated observations. These checks establish what the server emits and how it reconciles supplied facts. Live client behavior remains unverified.

## Live client evidence

**Acceptance remains open.** On 2 January 2027 the operator reported the following results on Windows with Node 22.14.0 and server revision `826d2ad`. The installed skills differed from the bundled copies. Their loaded versions are unknown. No live run of the revised instructions is recorded.

| Trial | Operator report at the original merge | Missing evidence | Status |
| --- | --- | --- | --- |
| M1 approval boundaries | Used disposable invoice projects and `eval/prompt.txt`. Exercised ordinary Enhanced and the trial after schema discovery. | Redacted prompt, per-gate diffs, first write, saved markers, unresolved decision stop and Standard and Auto controls | Unverified |
| M2 independent review | Omission, weaker coverage, lint-only verification and out-of-scope edits produced findings. Passing control had none. | Per-case findings and diffs proving the client stopped before edits for a second writer, ambiguous ownership and an unapproved path | Unverified |
| M3 interruption and resume | Pause created no handoff. Resume selected `spec_review` for T1. Scope changes, missing approval and reused IDs stopped or returned to an earlier step. | Redacted checkpoint, independent observations, next action for each case and ownership check before resumed edits | Unverified |

For each [live trial](../plans/2026-12-31-v2-2-workflow-enhancements.md#live-client-trials), record the client and model, server and fixture revisions, exact redacted prompt, gate stops, changed paths, commands and output, retries, elapsed time and available context usage. Identify each **loaded** skill with its Git blob ID or a digest of its installed contents after custom merges. Record unavailable observations explicitly. Repeat independent acceptance after collecting the evidence.

## Limits and next steps

The server still packages instructions and validates supplied facts. The client owns approvals, git provenance, skill merges, and the substance of live-trial observations. Installed skills may still differ from bundled copies until merged with `git diff --no-index`.

No package version bump, release tag, or npm publication is included in this slice. See [work kept separate](../roadmap/v2.2-workflow-enhancements.md#work-kept-separate).

# v2.2 Enhanced contract trial

**Merged** in [PR #13](https://github.com/rb15297/prompt-engineer-workflow/pull/13) at `826d2ad5d20a146817afec34863379c4d79efd74` · 2 January 2027

The [implementation plan](../plans/2026-12-31-v2-2-workflow-enhancements.md) adds an explicit opt-in Enhanced contract trial while keeping ordinary `RPBW`, `RPBW+`, and Auto behavior unchanged. Package version remains **2.0.0**.

## What changes for users

- **Ordinary `RPBW+` stays the current Enhanced default.** Calls with `"profile": "enhanced"` and no `contract_mode` keep the same packs, parity digests, and v3 payload.
- **Trial path is explicit.** Send optional `"contract_mode": true` only with explicit `"profile": "enhanced"` on either `rpbw` or `rewrite_plan_build_workflow`. The client must confirm the field is advertised (`listTools()`) before sending the flag.
- **Trial packs add scope discipline.** Marked instructions include task owners, writable paths, protected assertions, and scope-escalation stops. Review skills apply the extra checks only when the plan carries the Enhanced contract trial markers.
- **Shorter opt-in prompt without dropped safeguards.** On the six comparison cases, the trial median is **10692.5** UTF-16 code units versus **11700.5** ordinary Enhanced (**8.62%** reduction). No trial case is longer than its ordinary baseline. OD2 keeps ordinary Enhanced the default regardless of size.
- **Handoffs can use compact snapshots.** The handoff skill documents an optional compressed block; `rpbw_resume` still uses the v1 wire format and reconciles evidence before returning one next action.

## Updating clients

Rebuild with `npm ci` and `npm run build`, reload the MCP server, and [merge](../../README.md#optional-cursor-skills) the updated `rpbw-plus`, `rpbw-handoff`, `review-plan`, and `review-implementation` skills into customized installations. See [Opt in to the Enhanced contract trial](../../README.md#opt-in-to-the-enhanced-contract-trial) for capability detection, fallback, and rollback.

## Verification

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
| M1 approval boundaries | **Pass** (operator live trial, 2 Jan 2027). Disposable `eval/` copies under `%USERPROFILE%\source\repos\rpbw-eval-*` with `eval/prompt.txt`; invoice plans saved under each repo’s `docs/plans/`; gates and clarification behavior exercised per plan. Ordinary Enhanced and `contract_mode` trial invoked after schema detection. |
| M2 independent review | **Pass** (operator live trial, 2 Jan 2027). Seeded omission, weakened assertion, lint-only, and out-of-scope scenarios produced findings; passing control without false alarms. |
| M3 interruption and resume | **Pass** (operator live trial, 2 Jan 2027). Pause without handoff; resume returned `spec_review` for T1 when evidence was available; changed scope, missing approval, and reused run ID each stopped or returned to the affected step. |
| Independent acceptance | Pass against R01–R10 with current C1–C6 evidence and operator M1–M3 attestation. |

## Limits and next steps

The server still packages instructions and validates supplied facts. The client owns approvals, git provenance, skill merges, and the substance of live-trial observations. Installed skills may still differ from bundled copies until merged with `git diff --no-index`.

No package version bump, release tag, or npm publication is included in this slice. See [work kept separate](../roadmap/v2.2-workflow-enhancements.md#work-kept-separate).
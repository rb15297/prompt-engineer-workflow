# Slice 6 — Diagnose a Defect

[Implementation plan and traceability](../plans/2026-12-20-debug-workflow.md) · [Roadmap](../roadmap/v2.0-adaptive-workflows.md) · [Usage](../../README.md#diagnose-a-defect)

## Why this helps

- **Start with a symptom.** `RPBW-DEBUG:` lets a developer investigate a failure without committing to a fix. The new `debug_workflow` tool accepts an observation and a language even when reproduction steps or baseline results are unavailable.
- **Choose the next observation.** The agent compares current and prior behavior, separates facts from unknowns and ranks competing explanations. For an export that drops from 120 rows to 50, the count entering the serializer can distinguish missing upstream data from downstream clipping. A demonstrated regression can still have an unknown cause.
- **Keep the user in control.** The agent explains its confidence, cites the evidence, gives one next action and stops. A confirmed cause requires direct evidence and a reason to rule out alternatives. A fix requires separate explicit authorization, applicable gates, regression evidence, a repeat of the original reproduction and fresh checks and reviews.

The local server validates bounded inline inputs, flags absent fields and returns instructions with v1 metadata. It encodes logs, traces and other diagnostic text as untrusted JSON data. The calling agent performs the investigation. The server stores no approval state, runs no diagnostic commands and cannot enforce client behavior.

## Automated verification

Tested on `codex/v2.0-debug-workflow` against the [Slice 5 merge](https://github.com/rb15297/prompt-engineer-workflow/commit/b93d56dcbbbfab4c2353a90c39d4c4d52f463b32). The working-tree SHA-256 for the 12 changed implementation paths was `b8aa958491e6ce66ead89079cf9ed18d6910b0e4de8d92030346d48ccf06d054` before and after verification. The plan records the commands and fingerprint method. Plan, summary and roadmap edits are checked separately.

| Check | Observed result |
| --- | --- |
| Baseline on Debian 13, Node 24.22.3 | Clean dependency installation with a workspace cache, TypeScript build and 130/130 tests passed before implementation edits. |
| Final build and full suite | `npm run build` passed. `npm test` passed 148/148 with zero skips on Node 24.22.3 and 22.24.0, npm 11.19.1. The isolated Node 22 copy matched all 49 source-file hashes before and after testing. |
| Focused Node 24 suites | Unit and review contracts 30/30, skills and profiles 29/29, pack and rules 47/47, stdio and invoice 24/24, regressions 27/27. These suites overlap. Strict type checks on the new module and unit file passed. |
| MCP compatibility | Eight tools advertised. All seven earlier definitions matched the captured baseline. Tests covered malformed input, size boundaries, forged approvals, embedded payload markers and recovery on the same connection. The README call succeeded over stdio. |
| Workflow parity | Standard and Enhanced fingerprints passed. All 36 comparisons with pinned v1.3.0 (`e6bb6686`) matched, with identical results on repeat. |
| Clean installation | Dry run and real archive contained 29 files. A fresh consumer installed `prompt-engineer-workflow-1.3.0.tgz`. The installed executable answered a debug call from outside the package. |
| Installer | PowerShell 7.4.19 on Debian left the destination absent under `-WhatIf`, installed seven matching skills and preserved a customized debug skill on rerun. |
| Scope | Whitespace and protected-path checks passed. No changes to dependencies, existing workflow modules, version declarations or historical fingerprints. |

**Recovery record.** A premature Phase 1 `npm ci` failed and left ignored dependency files. After Gate 2, installation with a writable cache passed before implementation began. Reviews added missing scenario assertions and clarified the README. Extra type checking caught an optional-path typing mismatch. The full suite caught an outdated seven-tool count in the symlink test. The corrected checks and reviews passed.

## Independent acceptance

A fresh reviewer compared the original request and approved decisions with the working changes, test logs and all 70 requirements. The reviewer independently reproduced the implementation fingerprint and verified the Node 22 manifest. No candidate findings remained. The plan records task reviews and final documentation checks.

## Live Cursor trials

Not run. No connected Cursor session was available. Automated tests cover the returned instructions, schema constraints and sample reports. Real-world diagnosis quality, resistance to embedded instructions and the observed stop before a fix remain unverified in Cursor.

## Remote CI and release status

No Slice 6 remote run was triggered. [Run #31](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50672033180) passed on the starting merge only. The candidate Windows and Ubuntu jobs on Node 22 and 24 remain unverified.

This is a local summary. The package and server remain at `1.3.0`. No push, pull request, merge or publication occurred. The coordinated v2.0 release remains separate.

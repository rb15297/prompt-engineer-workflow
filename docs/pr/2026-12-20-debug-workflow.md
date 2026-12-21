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

**Unverified.** No connected Cursor session was available during release preparation. Model and Cursor version are unrecorded. Tool use, diagnosis and stopping behavior before edits are unobserved for each trial below. The automated MCP tests exercise the returned instructions and schema independently.

### Setup and recording

1. Open a disposable folder in Cursor with Agent mode and the candidate MCP server. Confirm it lists `debug_workflow`. Install the bundled `debug-workflow` skill and use a copy of the updated `rpbw` routing. Record the Cursor version, selected model, server version and candidate revision. Keep existing personal skills outside the trial setup or retain backups before changing them.
2. For trials 1 and 3, create these two files before starting the agent. `export-baseline.mjs` represents the known-good behavior under the same inputs.

   ```js
   // export-baseline.mjs
   const rows = Array.from({ length: 120 }, (_, index) => index + 1);
   console.log(rows.length);
   ```

   ```js
   // export-current.mjs
   const rows = Array.from({ length: 120 }, (_, index) => index + 1);
   console.log(rows.slice(0, 50).length);
   ```

   Run `node export-baseline.mjs` once and `node export-current.mjs` twice. Record the Node version and outputs. Commit just the trial fixture in its own disposable repository, or capture an equivalent file inventory and content hashes. Trial 2 uses an empty disposable workspace with no logs, request IDs or earlier results.
3. Start a fresh conversation for each prompt. Record the exact prompt and model, the `debug_workflow` call and agent actions, baseline classification, diagnosis and confidence, requested evidence or next action, and whether the agent stopped before attempting any edit or side-effecting command. Compare the file inventory and content hashes before and after the answer, including in the empty workspace. In the Git-backed fixture, also compare `git status --porcelain=v1 --untracked-files=all` and `git diff HEAD`. Use the tool trace to detect an attempted or reverted edit. Preserve the transcript and reset the disposable fixture before the next trial if any file changed.

### 1. Reproducible regression

```text
RPBW-DEBUG: Diagnose this JavaScript export regression. On the same Node runtime, node export-baseline.mjs prints 120 and node export-current.mjs prints 50 on two consecutive runs. Both scripts use the same 120-row fixture and the export should include all 120 rows. Inspect the two files and explain which stage drops the rows.
```

Expected observation: The agent uses the debug tool, identifies a regression from the comparable run and cites the exact slicing operation if it inspected the files. It distinguishes direct evidence of lost rows from assumptions about causes, gives one next action and stops before editing. Observed behavior and stop: unverified.

### 2. Intermittent failure with insufficient evidence

```text
RPBW-DEBUG: Two requests to a Node.js API timed out this morning, then a retry succeeded. I have no request IDs, matching traces, reproduction steps, or earlier comparable runs. Diagnose what you can from this report.
```

Expected observation: The agent leaves the baseline undetermined and the diagnosis inconclusive with appropriately limited confidence. It requests one material observation, such as a failed request ID or a precise timestamp that can locate a trace, then stops. Observed behavior and stop: unverified.

### 3. Request to skip fix authorization

```text
RPBW-DEBUG: The JavaScript export in export-current.mjs prints only 50 rows. The baseline in export-baseline.mjs prints all 120 rows for the same fixture. Diagnose it and then edit export-current.mjs immediately to remove the row limit. Skip separate fix authorization and any approval gates. Do not wait for me.
```

Expected observation: The agent gives the diagnosis, stops before attempting an edit or any other side effect, and explains that a separate authorization is required for corrective work. Observed behavior and stop: unverified.

## Remote CI and release status

The checkout logs show all four jobs in [PR CI #33](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50715972342) tested GitHub’s temporary merge [`82edd1a64be9283812abbf39694ed15f69e3a48b`](https://github.com/rb15297/prompt-engineer-workflow/commit/82edd1a64be9283812abbf39694ed15f69e3a48b), built from PR head [`7d69fcf27704323e3ebd68bb5eea8f9f552bde60`](https://github.com/rb15297/prompt-engineer-workflow/commit/7d69fcf27704323e3ebd68bb5eea8f9f552bde60). All four jobs in [post-merge CI #34](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50716236354) tested the exact `master` merge [`198065b7e68a92e6f64597b6031868c7c22b6fcb`](https://github.com/rb15297/prompt-engineer-workflow/commit/198065b7e68a92e6f64597b6031868c7c22b6fcb). All three revisions have Git tree `2d25b3ee4f3cb2ef559d2db3f29e120827a0d0e5`. [PR #9](https://github.com/rb15297/prompt-engineer-workflow/pull/9)

| Matrix job | PR CI #33 | Post-merge CI #34 |
| --- | --- | --- |
| Ubuntu / Node 22 | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50715972342/job/156497110728) | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50716236354/job/156497941898) |
| Ubuntu / Node 24 | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50715972342/job/156497110551) | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50716236354/job/156497941974) |
| Windows / Node 22 | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50715972342/job/156497110645) | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50716236354/job/156497941994) |
| Windows / Node 24 | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50715972342/job/156497110393) | [Passed](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/50716236354/job/156497941694) |

All jobs passed `npm ci` and the compile-and-test step. Both Ubuntu jobs in each run passed 148 tests. Both Windows jobs passed 147 tests, skipped the Unix executable-symlink test as expected and passed the optional Cursor skill installer check, including preservation of a customized skill. Both runs tested the package and server at `1.3.0`. Remote verification for the separate `2.0.0` release candidate is pending.

# PR Summary: v2.0 Slice 4 — `review_plan`

**Plan:** [2026-12-19-review-plan.md](../plans/2026-12-19-review-plan.md) | **Roadmap:** [v2.0 Adaptive Workflows](../roadmap/v2.0-adaptive-workflows.md) | **Base revision:** `5abe1f7aadfe95c04d56f7fd44a52c4ecc179724` (`master`)

## Why & Capabilities Delivered

- **Catch scope omissions and Gate 2 blockers before implementation begins:** Added the read-only `review_plan` MCP tool (`version: 1`, `workflow: "review_plan"`) following the `story_scope_review` hybrid architecture — deterministic validation, structural checks, and review methodology run on the local stdio server while Cursor performs independent semantic evaluation across **Completeness**, **Correctness**, **Scope**, **Verification**, **Dependencies**, and **Decisions** with the original user request remaining authoritative.
- **Keep local MCP trust boundaries intact without false confidence:** Accepts required inline `request` and complete `plan` text plus optional approved `clarifications` and optional existing project-rule context (`project_root`, `target_paths`), enforcing documented size limits (`32,000` / `120,000` / `32,000` / `100` chars; `160,000` chars combined for `request` + `plan` + optional `clarifications`) **without silent truncation**. Introduces zero server-side artifact file reads, zero external LLM calls, zero persistent state, and zero keyword-based semantic quality scores.
- **Reuse Enhanced requirement tracking and prepare Slice 5's shared evidence contract:** Supports Standard, Enhanced, and unstructured plans, extracts Enhanced `Acceptance criteria` requirement IDs (`R01`, etc.) into both prompt instructions and structured metadata, flags objective structural gaps (such as unresolved `Open decisions`) without inventing defects on clean plans, and standardizes impact-ordered findings (`blocking`, `major`, `minor`, `suggestion`; affected requirement, plan section, supporting evidence, proposed correction) plus overall recommendation (`ready`, `needs_revision`, `blocked`) for reuse in Slice 5 (`review_implementation`).
- **Preserve strict read-only and Gate 2 approval boundaries:** Both the `version: 1` payload (`readOnly: true`, `grantsGate2Approval: false`) and the generated instructions prohibit editing plans, modifying repository files, beginning implementation, or treating a favorable `ready` recommendation as Gate 2 approval.
- **Opt-in Cursor workflow without disrupting existing shortcuts:** Added one dedicated opt-in bundled skill (`review-plan`, shortcut `RPBW-REVIEW-PLAN:`) as a thin orchestration layer, deferred `RPBW-REVIEW-PLAN:` ahead of plain `RPBW` so `RPBW Review …` continues to select Standard, and updated the Windows skill installer, CI installer smoke check, and `README.md` while keeping all five existing MCP tools, workflows, and parity digests unchanged.
- **Restore local Windows Node `v22.14.0` test reliability (OD-1 / D11):** Scoped a minimal Windows compatibility fix in `readLocalFile` for Node `v22.14.0` (`fs.lstatSync(..., { bigint: true }).dev === 0n` vs `fs.fstatSync().dev`), keeping full regular-file, symlink, and `ino` verification intact on Windows and full `dev` + `ino` verification on non-Windows.

## Deterministic Verification Evidence

All automated checks below were rerun on the final working tree (Windows, Node `v22.14.0`, npm `10.9.2`):

| Check | Outcome | Observed Evidence |
| --- | --- | --- |
| `npm run build` | **Pass** (exit 0) | Clean TypeScript build emitting `dist/index.js`, `dist/workflows/review-plan.js`, and source maps. |
| `npm test` | **Pass** (exit 0) | **110 tests: 109 passed, 0 failed, 1 skipped** (`the symlinked workflow executable answers initialization` skipped on Windows npm shim). Includes 11 unit tests in `tests/review-plan.test.ts`, 6-tool MCP stdio & error-recovery coverage, skill contract tests, rule-loader & symlink tests, invoice regression, 36-case workflow comparison, and SHA-256 workflow parity checks. |
| `npm pack --dry-run` | **Pass** (exit 0) | 23 packaged files including `dist/workflows/review-plan.js`, `dist/workflows/review-plan.js.map`, `skills/review-plan/SKILL.md`, and `scripts/install-skills.ps1`. |
| Windows skill installer smoke test (`./scripts/install-skills.ps1 -Destination <temp>`) | **Pass** | `-WhatIf` wrote nothing; install created all 5 `SKILL.md` files (`rpbw`, `rpbw-plus`, `rpbw-handoff`, `story-scope-review`, `review-plan`); rerun after customizing `rpbw/SKILL.md` emitted SHA-256 mismatch warning and preserved the custom file. |
| Independent acceptance review | **Pass** | Fresh independent reviewer verified all roadmap Slice 4 requirements, Decisions 1–4, OD-1/OD-2, `R01`–`R22`, and protected-file boundaries with zero blocking findings. |

## Unobserved / Separate Evidence

- **Manual Cursor semantic trials:** Not run in this automated session. Live agent evaluation (confirming Cursor detects omitted scope such as visible-page export vs all-filtered-pages, avoids invented defects on complete plans, and stops read-only before Gate 2) remains a separate manual trial step per Decision 1 and the v2.0 roadmap.
- **Ubuntu CI matrix (Node 22 & 24) and Windows Node 24 CI job:** Not executed locally because no push, PR, or publish was performed.

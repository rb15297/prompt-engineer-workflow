# Plan: v2.0 Slice 5 — `review_implementation`

**Profile:** `enhanced` | **Starting revision:** `a90c992f627af08f66b50ccb92a132f4d11e701d` (`master`, merge of PR #7) | **Roadmap:** [v2.0 Adaptive Workflows](../roadmap/v2.0-adaptive-workflows.md) | **Gates:** Gate 0 approved (`go`), Gate 1 approved (`go`), Gate 2 approved (`go`) — Phase 3 complete (local only; no push, merge, or publish)

---

## 1. Goal

Deliver the smallest independently testable scope for v2.0 Slice 5 (`review_implementation`) of `rb15297/prompt-engineer-workflow` in TypeScript: one new strictly read-only MCP tool (`review_implementation`) plus one opt-in bundled Cursor skill (`skills/review-implementation/SKILL.md`, shortcut `RPBW-REVIEW-IMPL:`), mirroring the `review_plan` / `story_scope_review` hybrid architecture:

- **Local MCP server (`workflows/review-implementation.ts` + additive exports from `workflows/review-plan.ts` + `index.ts`):** Deterministically validates inline artifacts and optional revision/rule context without silent truncation; runs reliable deterministic structural and revision-currency checks; reuses Slice 4's standardized finding severities (`blocking`, `major`, `minor`, `suggestion`), recommendation enum (`ready`, `needs_revision`, `blocked`), and Enhanced `Acceptance criteria` parsing; performs zero server-side artifact reads, zero git subprocess calls, zero external LLM calls, zero persistent state, and zero keyword-based quality scoring; and emits a versioned read-only delegation pack (`version: 1`, `workflow: "review_implementation"`).
- **Calling agent (Cursor):** Resolves workspace/git context read-only before invoking the tool, then performs independent semantic acceptance evaluation comparing the original request and approved decisions against implementation changes and verification evidence at the stated tested revision; classifies each requirement as `met`, `unmet`, or `unverified` with supporting evidence (explicitly distinguishing missing proof from a demonstrated failure); detects missing tests for stated requirements (such as missing CSV escaping tests), verification run against a stale revision, and changes outside approved scope; emits impact-ordered standardized findings and one overall recommendation; and stops read-only without editing files, approving or shipping work, replacing required per-task spec/quality reviews, or upgrading a missing check to pass.
- **Bundled skill, routing, installer, CI, docs, and tests:** Adds one opt-in skill with a dedicated shortcut deferred before plain `RPBW` in `skills/rpbw/SKILL.md`, updates `scripts/install-skills.ps1`, `.github/workflows/ci.yml`, `README.md`, and automated unit/pack/stdio/skill tests while keeping all six existing tools, workflows, and parity digests intact. Do not push, merge, or publish.

---

## 2. Acceptance criteria

### Verification commands

- `npm run build` — compiles `index.ts` and `workflows/*.ts` into `dist/` cleanly with zero TypeScript errors.
- `npm test` — compiles and runs all `tests/*.test.ts` suites (unit tests, MCP stdio integration tests, pack format, repo-root/skill contracts, rule loader, invoice regression, workflow comparison, and workflow parity).
- `npx tsx --test tests/review-implementation.test.ts` — validates `review_implementation` input/output schemas, non-truncating size limits, revision-currency checks, Enhanced `Acceptance criteria` inspection, requirement-status & Slice 4 finding contract reuse, prompt invariants, strict read-only flags, and pure-TS no-`node:fs`/no-`child_process` boundary.
- `npx tsx --test tests/mcp-stdio.test.ts tests/repo-root.test.ts tests/pack-format.test.ts tests/invoice.test.ts tests/workflow-parity.test.ts tests/workflow-comparison.test.ts tests/review-plan.test.ts` — verifies 7-tool MCP stdio inventory, `outputSchema` / `additionalProperties: false`, bundled skill & routing contracts, and non-regression of `review_plan` and all prior workflows.
- `npm pack --dry-run` — confirms the distributable archive includes `dist/workflows/review-implementation.js`, `dist/workflows/review-implementation.js.map`, `skills/review-implementation/SKILL.md`, and `scripts/install-skills.ps1`.
- PowerShell installer smoke test on Windows (temp directory): `./scripts/install-skills.ps1 -Destination <temp>` installs all 6 skills including `review-implementation/SKILL.md` and preserves customized existing skills without overwriting on rerun.

### Requirement traceability table

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | Mirror `review_plan` / `story_scope_review` hybrid architecture: deterministic validation & structural checks on local stdio server, semantic acceptance evaluation by Cursor; no external LLM calls, no persistent state, no keyword-based quality scores | T1, T2 | `npx tsx --test tests/review-implementation.test.ts tests/mcp-stdio.test.ts` + static inspection of `package.json` & `workflows/review-implementation.ts` | pass | `npm test` 129/129 pass (1 Win skip) on `a90c992`+working tree; `package.json` untouched; `workflows/review-implementation.ts` pure Zod-only TS with zero quality score fields |
| R02 | Pure server workflow boundary: zero server-side artifact file reads (`node:fs`) and zero git/shell subprocesses (`node:child_process`) inside `workflows/review-implementation.ts`; `project_root` loads only existing project rules | T1, T2 | `npx tsx --test tests/review-implementation.test.ts tests/pack-format.test.ts tests/mcp-stdio.test.ts` | pass | Purity unit test in `tests/review-implementation.test.ts` confirms zero `node:fs`/`node:child_process` imports; `tests/pack-format.test.ts` & `tests/mcp-stdio.test.ts` verify rules load only when `project_root` is provided |
| R03 | Accept required inline `request`, `changes`, `verification`, and `language` plus optional `approved_decisions`, `plan`, revision context (`tested_revision`, `current_revision`, `working_tree_dirty`), and optional project-rule context (`project_root`, `target_paths`, rejecting orphan `target_paths`) (OD-1 = A, OD-4 = A) | T1, T2 | `npx tsx --test tests/review-implementation.test.ts tests/mcp-stdio.test.ts` | pass | Verified in `tests/review-implementation.test.ts` (10/10), `tests/pack-format.test.ts` (28/28), and `tests/mcp-stdio.test.ts` (21/21, 1 Win skip) |
| R04 | Enforce documented inline size limits (`request`: 32k, `approved_decisions`: 32k, `changes`: 120k, `verification`: 64k, `plan`: 120k, `language`: 100, revisions: 128 each, combined total: 240,000 chars) **without silent truncation**, returning explicit validation errors on oversized inputs (OD-3 = A) | T1, T2 | `npx tsx --test tests/review-implementation.test.ts tests/mcp-stdio.test.ts` | pass | Exact boundary & +1 overflow tests for every field and 240,000 combined total pass in `tests/review-implementation.test.ts` and `tests/mcp-stdio.test.ts`; documented in `README.md` |
| R05 | Compare the original request and approved decisions with the implementation changes and verification evidence at the stated tested revision; keep the original request and approved decisions authoritative even when a plan is supplied | T1, T3 | `npx tsx --test tests/review-implementation.test.ts tests/pack-format.test.ts tests/repo-root.test.ts` | pass | Verified in `tests/review-implementation.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R06 | Classify each requirement as `met`, `unmet`, or `unverified` with supporting evidence, explicitly distinguishing missing proof (`unverified`) from a demonstrated failure (`unmet`) | T1, T3 | `npx tsx --test tests/review-implementation.test.ts tests/pack-format.test.ts tests/repo-root.test.ts` | pass | Verified `REQUIREMENT_STATUSES`, `requirementEvaluationSchema`, and prompt/skill wording in unit, pack-format, and repo-root tests |
| R07 | Detect missing tests for stated requirements (including concrete calibration for missing CSV escaping tests) without inventing defects when implementation and current verification are complete | T1, T3 | `npx tsx --test tests/review-implementation.test.ts tests/repo-root.test.ts` | pass | Calibration & zero-invented-defects verified in `tests/review-implementation.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R08 | Detect verification run against a stale revision, missing tested revision, unverified/ambiguous revision identity, or unverified dirty working tree both deterministically (when revision metadata is supplied) and semantically; require Cursor to resolve abbreviated SHAs read-only where possible and keep ambiguous or unverifiable revision identity `unverified` (OD-4 = A + refinement) | T1, T2, T3 | `npx tsx --test tests/review-implementation.test.ts tests/mcp-stdio.test.ts tests/repo-root.test.ts` | pass | Deterministic `missing_tested_revision`, `unverified_tested_revision`, `stale_tested_revision`, `unverified_dirty_tree` + Cursor SHA-resolution instructions verified in unit, stdio, and skill tests |
| R09 | Detect changes outside approved scope (unrequested edits, scope expansion, or silent drift beyond approved decisions/plan) | T1, T3 | `npx tsx --test tests/review-implementation.test.ts tests/repo-root.test.ts` | pass | Out-of-scope detection verified in `tests/review-implementation.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R10 | Reuse Slice 4's standardized findings format (`blocking`, `major`, `minor`, `suggestion`; affected requirement, section, supporting evidence, proposed correction) and overall recommendation (`ready`, `needs_revision`, `blocked`) without breaking `review_plan` (OD-5 = A) | T1, T3 | `npx tsx --test tests/review-implementation.test.ts tests/review-plan.test.ts tests/repo-root.test.ts` | pass | Reuses `REVIEW_FINDING_SEVERITIES` & `REVIEW_RECOMMENDATIONS` from `workflows/review-plan.ts`; `tests/review-plan.test.ts` (11/11) and `tests/review-implementation.test.ts` (10/10) pass |
| R11 | Reuse Enhanced `Acceptance criteria` rows and requirement IDs (`R01`, etc.) when an optional plan is supplied, surfacing deterministic structural/evidence gaps (`unrecorded_acceptance_results`, `failed_acceptance_results`, `duplicate_requirement_ids`, `incomplete_acceptance_rows`, `unchecked_plan_tasks`, `unresolved_open_decisions`) without upgrading missing checks to pass (OD-5 = A) | T1, T2 | `npx tsx --test tests/review-implementation.test.ts tests/mcp-stdio.test.ts` | pass | All 6 plan check codes, clean-plan zero-check case, and fenced-code safety verified in `tests/review-implementation.test.ts` and `tests/mcp-stdio.test.ts` |
| R12 | Enforce strict read-only and non-approval boundaries in both metadata (`readOnly: true`, `grantsApproval: false`, `replacesTaskReviews: false`) and instructions: do not edit files, do not approve or ship work, do not replace required per-task spec/quality reviews, and never upgrade a missing check to pass | T1, T2, T3 | `npx tsx --test tests/review-implementation.test.ts tests/pack-format.test.ts tests/mcp-stdio.test.ts tests/repo-root.test.ts` | pass | Payload flags & boundary wording verified across unit, pack-format, stdio, and repo-root suites |
| R13 | Advertise `review_implementation` over MCP stdio with `additionalProperties: false`, explicit `version: 1` `outputSchema`, `BEGIN_PAYLOAD_JSON`/`END_PAYLOAD_JSON` trailer deep-equal to `structuredContent`, embedded-marker safety, and error recovery (`isError: true`, no `structuredContent`) | T2, T5 | `npx tsx --test tests/mcp-stdio.test.ts` | pass | Full 7-tool stdio suite (`tests/mcp-stdio.test.ts`) passes including `outputSchema`, embedded markers, and 14 invalid/oversized recovery cases |
| R14 | Add one dedicated opt-in bundled Cursor skill (`skills/review-implementation/SKILL.md`) as a thin read-only orchestration layer with explicit shortcut `RPBW-REVIEW-IMPL:` (OD-2 = A) | T3, T5 | `npx tsx --test tests/repo-root.test.ts` | pass | Verified via `loadBundledSkill("review-implementation")` in `tests/repo-root.test.ts` |
| R15 | Defer `RPBW-REVIEW-IMPL:` in `skills/rpbw/SKILL.md` ahead of plain `RPBW` so plain `RPBW Review …` continues selecting Standard and implementation reviews never run automatically; update `skills/review-plan/SKILL.md` line 85 cross-link to `review-implementation` (`RPBW-REVIEW-IMPL:`) (OD-2 = A, OD-6 = A) | T3, T5 | `npx tsx --test tests/repo-root.test.ts tests/workflow-parity.test.ts` | pass | Deferral order (`implDeferralIndex < plainRpbwIndex`), cross-link, and parity SHA-256 digests pass in `tests/repo-root.test.ts` & `tests/workflow-parity.test.ts` |
| R16 | Update `README.md`, `scripts/install-skills.ps1`, `.github/workflows/ci.yml`, keep version `1.3.0`, and verify `npm pack --dry-run` and Windows temp-dir installer smoke test for all 6 skills (OD-6 = A) | T4, T6 | `npm pack --dry-run` + Windows temp-dir installer smoke test + CI/README inspection | pass | `npm pack --dry-run` (26 files incl. `dist/workflows/review-implementation.js`, `.map`, `skills/review-implementation/SKILL.md`); Windows temp-dir installer smoke test installed all 6 skills & preserved customized `rpbw/SKILL.md` |
| R17 | Preserve all six existing MCP tools (`rpbw`, `rewrite_plan_build_workflow`, `rewrite_coding_prompt`, `story_scope_review`, `rpbw_resume`, `review_plan`), schemas, shortcuts, workflows, and parity digests | T5, T6 | `npm test` (including `workflow-parity.test.ts`, `workflow-comparison.test.ts`, `invoice.test.ts`, `review-plan.test.ts`) | pass | Full `npm test`: 130 tests (129 pass, 0 fail, 1 Win symlink skip); all 36 workflow comparisons, parity digests, invoice, resume, and `review_plan` suites pass |
| R18 | Keep deterministic automated checks separate from unobserved manual Cursor trial evaluation and non-local CI matrix runs in the PR summary | T6 | Inspection of `docs/pr/2026-12-19-review-implementation.md` | pass | PR summary saved at `docs/pr/2026-12-19-review-implementation.md` explicitly separating deterministic local checks from unobserved manual Cursor trials & non-local CI matrix |
| R19 | Do not push, merge, or publish | T6 | `git status` & zero remote push/merge/publish operations | pass | Local working tree on `master` at `a90c992`; zero push, merge, or publish operations performed |

---

## 3. Research context

### Baseline checks (Phase 1 read-only)

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| `a90c992` | `git status --short --branch` | pass (clean) | None (`master...origin/master`) |
| `a90c992` | `node --import tsx --test tests/review-plan.test.ts tests/pack-format.test.ts tests/repo-root.test.ts tests/workflow-parity.test.ts tests/profile-selection.test.ts tests/resume.test.ts tests/rules-loader.test.ts` | pass (88/88) | None |
| `a90c992` | `node --import tsx --test tests/mcp-stdio.test.ts tests/invoice.test.ts tests/workflow-comparison.test.ts` *(against existing `dist/index.js`)* | pass (21 pass, 0 fail, 1 skipped) | `the symlinked workflow executable answers initialization` skipped on Windows npm shim (expected) |
| `a90c992` | `npm run build` | pass (exit 0) | Ran after Gate 2 approval before implementation edits |
| `a90c992` | `npm test` | pass (109 pass, 0 fail, 1 skipped) | Ran after Gate 2 approval before edits; 1 Windows symlink shim skip (expected) |
| `a90c992` | `npm pack --dry-run` | pass (exit 0, 23 files) | Ran after Gate 2 approval before edits |
| `a90c992` | `./scripts/install-skills.ps1 -Destination <temp>` | pass (5 skills installed) | Ran after Gate 2 approval before edits; temp dir cleaned up |

### Reference implementations

| Layer | Reference file | Pattern to mirror |
| --- | --- | --- |
| MCP tool registration & pack wiring | `index.ts` (`buildReviewPlanParts`, `review_plan` handler, lines 513–534 & 727–751) | Thin `try/catch` handler (`packResult` / `toolError`), `loadBundledSkill("<kebab>")`, optional `loadProjectRulesSection(project_root, target_paths)`, Zod `inputSchema` / `outputSchema` with `additionalProperties: false`, and `BEGIN_PAYLOAD_JSON` / `END_PAYLOAD_JSON` trailer deep-equal to `structuredContent`. |
| Workflow module & shared schemas | `workflows/review-plan.ts` | Pure TypeScript (zero `node:fs` imports), `z.strictObject` schemas with explicit non-truncating character limits, exported `REVIEW_FINDING_SEVERITIES`, `REVIEW_RECOMMENDATIONS`, `reviewFindingSchema`, `structuralCheckSchema`, deterministic inspection, and prompt-section builder. |
| Bundled opt-in skill | `skills/review-plan/SKILL.md` | YAML front matter, explicit opt-in shortcut, thin read-only orchestration (agent resolves workspace/git inputs inline before calling MCP), structured output template, calibration guidance, and hard stop without granting approval. |
| Shortcut router | `skills/rpbw/SKILL.md` | Ordered deferrals (`RPBW-RESUME:`, `RPBW-REVIEW-PLAN:`, `RPBW-AUTO:`, `RPBW+`) placed **before** plain `RPBW` so natural `RPBW Review …` continues selecting Standard. |
| Skill installer & CI | `scripts/install-skills.ps1`, `.github/workflows/ci.yml` | Hardcoded skill directory array, SHA-256 non-overwrite guard for customized user skills, and Windows CI installer smoke test + non-overwrite verification. |
| Unit, pack, stdio & skill tests | `tests/review-plan.test.ts`, `tests/pack-format.test.ts`, `tests/mcp-stdio.test.ts`, `tests/repo-root.test.ts`, `tests/invoice-cases.ts` | Direct schema/purity/check unit tests (`review-plan.test.ts`), pack-builder checks (`pack-format.test.ts`), full stdio `listTools()` + error recovery (`mcp-stdio.test.ts`), bundled-skill & routing-order regex contracts (`repo-root.test.ts`), and candidate tool list parity (`invoice-cases.ts`). |

### Conventions, constraints, and risks

- **Conventions:** ESM (`"type": "module"`), Node `>=22`, TypeScript `~5.7.0`, `zod ^4.6.7`, `@modelcontextprotocol/sdk ^1.32.2`. `tsconfig.json` includes `index.ts` and compiles imported `workflows/*.ts` into `dist/workflows/`. `package.json` `"files"` ships `dist/workflows/` and the entire `skills/` directory automatically.
- **Context7 verification:** Verified `zod` v4 (`z.strictObject`, `.superRefine` using `code: "custom"` without removed `ctx.path`) and `@modelcontextprotocol/sdk` v1.32.2 (`server.registerTool` with Zod `inputSchema`, `outputSchema`, and `structuredContent`).
- **Coupled inventories (risk of silent drift):**
  - Skill names are hardcoded in 3 places: `scripts/install-skills.ps1`, `.github/workflows/ci.yml`, and `README.md` upgrade `foreach`. All 3 must update together to 6 skills.
  - Tool count and sorted tool list are asserted in `tests/mcp-stdio.test.ts` (currently 6) and `tests/invoice-cases.ts` (`candidate` branch; v1.1 stays 4). Both must update together to 7 tools.
  - `skills/rpbw/SKILL.md` deferral order is enforced by index comparison before plain `RPBW` in `tests/repo-root.test.ts`.
- **Marker & fenced-code safety:** Inline diffs, test logs, and plans can contain `BEGIN_PAYLOAD_JSON` markers or Markdown tables inside fenced code blocks; parsers must strip fenced code blocks and tests must verify embedded-marker framing safety.

### Files that must not change

- `workflows/shared.ts`, `workflows/standard.ts`, `workflows/enhanced.ts`, `workflows/profile-selection.ts`, `workflows/resume.ts`
- `skills/rpbw-plus/SKILL.md`, `skills/rpbw-handoff/SKILL.md`, `skills/story-scope-review/SKILL.md`
- `tests/fixtures/**`
- `tests/workflow-parity.test.ts` (SHA-256 digests) and `tests/compare-workflows.ts` (v1.3.0 baseline pin `e6bb6686...`)
- Existing 6 MCP tool contracts and `review_plan` input/output schemas or behavior (only strictly additive exports from `workflows/review-plan.ts` are permitted)

---

## 4. Architecture

```mermaid
flowchart LR
    User["User (RPBW-REVIEW-IMPL: or explicit request)"] --> Skill["Cursor + skills/review-implementation/SKILL.md"]
    Skill -->|"Read-only workspace & git inspection<br/>(diff, status, HEAD, test logs, optional plan)"| Repo["Local Workspace"]
    Skill -->|"Inline text + optional revision & rule metadata"| MCP["index.ts: review_implementation (stdio)"]
    MCP -->|"Optional rules only (when project_root set)"| Rules["loadProjectRulesSection()"]
    MCP -->|"Load bundled skill"| Bundled["loadBundledSkill('review-implementation')"]
    MCP --> WF["workflows/review-implementation.ts<br/>(pure TS: Zod validation, revision & plan checks)"]
    WF -.->|"Reuses REVIEW_FINDING_SEVERITIES,<br/>REVIEW_RECOMMENDATIONS & Markdown parsers"| RP["workflows/review-plan.ts<br/>(additive exports only)"]
    WF --> Pack["Delegation Pack + version:1 structuredContent<br/>(readOnly:true, grantsApproval:false, replacesTaskReviews:false)"]
    Pack --> Skill
    Skill -->|"Semantic acceptance evaluation:<br/>met/unmet/unverified + impact-ordered findings + recommendation"| Output["Read-only Review Report (STOP)"]
```

### Shared Slice 4 contract reuse (`workflows/review-plan.ts` additive exports)

To avoid duplicating Markdown parsing or drifting from Slice 4's standardized evidence contract while leaving `review_plan`'s schema and behavior 100% unchanged:

- Reuse exported `REVIEW_FINDING_SEVERITIES` (`blocking`, `major`, `minor`, `suggestion`) and `REVIEW_RECOMMENDATIONS` (`ready`, `needs_revision`, `blocked`) directly.
- Export existing private pure helpers from `workflows/review-plan.ts` (or a small helper export on `review-plan.ts` with zero behavioral change): `stripFencedCodeBlocks`, `extractMarkdownTables`, `normalizeHeader`, `isBlankOrPlaceholder`, `cleanRequirementId`, and `inspectPlanStructure`.
- Keep `reviewFindingSchema` (`planSection`) untouched for `review_plan`, and define `implementationFindingSchema` in `workflows/review-implementation.ts` using `REVIEW_FINDING_SEVERITIES` with `requirement`, `section` (file/symbol/plan section/check), `evidence`, and `proposedCorrection` — matching Slice 4's 5-field evidence contract (`severity`, `requirement`, `section`, `evidence`, `proposedCorrection`).

### `workflows/review-implementation.ts` (pure TypeScript)

- **Requirement status contract:**
  - `REQUIREMENT_STATUSES = ["met", "unmet", "unverified"] as const`
  - `requirementEvaluationSchema = z.strictObject({ requirement: nonBlank, status: z.enum(REQUIREMENT_STATUSES), evidence: nonBlank, requirementId: nonBlank.optional() })`
- **Deterministic checks (`IMPLEMENTATION_CHECK_CODES`):**
  - Revision currency (no git subprocesses; operates strictly on supplied revision metadata):
    - `missing_tested_revision` (`major`): `tested_revision` omitted.
    - `unverified_tested_revision` (`major`): `tested_revision` (or `current_revision` when comparing) is an overly short hex prefix (`< 7` hex chars) or an unverifiable symbolic/mutable label (e.g., `HEAD`, `main`, `master`, `current`, `latest`, `local`, `working-tree`, `origin/...`) that cannot establish a concrete commit identity. Ambiguous or unverifiable revision identity remains `unverified` — never assumed matched or upgraded to pass.
    - `stale_tested_revision` (`blocking`): `current_revision` and `tested_revision` are both concrete and do not match (trimmed, case-insensitive; when both are hex SHAs of length ≥ 7, unambiguous prefix match such as a 7-char SHA matching a full 40-char SHA; otherwise exact case-insensitive match).
    - `unverified_dirty_tree` (`major`): `working_tree_dirty === true` (uncommitted/unstaged/untracked changes exist beyond `current_revision`; verification must explicitly prove the current working tree rather than only an earlier clean commit).
  - Optional `plan` inspection (only when `plan` is provided; reuses `inspectPlanStructure` + Enhanced `Acceptance criteria` table inspection without inventing defects on clean plans):
    - `unresolved_open_decisions` (`blocking`)
    - `duplicate_requirement_ids` (`major`)
    - `incomplete_acceptance_rows` (`major`)
    - `unrecorded_acceptance_results` (`major`): Enhanced `Acceptance criteria` rows whose `Result` is still `not run` / blank / placeholder or whose `Evidence` is blank / `—` (never upgraded to pass).
    - `failed_acceptance_results` (`blocking`): Enhanced `Acceptance criteria` rows whose `Result` indicates failure (`fail`, `failed`, `error`, `blocked`).
    - `unchecked_plan_tasks` (`major`): unchecked `- [ ]` checkboxes remaining under `## Tasks`.
- **Revision status summary (`REVISION_STATUSES`):**
  - `"matched"` | `"stale"` | `"unverified_dirty"` | `"missing_tested_revision"` | `"unverified_revision"` | `"uncompared"`
- **Inline size limits (enforced without silent truncation):**
  - `request`: `32,000` chars; `approved_decisions`: `32,000` chars; `changes`: `120,000` chars; `verification`: `64,000` chars; `plan`: `120,000` chars; `language`: `100` chars; `tested_revision` / `current_revision`: `128` chars each; combined inline total (`request` + `approved_decisions` + `changes` + `verification` + `plan`): `240,000` chars.
- **Strict read-only `outputSchema` (`version: 1`, `workflow: "review_implementation"`):**
  - `version: z.literal(1)`
  - `workflow: z.literal("review_implementation")`
  - `language: z.string()`
  - `skillName: z.literal("review-implementation")`
  - `hasProjectRules: z.boolean()`
  - `hasApprovedDecisions: z.boolean()`
  - `hasPlan: z.boolean()`
  - `readOnly: z.literal(true)`
  - `grantsApproval: z.literal(false)`
  - `replacesTaskReviews: z.literal(false)`
  - `planFormat: z.enum(["enhanced", "standard", "unstructured", "none"])`
  - `requirementIds: z.array(z.string())`
  - `testedRevision: z.string().nullable()`
  - `currentRevision: z.string().nullable()`
  - `workingTreeDirty: z.boolean().nullable()`
  - `revisionStatus: z.enum(REVISION_STATUSES)`
  - `structuralChecks: z.array(implementationCheckSchema)`
- **Semantic evaluation instructions (executed by Cursor):**
  - Resolve abbreviated SHAs read-only where possible (e.g., via `git rev-parse --verify <rev>`) before calling `review_implementation`; if a revision identity remains ambiguous or unverifiable, treat revision-dependent verification as `unverified` and never upgrade it to `met` or pass.
  - Compare original `request` + `approved_decisions` (authoritative) against `changes` and `verification` at the stated `tested_revision`.
  - Evaluate every requirement (including Enhanced `requirementIds` when present, plus obligations omitted from the plan) into `met`, `unmet`, or `unverified` with supporting evidence, explicitly distinguishing **missing proof (`unverified`)** from a **demonstrated failure (`unmet`)**.
  - Explicitly check for:
    1. Missing tests for stated requirements (concrete calibration: if the request requires CSV escaping and tests, missing CSV escaping tests must be flagged as `unverified` / `blocking` or `major` gap — never `met`).
    2. Verification run against a stale revision or unverified dirty working tree (concrete calibration: tests passing at an older SHA before later edits are stale evidence and cannot prove requirements `met`).
    3. Changes outside approved scope (unrequested behavior changes, unrelated edits, or drift from approved decisions).
    4. Zero invented findings: if all requirements are implemented within scope and backed by current passing verification at the reviewed revision, report all requirements `met`, zero findings, and recommendation `ready`.
  - Strict boundary: read-only only; never edit files, never run mutating commands, never approve/ship/merge/push work, never replace required per-task spec-compliance or code-quality reviews, and never upgrade a missing or unrun check to pass.

---

## 5. Decisions

| ID | Decision | Rationale |
| --- | --- | --- |
| D1 | Mirror `review_plan` / `story_scope_review` hybrid architecture | Deterministic input validation, revision-currency checks, and optional plan checks run in pure TypeScript on the stdio server; semantic acceptance evaluation runs in Cursor. Keeps zero external LLM calls, zero persistent state, and zero keyword-based quality scores. |
| D2 | Keep `workflows/review-implementation.ts` pure TypeScript with zero `node:fs` and zero `node:child_process` imports | Enforces strict trust boundaries: the server never executes git commands or reads arbitrary workspace artifacts. Only existing `loadProjectRulesSection` runs in `index.ts` when `project_root` is explicitly supplied. |
| D3 | Reuse Slice 4 constants and Markdown helpers via strictly additive exports from `workflows/review-plan.ts` | Prevents drift in `REVIEW_FINDING_SEVERITIES`, `REVIEW_RECOMMENDATIONS`, and fenced-code/table parsing while keeping `review_plan` behavior and schemas 100% unchanged and avoiding premature extra modules. |
| D4 | Encode read-only, non-approval, and non-substitution guarantees in both `outputSchema` (`readOnly: true`, `grantsApproval: false`, `replacesTaskReviews: false`) and prompt instructions | Mirrors `review_plan`'s machine-verifiable boundary guarantees and satisfies Slice 5's strict roadmap obligations. |
| D5 | Separate deterministic automated verification from unobserved manual Cursor trials and non-local CI runs in the PR summary | Required by the v2.0 roadmap (`Completion` & `What counts as release evidence`) and established in Slice 4's PR summary. |
| D6 | Inline artifact inputs resolved read-only by Cursor (OD-1 = A) | Required `request`, `changes`, `verification`, `language` plus optional `approved_decisions`, `plan`, `tested_revision`, `current_revision`, `working_tree_dirty`, `project_root`, `target_paths`. Matches `review_plan` ergonomics with zero server-side git/file reads. |
| D7 | Bundled skill `review-implementation` with literal shortcut `RPBW-REVIEW-IMPL:` (OD-2 = A) | Deferred ahead of plain `RPBW` in `skills/rpbw/SKILL.md`; plain `RPBW Review …` continues selecting Standard. |
| D8 | Non-truncating inline size limits with 240,000-char combined ceiling (OD-3 = A) | `request` 32k, `approved_decisions` 32k, `changes` 120k, `verification` 64k, `plan` 120k, `language` 100, revisions 128 each, combined inline total 240,000 chars — rejected explicitly on overflow without silent truncation. |
| D9 | Optional revision metadata with deterministic checks + Cursor SHA resolution rule (OD-4 = A + refinement) | Optional `tested_revision`, `current_revision`, `working_tree_dirty`; server flags `missing_tested_revision`, `unverified_tested_revision` (e.g., `<7`-char hex prefix or mutable/symbolic ref like `HEAD`/`main`), `stale_tested_revision`, and `unverified_dirty_tree`. Cursor resolves abbreviated SHAs read-only where possible; ambiguous or unverifiable revision identity must remain `unverified`. |
| D10 | Deterministic Enhanced `Acceptance criteria` / `Tasks` / `Open decisions` inspection + Slice 4 contract reuse (OD-5 = A) | Extracts `requirementIds` and checks `unrecorded_acceptance_results`, `failed_acceptance_results`, `duplicate_requirement_ids`, `incomplete_acceptance_rows`, `unchecked_plan_tasks`, and `unresolved_open_decisions` when `plan` is provided; reuses `REVIEW_FINDING_SEVERITIES` & `REVIEW_RECOMMENDATIONS` with generalized `section` on `implementationFindingSchema` while leaving `review_plan`'s `planSection` untouched. |
| D11 | Keep version `1.3.0` and update `skills/review-plan/SKILL.md` line 85 cross-link (OD-6 = A) | Keeps `package.json`, lockfile, `SERVER_VERSION`, and `compare-workflows.ts` aligned until coordinated v2.0 release while pointing `review-plan`'s "When not to use" note to `review-implementation` (`RPBW-REVIEW-IMPL:`). |

---

## 6. Open decisions

> All open design decisions below are **resolved** per user approval. Ready for Gate 2 review.

| ID | Topic | Resolution | Status |
| --- | --- | --- | --- |
| OD-1 | **Inline artifact inputs vs. git/diff context resolved by the agent** | **Option A** — Strictly inline inputs resolved read-only by Cursor first (`request`, `changes`, `verification`, `language`, optional `approved_decisions`, `plan`, `tested_revision`, `current_revision`, `working_tree_dirty`, `project_root`, `target_paths`); zero server-side git/file reads. | **Resolved** (D6) |
| OD-2 | **Skill name & chat shortcut naming** | **Option A** — Skill `review-implementation`, literal shortcut `RPBW-REVIEW-IMPL:` deferred ahead of plain `RPBW` in `skills/rpbw/SKILL.md` (plain `RPBW Review …` continues selecting Standard). | **Resolved** (D7) |
| OD-3 | **Inline input size limits (enforced without silent truncation)** | **Option A** — `request`: 32,000; `approved_decisions`: 32,000; `changes`: 120,000; `verification`: 64,000; `plan`: 120,000; `language`: 100; `tested_revision`/`current_revision`: 128 each; combined inline total: `240,000` chars without silent truncation. | **Resolved** (D8) |
| OD-4 | **What counts as `"tested revision"` & stale-revision detection** | **Option A + refinement** — Optional `tested_revision`, `current_revision`, `working_tree_dirty` with deterministic `missing_tested_revision`, `unverified_tested_revision`, `stale_tested_revision`, and `unverified_dirty_tree` checks; Cursor must resolve abbreviated SHAs read-only where possible, and any ambiguous or unverifiable revision identity must remain `unverified`. | **Resolved** (D9) |
| OD-5 | **Interaction with Enhanced `Acceptance criteria` rows & Slice 4 finding/recommendation reuse** | **Option A** — Deterministic `Acceptance criteria` / `Tasks` / `Open decisions` inspection when `plan` is provided; reuse `REVIEW_FINDING_SEVERITIES`, `REVIEW_RECOMMENDATIONS`, `REQUIREMENT_STATUSES` (`met`/`unmet`/`unverified`), and `implementationFindingSchema` (`section`) without changing `review_plan`'s `planSection`. | **Resolved** (D10) |
| OD-6 | **Package version & `skills/review-plan/SKILL.md` cross-link** | **Option A** — Keep package/server version at `1.3.0` and update line 85 of `skills/review-plan/SKILL.md` to reference `review-implementation` (`RPBW-REVIEW-IMPL:`). | **Resolved** (D11) |

---

## 7. Scope boundary

### New files

- `workflows/review-implementation.ts`
- `skills/review-implementation/SKILL.md`
- `tests/review-implementation.test.ts`
- `docs/pr/2026-12-19-review-implementation.md` (Phase 3 completion)

### Modified files

- `workflows/review-plan.ts` (strictly additive exports of existing pure helpers; zero behavior/schema change to `review_plan`)
- `index.ts` (register `review_implementation` tool and export `buildReviewImplementationPack`)
- `skills/rpbw/SKILL.md` (defer `RPBW-REVIEW-IMPL:` before plain `RPBW` + add entry under `When not to use`)
- `skills/review-plan/SKILL.md` (update line 85 "When not to use" cross-link to `review-implementation` / `RPBW-REVIEW-IMPL:` per D11)
- `scripts/install-skills.ps1` (add `'review-implementation'` to skill list)
- `.github/workflows/ci.yml` (add `'review-implementation'` to Windows installer verification loop)
- `README.md` (document `review_implementation`, shortcut, size limits, upgrade loop, and output schema row)
- `tests/pack-format.test.ts` (add `buildReviewImplementationPack` tests)
- `tests/mcp-stdio.test.ts` (update sorted tool list 6 → 7, verify `review_implementation` schemas, happy paths, revision checks, marker safety, and error recovery)
- `tests/repo-root.test.ts` (add `review-implementation` skill contract and `rpbw` routing-order tests)
- `tests/invoice-cases.ts` (update `candidate` tool list 6 → 7 while keeping `v1.1` 4-tool list unchanged)

---

## 8. Out of scope

- Slice 6 (`debug_workflow`) or any other future roadmap slice
- External LLM API calls, API keys, new runtime dependencies, or persistent server-side state
- Server-side git command execution (`child_process`) or server-side reading of request/diff/plan/log files (`node:fs` in workflow module)
- Keyword-based quality scores or heuristics
- Modifying repository files, approving/shipping work, replacing required per-task spec-compliance or code-quality reviews, or automatically running implementation reviews
- Pushing branches, opening/merging PRs, or publishing to npm

---

## 9. Tasks

- [x] **T1 — Export shared helpers from `workflows/review-plan.ts` and implement `workflows/review-implementation.ts` + unit tests (`tests/review-implementation.test.ts`)**
  - **Paths:** `workflows/review-plan.ts`, `workflows/review-implementation.ts`, `tests/review-implementation.test.ts`
  - **Context7-verified Zod v4 snippet (`z.strictObject` + `.superRefine` without `ctx.path`):**
    ```ts
    export const MAX_IMPL_REQUEST_CHARS = 32_000;
    export const MAX_IMPL_DECISIONS_CHARS = 32_000;
    export const MAX_IMPL_CHANGES_CHARS = 120_000;
    export const MAX_IMPL_VERIFICATION_CHARS = 64_000;
    export const MAX_IMPL_PLAN_CHARS = 120_000;
    export const MAX_IMPL_LANGUAGE_CHARS = 100;
    export const MAX_IMPL_REVISION_CHARS = 128;
    export const MAX_IMPL_TOTAL_INLINE_CHARS = 240_000;

    export function createReviewImplementationInputSchema(
      projectRootSchema: z.ZodType<string>,
      targetPathsSchema: z.ZodType<string[] | undefined>,
    ) {
      return z
        .strictObject({
          request: nonBlank.max(MAX_IMPL_REQUEST_CHARS, `request exceeds the ${MAX_IMPL_REQUEST_CHARS}-character limit; inline inputs are not silently truncated`),
          changes: nonBlank.max(MAX_IMPL_CHANGES_CHARS, `changes exceeds the ${MAX_IMPL_CHANGES_CHARS}-character limit; inline inputs are not silently truncated`),
          verification: nonBlank.max(MAX_IMPL_VERIFICATION_CHARS, `verification exceeds the ${MAX_IMPL_VERIFICATION_CHARS}-character limit; inline inputs are not silently truncated`),
          language: nonBlank.max(MAX_IMPL_LANGUAGE_CHARS, `language exceeds the ${MAX_IMPL_LANGUAGE_CHARS}-character limit; inline inputs are not silently truncated`),
          approved_decisions: nonBlank.max(MAX_IMPL_DECISIONS_CHARS, `approved_decisions exceeds the ${MAX_IMPL_DECISIONS_CHARS}-character limit; inline inputs are not silently truncated`).optional(),
          plan: nonBlank.max(MAX_IMPL_PLAN_CHARS, `plan exceeds the ${MAX_IMPL_PLAN_CHARS}-character limit; inline inputs are not silently truncated`).optional(),
          tested_revision: nonBlank.max(MAX_IMPL_REVISION_CHARS, `tested_revision exceeds the ${MAX_IMPL_REVISION_CHARS}-character limit; inline inputs are not silently truncated`).optional(),
          current_revision: nonBlank.max(MAX_IMPL_REVISION_CHARS, `current_revision exceeds the ${MAX_IMPL_REVISION_CHARS}-character limit; inline inputs are not silently truncated`).optional(),
          working_tree_dirty: z.boolean().optional(),
          project_root: projectRootSchema.optional(),
          target_paths: targetPathsSchema,
        })
        .superRefine((value, ctx) => {
          if (value.target_paths && !value.project_root) {
            ctx.addIssue({ code: "custom", path: ["target_paths"], message: "target_paths requires project_root" });
          }
          const totalChars =
            value.request.length +
            value.changes.length +
            value.verification.length +
            (value.approved_decisions?.length ?? 0) +
            (value.plan?.length ?? 0);
          if (totalChars > MAX_IMPL_TOTAL_INLINE_CHARS) {
            ctx.addIssue({
              code: "custom",
              path: ["changes"],
              message: `Combined inline inputs (${totalChars} characters) exceed the ${MAX_IMPL_TOTAL_INLINE_CHARS}-character limit; inline inputs are not silently truncated`,
            });
          }
        });
    }
    ```
  - **Implementation details:**
    - Export `stripFencedCodeBlocks`, `extractMarkdownTables`, `normalizeHeader`, `isBlankOrPlaceholder`, and `cleanRequirementId` from `workflows/review-plan.ts` (strictly additive; no changes to existing `review-plan` logic).
    - Implement `REQUIREMENT_STATUSES`, `requirementEvaluationSchema`, `implementationFindingSchema`, `REVISION_STATUSES`, `IMPLEMENTATION_CHECK_CODES`, `implementationCheckSchema`, `reviewImplementationOutputShape`, `reviewImplementationOutputSchema`, `inspectImplementationContext` (revision currency including `missing_tested_revision`, `unverified_tested_revision` for `<7`-char hex prefixes or mutable/symbolic refs, `stale_tested_revision`, and `unverified_dirty_tree` + optional plan Acceptance criteria / Tasks / Open decisions checks, sorted by `REVIEW_FINDING_SEVERITIES` rank then check code), and `buildReviewImplementationSections`.
    - Ensure generated `nextSteps`, `system`, and `user` sections enforce: resolving abbreviated SHAs read-only where possible and keeping ambiguous/unverifiable revision identity `unverified`, comparison against original request + approved decisions, `met` / `unmet` / `unverified` classification distinguishing missing proof from demonstrated failure, concrete calibration (missing CSV escaping tests, stale revision verification, out-of-scope changes, zero invented findings on clean work), Slice 4 standardized findings + overall recommendation, and strict read-only / non-approval / non-substitution / never-upgrade-missing-check boundaries.
  - **Tests (`tests/review-implementation.test.ts`):** Mirror `tests/review-plan.test.ts` — verify schemas, exact size limits without silent truncation, revision matching (full/≥7-char SHA prefix, `<7`-char ambiguous hex prefix, mutable symbolic refs like `HEAD`/`main`, stale mismatch, missing tested revision, dirty tree), Enhanced/Standard/unstructured/absent plan handling (`not run` rows, failed rows, duplicate IDs, incomplete rows, unchecked tasks, unresolved open decisions, fenced-code safety), prompt invariants, zero quality score fields, and source-text purity test confirming zero `node:fs` or `node:child_process` imports.
  - **Check:** `npx tsx --test tests/review-implementation.test.ts tests/review-plan.test.ts`

- [x] **T2 — Wire `review_implementation` into `index.ts` and add pack-format tests (`tests/pack-format.test.ts`)**
  - **Paths:** `index.ts`, `tests/pack-format.test.ts`
  - **Context7-verified `@modelcontextprotocol/sdk` v1.32.2 snippet (`server.registerTool`):**
    ```ts
    server.registerTool(
      "review_implementation",
      {
        title: "Review Implementation",
        description:
          "Read-only acceptance review comparing the original request and approved decisions against implementation changes and verification evidence at the tested revision. Never edits files, grants approval, or replaces required per-task reviews.",
        inputSchema: createReviewImplementationInputSchema(projectRootSchema, targetPathsSchema),
        outputSchema: reviewImplementationOutputShape,
      },
      async (args) => {
        try {
          const parts = buildReviewImplementationParts({
            request: args.request,
            changes: args.changes,
            verification: args.verification,
            language: args.language,
            approvedDecisions: args.approved_decisions,
            plan: args.plan,
            testedRevision: args.tested_revision,
            currentRevision: args.current_revision,
            workingTreeDirty: args.working_tree_dirty,
            projectRoot: args.project_root,
            targetPaths: args.target_paths,
          });
          return packResult(parts);
        } catch (err) {
          return toolError(err instanceof Error ? err.message : String(err));
        }
      },
    );
    ```
  - **Implementation details:** Export `buildReviewImplementationPack` mirroring `buildReviewPlanPack`; load bundled skill `review-implementation`; load project rules only when `projectRoot` is provided; reject orphan `targetPaths`.
  - **Tests (`tests/pack-format.test.ts`):** Verify delegation pack framing, `version: 1` payload flags (`readOnly: true`, `grantsApproval: false`, `replacesTaskReviews: false`), mandatory contract strings, optional project-rule loading, and orphan `targetPaths` rejection.
  - **Check:** `npx tsx --test tests/pack-format.test.ts tests/review-implementation.test.ts`

- [x] **T3 — Author opt-in bundled skill `skills/review-implementation/SKILL.md`, update `skills/rpbw/SKILL.md`, and update `skills/review-plan/SKILL.md` cross-link**
  - **Paths:** `skills/review-implementation/SKILL.md`, `skills/rpbw/SKILL.md`, `skills/review-plan/SKILL.md`
  - **Implementation details:**
    - Mirror `skills/review-plan/SKILL.md`: YAML front matter (`name: review-implementation`), explicit opt-in shortcut `RPBW-REVIEW-IMPL:`, thin read-only orchestration (agent collects original request, approved decisions, read-only git diff/status/HEAD, resolves abbreviated SHAs read-only via e.g. `git rev-parse --verify` where possible and keeps ambiguous/unverifiable revision identity `unverified`, collects verification commands & outputs with tested revision, and optional plan; never asks MCP server to read files or run git; checks tool availability instead of fabricating), output template showing `## Requirement Assessment` (`met` | `unmet` | `unverified` table/list), `## Findings` (impact-ordered Slice 4 schema), and `## Overall recommendation` (`ready` | `needs_revision` | `blocked`), calibration bullets (missing CSV escaping tests, stale revision, out-of-scope edits, zero invented defects), and hard read-only / non-approval / non-substitution stop.
    - Add `RPBW-REVIEW-IMPL:` deferral bullet in `skills/rpbw/SKILL.md` **before** plain `RPBW` so `RPBW Review …` continues selecting Standard, and list `review-implementation` under `When not to use`.
    - Update line 85 of `skills/review-plan/SKILL.md` from `(reserved for a future slice)` to reference `review-implementation` (`RPBW-REVIEW-IMPL:`).
  - **Check:** `npx tsx --test tests/repo-root.test.ts tests/workflow-parity.test.ts`

- [x] **T4 — Update skill installer, CI workflow, and `README.md`**
  - **Paths:** `scripts/install-skills.ps1`, `.github/workflows/ci.yml`, `README.md`
  - **Implementation details:**
    - Add `'review-implementation'` to the skill array in `scripts/install-skills.ps1` and the Windows installer verification loop in `.github/workflows/ci.yml`.
    - Update `README.md`: server tool listing, `Optional Cursor skills` manual-merge `foreach` loop, `Choose a tool` table, new `Review completed work` subsection (shortcut, JSON example, non-truncating size limits, hybrid model, `met`/`unmet`/`unverified` + findings + strict boundaries, upgrade note), `MCP tool results` table, and `Planning v2.0` Slice 5 reference.
  - **Check:** `npm run build` and Windows temp-dir `./scripts/install-skills.ps1 -Destination <temp>` smoke test + non-overwrite check.

- [x] **T5 — Add MCP stdio integration, skill contract, and candidate tool-list tests**
  - **Paths:** `tests/mcp-stdio.test.ts`, `tests/repo-root.test.ts`, `tests/invoice-cases.ts`
  - **Implementation details:**
    - Update `tests/mcp-stdio.test.ts`: 7 tools (`review_implementation` in sorted list), `outputSchema` assertions, `additionalProperties: false`, happy paths (with/without `plan`, `approved_decisions`, `project_root` + `target_paths`), stale-revision / missing-tested-revision / dirty-tree deterministic checks, embedded `BEGIN_PAYLOAD_JSON` marker safety, and oversized/invalid input error recovery (`isError: true`, no `structuredContent`).
    - Update `tests/repo-root.test.ts`: `loadBundledSkill("review-implementation")` contract assertions (front matter, shortcut, `met`/`unmet`/`unverified`, Slice 4 finding format, calibration, read-only / non-approval / non-substitution boundaries) and `rpbw` routing-order assertion (`implDeferralIndex < plainRpbwIndex`).
    - Update `tests/invoice-cases.ts`: add `"review_implementation"` to the `candidate` tool list only (keep `"v1.1"` at 4 tools).
  - **Check:** `npx tsx --test tests/mcp-stdio.test.ts tests/repo-root.test.ts tests/invoice.test.ts`

- [x] **T6 — Final verification, independent acceptance review, and PR summary**
  - **Paths:** `docs/plans/2026-12-19-review-implementation.md` (update `Acceptance criteria` results & evidence), `docs/pr/2026-12-19-review-implementation.md`
  - **Implementation details:**
    - Run every acceptance command on the final working tree: `npm run build`, `npm test`, `npm pack --dry-run`, Windows temp-dir skill installer smoke + customization preservation check, and `git status`.
    - Dispatch a fresh independent reviewer starting from the original user request and approved decisions against the full git diff, command outputs, and every `Acceptance criteria` row (`R01`–`R19`).
    - Draft `docs/pr/2026-12-19-review-implementation.md` with why-focused capability bullets, deterministic verification evidence table, and separate unobserved evidence section (manual Cursor trials & non-local CI matrix). Do not push, merge, or publish.
  - **Check:** All acceptance commands pass (exit 0) and independent review passes with zero blocking findings.

---

## 10. Agent handoff

Passive sizing only — **create no handoff file by default**. Natural checkpoint boundaries during Phase 3 (each only after passing task checks, spec-compliance review, and code-quality review):

1. **After T2:** Core `workflows/review-implementation.ts`, `index.ts` wiring, and unit + pack tests complete.
2. **After T4:** Bundled skill, `rpbw` routing, installer, CI, and `README.md` complete.
3. **After T5:** Full MCP stdio, skill contract, and candidate inventory tests passing; ready for T6 final verification and PR summary.

Only if the user explicitly requests a handoff, pause the workflow and save `docs/handoffs/2026-12-19-review-implementation.md` recording the current phase, pending gate, scope, references, and both required tables:

| Branch and SHA | Working changes | Approved gates and plan revision | Exact next action |
| --- | --- | --- | --- |
| `<branch and HEAD SHA>` | `<staged, unstaged, untracked>` | `<gates + plan path & revision>` | `<single verified next action>` |

| Completed tasks | Pending checks and reviews | Evidence and revision | Blockers |
| --- | --- | --- | --- |
| `<checked tasks>` | `<remaining checks & spec/quality reviews>` | `<command, result, tested revision>` | `<open blockers or none>` |

Mark unknowns explicitly. On resume, respect Gate 0 before repository research, reconcile `git status`, staged/unstaged diffs, and recent commits against plan checkboxes, evidence, and approvals, preserve local work, report material discrepancies before editing, rerun stale checks/reviews when authorized, preserve approvals only for unchanged approved scope, seek fresh approval for changed scope/tradeoffs/uncertain approvals, keep unresolved Open Decisions blocking Gate 2 and Phase 3, and resume the verified next action under existing gates.

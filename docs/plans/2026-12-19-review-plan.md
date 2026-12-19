# Plan: v2.0 Slice 4 — `review_plan`

**Profile:** `enhanced` | **Starting revision:** `5abe1f7aadfe95c04d56f7fd44a52c4ecc179724` (`master`) | **Roadmap:** [v2.0 Adaptive Workflows](../roadmap/v2.0-adaptive-workflows.md) | **Gates:** Gate 0 approved (`go`), Gate 1 approved (`go`), Gate 2 approved (`go`) — Phase 3 complete (local only; no push, merge, or publish)

---

## 1. Goal

Implement v2.0 Slice 4 (`review_plan`) of `rb15297/prompt-engineer-workflow` in TypeScript as a standalone, strictly read-only MCP tool over stdio plus one dedicated opt-in Cursor skill (`skills/review-plan/SKILL.md`, shortcut `RPBW-REVIEW-PLAN:`).

`review_plan` catches missing scope, contradictions, and unresolved blocking decisions before Gate 2 using a **hybrid architecture following the `story_scope_review` pattern**:

- **Local MCP server (`workflows/review-plan.ts` + `index.ts`):** Validates required inline `request` and complete `plan` text plus optional approved `clarifications` and optional project-rule context (`project_root`, `target_paths`); enforces documented size limits without silent truncation; performs zero server-side artifact file reads, zero external LLM calls, zero persistent state, and zero keyword-based quality scoring; preserves compatibility with both Standard and Enhanced plans; extracts and reuses Enhanced requirement IDs when present; performs deterministic structural checks where reliable; and returns a structured read-only review prompt and versioned metadata (`version: 1`, `workflow: "review_plan"`).
- **Calling agent (Cursor):** Independently evaluates **Completeness**, **Correctness**, **Scope**, **Verification**, **Dependencies**, and **Decisions** with the original request remaining authoritative even when the plan has its own acceptance criteria; emits impact-ordered standardized findings (`blocking`, `major`, `minor`, `suggestion`; affected requirement; plan section; supporting evidence; proposed correction) and an overall recommendation (`ready`, `needs_revision`, `blocked`) reusable by Slice 5 (`review_implementation`); flags scope narrowing such as exporting only the visible page against a request for all filtered pages; produces no invented findings for a complete plan; and stops read-only without editing files, starting implementation, or granting Gate 2 approval.
- **Bundled skill, docs, packaging, installer, and tests:** Adds one opt-in `review-plan` skill (`RPBW-REVIEW-PLAN:`) as a thin orchestration layer, updates `README.md`, `scripts/install-skills.ps1`, skill routing in `skills/rpbw/SKILL.md`, and deterministic automated tests while keeping existing tools, workflows, and manual Cursor trial reporting intact. Do not push, merge, or publish.

---

## 2. Acceptance criteria

### Verification commands

- `npm run build` — compiles `index.ts` and `workflows/*.ts` into `dist/` cleanly with zero TypeScript errors.
- `npm test` — compiles and runs all `tests/*.test.ts` suites (unit tests, MCP stdio integration tests, rule loader, repo-root/skill contracts, invoice regression, workflow comparison, and workflow parity). *(Note: local Windows Node `v22.14.0` baseline failure in `readLocalFile` is tracked in OD-1 below.)*
- `npx tsx --test tests/review-plan.test.ts` — validates `review_plan` input validation, documented size limits without silent truncation, deterministic structural checks, Enhanced requirement-ID reuse, Standard/Enhanced/unstructured compatibility, standardized finding/recommendation schema constants, prompt instructions, and read-only/Gate 2 invariants.
- `npx tsx --test tests/mcp-stdio.test.ts tests/repo-root.test.ts tests/pack-format.test.ts tests/invoice.test.ts tests/workflow-parity.test.ts tests/workflow-comparison.test.ts` — verifies MCP stdio contract, 6-tool inventory, bundled skill contracts, and non-regression of all existing tools and packs.
- `npm pack --dry-run` — confirms the distributable archive includes `dist/workflows/review-plan.js`, `dist/workflows/review-plan.js.map`, `skills/review-plan/SKILL.md`, and `scripts/install-skills.ps1`.
- PowerShell installer smoke check on Windows (in a temp directory): `./scripts/install-skills.ps1 -Destination <temp>` installs all 5 skills including `review-plan/SKILL.md` and preserves customized existing skills on rerun without overwriting.

### Requirement traceability table

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R01 | Hybrid architecture following `story_scope_review`: deterministic local server validation/structural checks + review methodology, semantic reasoning by Cursor; no external LLM calls, API keys, extra model deps, or persistent state | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts` + static inspection of `package.json` & `workflows/review-plan.ts` | pass | `npm test` 109/109 pass (1 Win symlink skip) on `5abe1f7`+working tree; `package.json` untouched; `workflows/review-plan.ts` pure Zod-only TS |
| R02 | No keyword-based semantic quality scores in server logic or metadata | T1 | `npx tsx --test tests/review-plan.test.ts` + inspection of `workflows/review-plan.ts` | pass | `tests/review-plan.test.ts` 11/11 pass; spec & quality reviews confirmed zero quality score fields/logic |
| R03 | Accept required inline `request` and complete `plan` text plus required `language`, rejecting blank/missing values | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts` | pass | Verified in unit (`tests/review-plan.test.ts`) and MCP stdio (`tests/mcp-stdio.test.ts`) |
| R04 | Accept optional approved `clarifications` inline text and optional existing project-rule context (`project_root`, `target_paths`), rejecting `target_paths` without `project_root` | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts` | pass | Verified in unit, pack-format (`tests/pack-format.test.ts`), and MCP stdio (`tests/mcp-stdio.test.ts`) |
| R05 | Enforce documented size limits on inline inputs (`request`, `plan`, `clarifications`, combined total) **without silent truncation** | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts` | pass | Exact boundary & non-truncation messaging verified in `tests/review-plan.test.ts` and `tests/mcp-stdio.test.ts`; docs aligned in `README.md` |
| R06 | Zero server-side artifact file reads (calling agent resolves file references before invoking `review_plan`; `project_root` loads only existing project rules) | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts tests/pack-format.test.ts` | pass | Input schema accepts inline text only (no plan/request paths); `workflows/review-plan.ts` has zero `node:fs` imports (`tests/review-plan.test.ts`); `tests/mcp-stdio.test.ts` & `tests/pack-format.test.ts` confirm no project rules load when `project_root` is omitted |
| R07 | Preserve compatibility with both Standard and Enhanced plans (and unstructured plans without crashing) | T1 | `npx tsx --test tests/review-plan.test.ts` | pass | Enhanced, Standard, and unstructured plans verified in `tests/review-plan.test.ts` and `tests/mcp-stdio.test.ts` |
| R08 | Reuse Enhanced requirement IDs from `Acceptance criteria` table when present (in prompt instructions and `structuredContent.requirementIds`) | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts` | pass | Verified extraction & prompt/payload reuse in `tests/review-plan.test.ts` and `tests/mcp-stdio.test.ts` |
| R09 | Perform reliable deterministic structural checks (missing/misordered Phase 2 sections, unresolved Open Decisions, duplicate requirement IDs, incomplete Acceptance criteria rows, missing task checkboxes) without inventing defects on a complete plan | T1 | `npx tsx --test tests/review-plan.test.ts` | pass | Clean Enhanced/Standard plans return `structuralChecks: []`; all 6 structural check codes & fenced-code safety verified in `tests/review-plan.test.ts` |
| R10 | Generated review prompt instructs Cursor to independently evaluate all six dimensions: Completeness, Correctness, Scope, Verification, Dependencies, and Decisions | T1, T2 | `npx tsx --test tests/review-plan.test.ts tests/pack-format.test.ts` | pass | Verified in `tests/review-plan.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R11 | Generated review prompt keeps the original request (and approved clarifications) authoritative even when the plan contains its own acceptance criteria | T1, T2 | `npx tsx --test tests/review-plan.test.ts` | pass | Verified in `tests/review-plan.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R12 | Standardize review output format (reusable by Slice 5): findings ordered by impact with severity (`blocking`, `major`, `minor`, `suggestion`), affected requirement, plan section, supporting evidence, proposed correction, and overall recommendation (`ready`, `needs_revision`, `blocked`) | T1, T3 | `npx tsx --test tests/review-plan.test.ts tests/repo-root.test.ts` | pass | Verified in `tests/review-plan.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R13 | Review methodology explicitly instructs flagging scope narrowing (visible-page export vs request for all filtered pages as a `blocking` scope mismatch) and producing zero invented findings for a complete plan | T1, T3 | `npx tsx --test tests/review-plan.test.ts tests/repo-root.test.ts` | pass | Verified in `tests/review-plan.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R14 | Preserve strict read-only and Gate 2 approval boundaries: never modify the plan, begin implementation, or grant Gate 2 approval (`readOnly: true`, `grantsGate2Approval: false` in metadata + explicit instructions) | T1, T2, T3 | `npx tsx --test tests/review-plan.test.ts tests/mcp-stdio.test.ts tests/repo-root.test.ts` | pass | Verified in `tests/review-plan.test.ts`, `tests/mcp-stdio.test.ts`, `tests/pack-format.test.ts`, and `tests/repo-root.test.ts` |
| R15 | Advertise `review_plan` with `additionalProperties: false`, explicit `version: 1` `outputSchema`, `BEGIN_PAYLOAD_JSON`/`END_PAYLOAD_JSON` trailer matching `structuredContent`, and marker-in-input safety | T2, T5 | `npx tsx --test tests/mcp-stdio.test.ts` | pass | Verified in `tests/mcp-stdio.test.ts` (all 6 tools advertise `additionalProperties: false`, exact `outputSchema`, embedded marker parity) |
| R16 | Add one dedicated, opt-in bundled `review-plan` Cursor skill (`skills/review-plan/SKILL.md`) with explicit `RPBW-REVIEW-PLAN:` shortcut as a thin orchestration layer that resolves artifacts, calls `review_plan`, presents findings, and stops | T3, T5 | `npx tsx --test tests/repo-root.test.ts` | pass | Verified via `loadBundledSkill("review-plan")` in `tests/repo-root.test.ts` |
| R17 | Defer `RPBW-REVIEW-PLAN:` in `skills/rpbw/SKILL.md` before plain `RPBW` so plain `RPBW Review …` continues to select Standard; introduce no automatic plan reviews, unrelated skill refactoring, or future-slice functionality | T3, T5 | `npx tsx --test tests/repo-root.test.ts tests/workflow-parity.test.ts` | pass | Verified deferral order in `tests/repo-root.test.ts`; parity digests pass in `tests/workflow-parity.test.ts` |
| R18 | Update `README.md`, `scripts/install-skills.ps1`, packaging verification (`npm pack --dry-run`), and CI installer coverage (`.github/workflows/ci.yml` verifying all 5 skills, OD-2 = A) | T4, T6 | `npm pack --dry-run` + PowerShell installer temp-dir smoke test + `.github/workflows/ci.yml` inspection | pass | `npm pack --dry-run` (23 files incl. `dist/workflows/review-plan.js`, `.map`, `skills/review-plan/SKILL.md`); Windows temp-dir installer smoke test passed (all 5 skills + non-overwrite); CI updated & reviewed |
| R19 | Preserve all existing tools, schemas, shortcuts, workflows, and parity (`rpbw`, `rewrite_plan_build_workflow`, `rewrite_coding_prompt`, `story_scope_review`, `rpbw_resume`) | T5, T6 | `npm test` (including `workflow-parity.test.ts`, `workflow-comparison.test.ts`, `invoice.test.ts`) | pass | Full `npm test`: 110 tests (109 pass, 0 fail, 1 Win symlink skip); all 36 workflow comparisons, parity digests, invoice & resume suites pass |
| R20 | Keep deterministic automated checks separate from manual Cursor trial evaluation; report unobserved live Cursor behavior separately | T6 | PR summary verification & evidence tables in `docs/pr/2026-12-19-review-plan.md` | pass | Independent acceptance review passed; PR summary saved at `docs/pr/2026-12-19-review-plan.md` explicitly separating deterministic checks from unobserved live Cursor trials & CI matrix |
| R21 | Do not push, merge, or publish | T6 | `git status` & no remote git/npm publish calls | pass | Local working tree on `master` at `5abe1f7`; zero push, merge, or publish operations performed |
| R22 | Bounded Windows compatibility fix in `index.ts:readLocalFile` (OD-1 = A): tolerate `lstatSync().dev === 0n` on Windows while preserving regular-file, symlink, and `ino` verification so full `npm test` passes on Windows Node `v22.14.0` and Ubuntu | T2, T5, T6 | `npm test` (including `rules-loader.test.ts` & `repo-root.test.ts` symlink rejection tests) | pass | Full `npm test`: 109/109 pass (0 fail) on Windows Node `v22.14.0`, including changed-file & symlink rejection tests |

---

## 3. Research context

### Baseline checks (Phase 1 read-only)

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| `5abe1f7` | `git status --short` | pass (clean) | None |
| `5abe1f7` | `npx tsc --noEmit` | pass (exit 0) | None |
| `5abe1f7` | `npx tsx --test "tests/*.test.ts"` | **fail** (35 pass, 49 fail, 1 skipped) | Pre-existing Windows / Node `v22.14.0` failure in `index.ts:44-60` (`readLocalFile`): `fs.lstatSync(file, { bigint: true }).dev` returns `0n` while `fs.fstatSync(fd, { bigint: true }).dev` returns `115581815n` (with matching `ino`), throwing `Error: File changed while opening it` on skill and rule reads. 1 test skipped on Windows symlink shim. |
| `5abe1f7` | `npm run build` | pass (exit 0) | Ran immediately after Gate 2 approval before implementation edits. |
| `5abe1f7` | `npm test` | **fail** (exit 1: 35 pass, 49 fail, 1 skipped) | Ran immediately after Gate 2 approval before edits; identical pre-existing Windows Node `v22.14.0` `readLocalFile` failure (`lstatSync.dev === 0n` vs `fstatSync.dev`), targeted for bounded fix in T2 (D11 / R22). |
| `5abe1f7` | `npm pack --dry-run` | pass (exit 0, 20 files) | Ran immediately after Gate 2 approval before edits; baseline tarball contains 20 files (4 bundled skills, 6 `dist/workflows/` files + maps). |

### Reference implementations

| Layer | Reference file | Pattern to mirror |
| --- | --- | --- |
| MCP registration & pack builder | `index.ts` (`story_scope_review`, `buildStoryScopeReviewParts`, `toolInput`, `packResult`, `toolError`) | Register via `server.registerTool` with Zod v4 `inputSchema` advertising `additionalProperties: false` and explicit `outputSchema`; load bundled skill + optional project rules; wrap handler in `try/catch` returning `toolError` on failure and `packResult` (`content[0].text` + matching `structuredContent`) on success. |
| Workflow module & Zod v4 schemas | `workflows/resume.ts` | Isolate domain validation, pure deterministic analysis, and typed output schemas in `workflows/<name>.ts`; export schemas and pure functions for direct unit testing; import from `index.ts` so `tsconfig.json` emits `dist/workflows/<name>.js`. |
| Enhanced plan template | `workflows/enhanced.ts` | Canonical 10-section Phase 2 order (`Goal` through `Agent handoff`), `Acceptance criteria` table (`ID \| Original requirement \| Task \| Check \| Result \| Evidence`), and `Open decisions` Gate 2 blocking rules. |
| Bundled standalone skill | `skills/story-scope-review/SKILL.md` | YAML front matter (`name`, `description`), read-only scope rules, output template, explicit stop and approval boundaries. |
| Shortcut routing | `skills/rpbw/SKILL.md` | Check distinct hyphenated shortcuts (`RPBW-RESUME:`, `RPBW-REVIEW-PLAN:`, `RPBW-AUTO:`, `RPBW+`) before plain `RPBW` so plain `RPBW` always stays Standard. |
| Skill installer | `scripts/install-skills.ps1` | `SupportsShouldProcess`, hardcoded skill name list, SHA-256 hash comparison skipping existing files without overwriting. |
| Unit tests | `tests/resume.test.ts`, `tests/pack-format.test.ts` | `node:test` + `node:assert/strict`, importing pure module functions and pack builders directly. |
| MCP stdio & skill tests | `tests/mcp-stdio.test.ts`, `tests/repo-root.test.ts`, `tests/invoice-cases.ts` | Spawn `dist/index.js` via `StdioClientTransport`, validate `listTools` (`additionalProperties: false`, `outputSchema`), check last-3-line `BEGIN_PAYLOAD_JSON` / `structuredContent` parity, assert `isError: true` with no `structuredContent` on errors, and verify bundled skill contracts. |

### Conventions, constraints, and risks

- **Conventions:** ESM (`"type": "module"`), Node `>=22`, `tsconfig.json` compiles `include: ["index.ts"]` plus imported `workflows/*.ts` into `dist/`, `package.json` `"files"` already ships `dist/workflows/` and `skills/`. `SERVER_VERSION`, `package.json`, and `package-lock.json` remain at `1.3.0`.
- **Constraints:** `tests/mcp-stdio.test.ts` and `tests/invoice-cases.ts` assert the exact sorted candidate tool list (currently 5 tools); both must be updated cleanly to 6 tools while preserving the 4-tool v1.1 list and 36-case workflow comparison matrix untouched.
- **Risks:**
  - `scripts/install-skills.ps1`, `.github/workflows/ci.yml`, and `README.md` all hardcode skill names; all must stay aligned.
  - Inline request/plan inputs may contain `BEGIN_PAYLOAD_JSON` / `END_PAYLOAD_JSON` or Markdown code fences containing `# Heading` lines; both the trailer parser and the structural heading parser must handle them safely.
  - Pre-existing Windows Node `v22.14.0` `readLocalFile` failure (OD-1) blocks local `npm test` on Windows until resolved or explicitly accepted as a pre-existing baseline failure.

### Files that must not change

- `workflows/shared.ts`, `workflows/standard.ts`, `workflows/enhanced.ts`, `workflows/profile-selection.ts`, `workflows/resume.ts`
- `skills/rpbw-plus/SKILL.md`, `skills/rpbw-handoff/SKILL.md`, `skills/story-scope-review/SKILL.md`
- `tests/fixtures/**`
- `tests/workflow-parity.test.ts`, `tests/workflow-cases.ts`, `tests/workflow-comparison.ts`, `tests/workflow-comparison.test.ts`, `tests/compare-workflows.ts`, `tests/compare-invoice.ts`, `tests/pack-branding.ts`
- `tsconfig.json`, `package.json` (version stays `1.3.0`), `package-lock.json`

---

## 4. Architecture

```mermaid
flowchart TD
    User["User invokes RPBW-REVIEW-PLAN: or direct MCP review_plan"] --> Client["Calling Agent (Cursor)<br/>Thin read-only orchestration"]
    Client -->|"Resolves inline request, plan,<br/>optional clarifications & project_root"| Tool["MCP Tool: review_plan<br/>(index.ts)"]
    Tool --> Validate["Validate strict input & size limits<br/>(no silent truncation, no artifact file reads)"]
    Validate -->|"Invalid / oversized"| Err["toolError (isError: true,<br/>no structuredContent)"]
    Validate -->|"Valid"| Rules["Optional project rules<br/>loadProjectRulesSection(project_root, target_paths)"]
    Validate --> Struct["Deterministic structural inspection<br/>(workflows/review-plan.ts)<br/>- Detect Enhanced / Standard / Unstructured<br/>- Extract Enhanced Acceptance Criteria IDs<br/>- Flag structural gaps & unresolved Open Decisions"]
    Rules --> Pack["Build Delegation Pack<br/>- Bundled skills/review-plan/SKILL.md<br/>- 6-dimension semantic review prompt<br/>- Standardized findings & verdict format<br/>- Read-only & Gate 2 boundaries<br/>- v1 structuredContent + BEGIN_PAYLOAD_JSON"]
    Struct --> Pack
    Pack --> AgentReview["Calling Agent (Cursor)<br/>Semantic evaluation against authoritative original request<br/>Emits impact-ordered findings + recommendation<br/>STOPS read-only — Gate 2 remains with user"]
```

### Input contract (`reviewPlanInput`, Zod v4 `z.strictObject` — Context7-verified)

Per Context7 Zod v4 docs (`/websites/zod_dev`), `z.strictObject(shape)` always emits `additionalProperties: false` in JSON Schema `"input"` mode and rejects unknown properties at parse time. Combining `z.strictObject(...)` with `.superRefine(...)` enforces cross-field and aggregate size checks cleanly without silent truncation:

- `request` (required string): non-blank, max `32_000` characters (`MAX_REVIEW_REQUEST_CHARS`). Authoritative original request.
- `plan` (required string): non-blank, max `120_000` characters (`MAX_REVIEW_PLAN_CHARS`). Complete Standard or Enhanced plan text.
- `language` (required string): non-blank, max `100` characters (`MAX_REVIEW_LANGUAGE_CHARS`). Programming language context.
- `clarifications` (optional string): non-blank when provided, max `32_000` characters (`MAX_REVIEW_CLARIFICATIONS_CHARS`). Approved user clarifications.
- `project_root` (optional string): absolute path (reuses `path.isAbsolute` validation); when provided, loads only existing project rules via `loadProjectRulesSection`. Never used to read request or plan artifacts.
- `target_paths` (optional nonempty string array): project-relative paths (reuses `projectRelativePath` rules); rejected via `.superRefine(...)` if supplied without `project_root`.
- Combined inline text cap: `request.length + plan.length + (clarifications?.length ?? 0) <= 160_000` (`MAX_REVIEW_TOTAL_INLINE_CHARS`), rejected with an explicit validation error — **never silently truncated**.

### Output contract (`version: 1`, `workflow: "review_plan"`) & Slice 5 reuse

Exported shared schema/constants in `workflows/review-plan.ts`:

- `REVIEW_FINDING_SEVERITIES = ["blocking", "major", "minor", "suggestion"] as const`
- `REVIEW_RECOMMENDATIONS = ["ready", "needs_revision", "blocked"] as const`
- `reviewFindingSchema` — `{ severity, requirement, planSection, evidence, proposedCorrection }` (shared evidence contract reusable by Slice 5 `review_implementation`).
- `reviewPlanOutputSchema` (advertised as MCP `outputSchema`, mirrored identically in `structuredContent` and final-3-line `BEGIN_PAYLOAD_JSON`):
  - `version: 1`
  - `workflow: "review_plan"`
  - `language: string`
  - `skillName: "review-plan"`
  - `hasProjectRules: boolean`
  - `hasClarifications: boolean`
  - `readOnly: true`
  - `grantsGate2Approval: false`
  - `planFormat: "enhanced" | "standard" | "unstructured"`
  - `requirementIds: string[]`
  - `structuralChecks: Array<{ code, severity, planSection, evidence, proposedCorrection }>`

#### Example 1 — Success (`structuredContent` for a complete Enhanced plan)

```json
{
  "version": 1,
  "workflow": "review_plan",
  "language": "TypeScript",
  "skillName": "review-plan",
  "hasProjectRules": true,
  "hasClarifications": false,
  "readOnly": true,
  "grantsGate2Approval": false,
  "planFormat": "enhanced",
  "requirementIds": ["R01", "R02", "R03"],
  "structuralChecks": []
}
```

#### Example 2 — Missing evidence / structural blocker (`structuredContent` for an incomplete plan with unresolved Open Decisions and missing Acceptance criteria)

```json
{
  "version": 1,
  "workflow": "review_plan",
  "language": "TypeScript",
  "skillName": "review-plan",
  "hasProjectRules": false,
  "hasClarifications": true,
  "readOnly": true,
  "grantsGate2Approval": false,
  "planFormat": "enhanced",
  "requirementIds": ["R01"],
  "structuralChecks": [
    {
      "code": "unresolved_open_decisions",
      "severity": "blocking",
      "planSection": "Open decisions",
      "evidence": "Row 'OD-1 | Should CSV export include hidden columns? | Open' is unresolved.",
      "proposedCorrection": "Resolve every item in Open decisions with the user before Gate 2."
    },
    {
      "code": "incomplete_acceptance_rows",
      "severity": "major",
      "planSection": "Acceptance criteria",
      "evidence": "Requirement row 'R01' is missing a concrete Check command or verification method.",
      "proposedCorrection": "Add an explicit, verifiable check command for requirement 'R01'."
    }
  ]
}
```

---

## 5. Decisions table

| ID | Decision | Resolution | Rationale |
| --- | --- | --- | --- |
| D1 | Evaluation model | Hybrid (`story_scope_review` pattern): deterministic validation + structural checks + review methodology on local MCP server; semantic evaluation by Cursor | Preserves stateless local stdio boundary, avoids external LLM calls and false-confidence keyword quality scores, and lets automated tests verify contract/structure while Cursor performs semantic reasoning. |
| D2 | Artifact input contract | Inline `request` and complete `plan` text (required), optional inline `clarifications`, optional `project_root`/`target_paths` for existing project rules only; caller resolves file paths | Matches Decision 2 and roadmap preference; eliminates server-side artifact path traversal/encoding risks. |
| D3 | Size limits & truncation | Explicit exported caps (`request`: 32k, `plan`: 120k, `clarifications`: 32k, total inline: 160k) rejected via validation error with **no silent truncation** | Prevents silently dropping requirements or plan sections while bounding stdio memory. |
| D4 | Standardized finding & verdict contract | Severity `blocking` \| `major` \| `minor` \| `suggestion`, fields `{ severity, requirement, planSection, evidence, proposedCorrection }`, recommendation `ready` \| `needs_revision` \| `blocked` | Matches Decision 1 and gives Slice 5 (`review_implementation`) a reusable evidence schema. |
| D5 | Standard & Enhanced compatibility | Detect `enhanced`, `standard`, or `unstructured` plans; reuse Enhanced `Acceptance criteria` requirement IDs when present; never require Enhanced tables for Standard plans | Matches Decision 2 and keeps review usable across both shipped profiles. |
| D6 | Deterministic structural checks | Only reliable structural observations (fenced-code-safe heading order/presence, unresolved `Open decisions` rows, duplicate requirement IDs, incomplete Enhanced `Acceptance criteria` rows, missing task checkboxes) | Catches objective Gate 2 blockers without brittle natural-language heuristics or invented defects. |
| D7 | Bundled skill & routing | One opt-in `skills/review-plan/SKILL.md` with explicit `RPBW-REVIEW-PLAN:` shortcut; one deferral bullet in `skills/rpbw/SKILL.md` before plain `RPBW`; no automatic plan reviews | Matches Decision 3 and preserves plain `RPBW` Standard behavior. |
| D8 | Approval boundary | Strictly read-only (`readOnly: true`, `grantsGate2Approval: false`); favorable `ready` recommendation never edits plans, begins execution, or grants Gate 2 approval | Matches roadmap & Decisions 1, 3. |
| D9 | Versioning & non-regression | `review_plan` uses `version: 1`, `workflow: "review_plan"`; existing 5 tools retain exact schemas, versions, and packs; server/package version stays `1.3.0` | Preserves backwards compatibility and historical parity checks. |
| D10 | Verification separation | Deterministic automated tests (`npm test`, installer smoke check, `npm pack --dry-run`) separated from manual Cursor semantic trials; unobserved live Cursor behavior reported explicitly | Matches Decision 1 and roadmap release-evidence guidance. |
| D11 | Windows `readLocalFile` compatibility (OD-1 = A) | When `process.platform === "win32"` and `expected.dev === 0n`, verify `actual.isFile() && actual.ino === expected.ino` while preserving full `dev` + `ino` check whenever `expected.dev !== 0n` or non-Windows, and keeping symlink/regular-file rejection intact | Unblocks full `npm test` and MCP stdio verification locally on Windows Node `v22.14.0` without weakening security checks. |
| D12 | CI skill-installer verification (OD-2 = A) | Add `'review-plan'` to `.github/workflows/ci.yml:35` alongside `scripts/install-skills.ps1` | Ensures CI verifies installation and non-overwrite preservation for all 5 bundled skills. |

---

## 6. Open decisions table

> **All Open Decisions are resolved.** Gate 2 is ready for user review.

| ID | Question | Resolution | Status |
| --- | --- | --- | --- |
| OD-1 | Pre-existing Windows Node `v22.14.0` failure in `index.ts:readLocalFile` (`lstatSync().dev === 0n` vs `fstatSync().dev !== 0n`) | **Option A approved:** Include the bounded Windows compatibility fix in `index.ts:readLocalFile` preserving regular-file, symlink, and `ino` verification (recorded in D11 & R22). | Resolved |
| OD-2 | CI Windows skill-installer smoke check (`.github/workflows/ci.yml:35`) | **Option A approved:** Update `.github/workflows/ci.yml` to verify all five bundled skills including `'review-plan'` (recorded in D12 & R18). | Resolved |

---

## 7. Scope boundary

Files in scope for Slice 4:

- **New:** `workflows/review-plan.ts` — input/output Zod v4 schemas, exported size constants, shared finding/recommendation contracts, deterministic structural analyzer (`inspectPlanStructure`), and review prompt builder helpers.
- **New:** `skills/review-plan/SKILL.md` — opt-in `RPBW-REVIEW-PLAN:` thin orchestration skill.
- **New:** `tests/review-plan.test.ts` — pure unit tests for validation, size caps, structural checks, Enhanced requirement-ID reuse, Standard/Enhanced/unstructured plans, prompt instructions, and approval boundaries.
- **Modified:** `index.ts` — register `review_plan` MCP tool (`buildReviewPlanParts`, exported `buildReviewPlanPack`, optional project-rule loading) and apply the bounded Windows `readLocalFile` fix (D11).
- **Modified:** `skills/rpbw/SKILL.md` — add one ordered deferral bullet for `RPBW-REVIEW-PLAN:` before plain `RPBW`.
- **Modified:** `scripts/install-skills.ps1` — add `'review-plan'` to the bundled skill list.
- **Modified:** `.github/workflows/ci.yml` — add `'review-plan'` to the Windows installer smoke test (D12).
- **Modified:** `README.md` — document `review_plan`, `RPBW-REVIEW-PLAN:`, size limits, read-only Gate 2 boundary, and updated 5-skill upgrade diff list.
- **Modified:** `tests/mcp-stdio.test.ts`, `tests/invoice-cases.ts`, `tests/repo-root.test.ts`, `tests/pack-format.test.ts` — update candidate tool list to 6 tools and add MCP stdio, bundled skill, and pack-format coverage for `review_plan`.
- **New (Phase 3 final artifact):** `docs/pr/2026-12-19-review-plan.md` — why-focused PR summary.

---

## 8. Out of scope

- Slice 5 (`review_implementation`) and Slice 6 (`debug_workflow`) implementations.
- Server-side file reads of request, clarification, or plan artifacts.
- Keyword-based semantic quality scoring or heuristic pass/fail grading.
- External LLM calls, API keys, model dependencies, or persistent approval state.
- Automatic plan reviews on Gate 2, automatic plan modifications, or Gate 2 auto-approval.
- Unrelated skill refactoring (`rpbw-plus`, `rpbw-handoff`, `story-scope-review`) or changes to Standard/Enhanced/Auto/Resume workflows.
- Package version bump (`package.json` / `package-lock.json` remain `1.3.0`), git push, merge, or npm publish.

---

## 9. Tasks

- [x] **T1 — Implement `workflows/review-plan.ts` (schemas, size limits, structural checks, and prompt builder)**
  - **Path:** `workflows/review-plan.ts`
  - **Context7-verified Zod v4 snippet** (verified via `/websites/zod_dev` — `z.strictObject` emits `additionalProperties: false` in JSON Schema `"input"` mode and rejects unknown keys):
    ```ts
    import { z } from "zod";

    export const MAX_REVIEW_REQUEST_CHARS = 32_000;
    export const MAX_REVIEW_PLAN_CHARS = 120_000;
    export const MAX_REVIEW_CLARIFICATIONS_CHARS = 32_000;
    export const MAX_REVIEW_LANGUAGE_CHARS = 100;
    export const MAX_REVIEW_TOTAL_INLINE_CHARS = 160_000;

    export const REVIEW_FINDING_SEVERITIES = ["blocking", "major", "minor", "suggestion"] as const;
    export const REVIEW_RECOMMENDATIONS = ["ready", "needs_revision", "blocked"] as const;

    export const reviewFindingSchema = z.strictObject({
      severity: z.enum(REVIEW_FINDING_SEVERITIES),
      requirement: z.string().regex(/\S/),
      planSection: z.string().regex(/\S/),
      evidence: z.string().regex(/\S/),
      proposedCorrection: z.string().regex(/\S/),
    });
    ```
  - **Details:**
    - Export `createReviewPlanInputSchema(projectRootSchema, targetPathsSchema)` returning a `z.strictObject(...)` with `.superRefine(...)` enforcing `target_paths` requires `project_root` and `request.length + plan.length + (clarifications?.length ?? 0) <= MAX_REVIEW_TOTAL_INLINE_CHARS` with clear, non-truncating error messages.
    - Export `reviewPlanOutputShape` / `reviewPlanOutputSchema` (`version: 1`, `workflow: "review_plan"`, `language`, `skillName: "review-plan"`, `hasProjectRules`, `hasClarifications`, `readOnly: true`, `grantsGate2Approval: false`, `planFormat`, `requirementIds`, `structuralChecks`).
    - Implement pure `inspectPlanStructure(plan: string)`:
      - Strip fenced code blocks (` ``` ` / `~~~`) before scanning headings and tables so code snippets inside plans never trigger false positives.
      - Detect canonical Phase 2 sections (1–10) and their order, classify `planFormat` (`enhanced` | `standard` | `unstructured`), parse Enhanced `Acceptance criteria` table rows to extract `requirementIds` and detect duplicate IDs or incomplete rows (`ID`, `Original requirement`, `Task`, `Check`), detect unresolved rows in `Open decisions` (`blocking`), and detect empty `Tasks` checkboxes (`major`).
      - Never compute keyword-based semantic scores and never invent findings for a clean Standard or Enhanced plan.
    - Implement `buildReviewPlanSections(...)` producing `nextSteps`, `system`, `user`, and `payload` instructing Cursor across all six dimensions (**Completeness**, **Correctness**, **Scope**, **Verification**, **Dependencies**, **Decisions**), keeping the original request authoritative, referencing extracted `requirementIds` when present, mandating the standardized finding format (`blocking` → `major` → `minor` → `suggestion`) and overall recommendation (`ready` | `needs_revision` | `blocked`), calling out visible-page vs all-filtered-pages as a `blocking` scope mismatch and zero invented defects for complete plans, and enforcing read-only / no Gate 2 approval.
  - **Tests:** Create `tests/review-plan.test.ts` covering all validation rules, exact size-limit boundaries (at-limit pass, limit+1 fail with no silent truncation), `target_paths`-without-`project_root` rejection, Standard vs Enhanced vs unstructured plans, Enhanced requirement-ID reuse, fenced-code-block safety, unresolved Open Decisions, clean plan returning `structuralChecks: []`, and prompt/boundary invariants.

- [x] **T2 — Wire `review_plan` into `index.ts` and apply bounded Windows `readLocalFile` fix (D11)**
  - **Path:** `index.ts`
  - **Details:**
    - Import `workflows/review-plan.js` into `index.ts` (so `tsc` emits `dist/workflows/review-plan.js` and `.map`).
    - Implement `buildReviewPlanParts(args)` mirroring `buildStoryScopeReviewParts`: loads `loadBundledSkill("review-plan")`; loads `loadProjectRulesSection(args.projectRoot, args.targetPaths)` **only** when `args.projectRoot` is supplied (zero filesystem rule reads when omitted); appends `## Project rules` and `Rules loader notes` identically to `story_scope_review`; returns `DelegationPackParts` with `reviewPlanOutputSchema` payload.
    - Export `buildReviewPlanPack` for unit testing alongside `buildStoryScopeReviewPack`.
    - Register `server.registerTool("review_plan", ...)` with `inputSchema`, `outputSchema`, and `try/catch` → `toolError(...)` / `packResult(...)`.
    - Update `readLocalFile` in `index.ts:53` (D11): when `process.platform === "win32"` and `expected.dev === 0n`, verify `actual.isFile() && actual.ino === expected.ino` (and keep full `actual.dev === expected.dev && actual.ino === expected.ino` whenever `expected.dev !== 0n` or non-Windows), preserving symlink and regular-file guarantees.
  - **Tests:** Run `npm run build` and `npx tsx --test tests/review-plan.test.ts`.

- [x] **T3 — Add bundled `skills/review-plan/SKILL.md` and ordered deferral in `skills/rpbw/SKILL.md`**
  - **Paths:** `skills/review-plan/SKILL.md`, `skills/rpbw/SKILL.md`
  - **Details:**
    - Create `skills/review-plan/SKILL.md` with YAML front matter (`name: review-plan`, `description`), explicit opt-in shortcut `RPBW-REVIEW-PLAN:`, thin orchestration workflow (resolve request, clarifications, and complete plan inline or read-only from workspace paths; call `review_plan` with `request`, `plan`, `language`, optional `clarifications`, optional `project_root`/`target_paths`; stop and disclose if `review_plan` is unavailable instead of substituting another tool; evaluate all six dimensions with original request authoritative; present impact-ordered findings and overall recommendation `ready` | `needs_revision` | `blocked`; stop read-only without editing files or granting Gate 2), plus `When not to use`.
    - Add one deferral bullet in `skills/rpbw/SKILL.md` under `Recognize the invocation` before plain `RPBW`: `- Defer the literal RPBW-REVIEW-PLAN: to review-plan. A plain RPBW Review … still selects Standard.` (verify zero breakage of existing `tests/repo-root.test.ts` regexes).
  - **Tests:** Add bundled skill contract tests in `tests/repo-root.test.ts` for `review-plan` and `RPBW-REVIEW-PLAN:` deferral, and run `npx tsx --test tests/repo-root.test.ts`.

- [x] **T4 — Update installer, README, and CI skill coverage (D12)**
  - **Paths:** `scripts/install-skills.ps1`, `README.md`, `.github/workflows/ci.yml`
  - **Details:**
    - Add `'review-plan'` to the skill loop in `scripts/install-skills.ps1` (preserving non-overwrite behavior).
    - Add `'review-plan'` to the Windows installer smoke test in `.github/workflows/ci.yml` (D12).
    - Update `README.md`: list `review_plan` in connected server tool list and `Choose a tool` table, document `RPBW-REVIEW-PLAN:` and direct MCP usage (inline inputs, size limits without silent truncation, read-only & Gate 2 boundary, Standardized finding severities & verdict), add `review-plan` to the `git diff --no-index` skill upgrade loop, and add `review_plan` row to the `MCP tool results` table.
  - **Tests:** Run Windows installer smoke test in a temp directory (`-WhatIf`, install, verify all 5 skills, customize one skill, rerun and verify no overwrite) and `npm pack --dry-run`.

- [x] **T5 — Expand MCP stdio, pack-format, and candidate tool-list tests**
  - **Paths:** `tests/mcp-stdio.test.ts`, `tests/pack-format.test.ts`, `tests/invoice-cases.ts`, `tests/repo-root.test.ts`
  - **Details:**
    - Update exact candidate tool list assertions in `tests/mcp-stdio.test.ts` (sorted 6-tool list + `tools.length === 6`) and `tests/invoice-cases.ts` (candidate adds `"review_plan"`; v1.1 remains 4 tools).
    - Add MCP stdio integration tests in `tests/mcp-stdio.test.ts` for `review_plan`: advertised `inputSchema` (`additionalProperties: false`) and `outputSchema`, valid Standard & Enhanced calls (with and without `project_root` / `clarifications` / `target_paths`), Enhanced `requirementIds` reuse, `BEGIN_PAYLOAD_JSON` marker inside `request`/`plan` safety, oversized input rejection without silent truncation (`isError: true`, no `structuredContent`), unknown property rejection, `target_paths` without `project_root` rejection, and server recovery after error.
    - Add unit assertions in `tests/pack-format.test.ts` for `buildReviewPlanPack` (six dimensions, authoritative original request, visible-page vs all-filtered-pages calibration, zero invented defects, read-only & Gate 2 preservation).
    - Verify existing symlink-rejection tests in `tests/repo-root.test.ts` and `tests/rules-loader.test.ts` pass alongside regular-file reads on Windows (D11).
  - **Tests:** `npx tsx --test tests/mcp-stdio.test.ts tests/pack-format.test.ts tests/repo-root.test.ts tests/invoice.test.ts tests/rules-loader.test.ts`.

- [x] **T6 — Full verification, independent acceptance review, and PR summary**
  - **Path:** `docs/pr/2026-12-19-review-plan.md`
  - **Details:**
    - Run every acceptance command: `npm run build`, `npm test`, `npm pack --dry-run`, Windows temp-dir installer smoke test, and `git status` / `git diff --stat` scope check.
    - Update every row (`R01`–`R22`) in **Acceptance criteria** with observed results and evidence at the tested revision.
    - Dispatch a fresh independent reviewer comparing the original request, approved Decisions 1–4 + D11/D12, diff, check results, and every Acceptance criteria row.
    - Save `docs/pr/2026-12-19-review-plan.md` with why-focused capability bullets, deterministic verification results, and an explicit note separating unobserved live Cursor trials from deterministic automated checks. Do **not** push, merge, or publish.

---

## 10. Agent handoff

Passive sizing guidance only — create no handoff file by default.

- **Suggested clean handoff boundaries** (only if the user explicitly requests a handoff):
  - After **T2** (core module + MCP registration built, tested, and reviewed), before skill/docs/installer work.
  - After **T5** (all code, skills, docs, and tests verified and reviewed), before final full-matrix verification and independent acceptance (**T6**).
- **If the user explicitly requests a handoff**, pause the workflow and save `docs/handoffs/2026-12-19-review-plan.md` recording profile (`enhanced`), current phase, pending gate, scope, references, and both tables:
  - `Branch and SHA | Working changes | Approved gates and plan revision | Exact next action`
  - `Completed tasks | Pending checks and reviews | Evidence and revision | Blockers`
- On resume, respect Gate 0 before research, reconcile Git status/diffs/commits against plan checkboxes/evidence/approvals, report material discrepancies before editing, and preserve approvals only for unchanged approved scope.

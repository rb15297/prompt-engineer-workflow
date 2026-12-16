# Prompt Engineer Workflow MCP — Design Spec

> Archived v1.0 design material. Names in the examples use the current project branding.

**Date:** 2026-08-04  
**Status:** Approved for implementation planning  
**Approach:** Faithful recreation of the spoken guide with polished wording/README; single-file server (`index.ts`); wire Cursor MCP config after successful build.

## 1. Purpose

Build a local Model Context Protocol (MCP) server for Cursor that does **not** call external LLM APIs. The server is a **prompt packager**: each tool returns a **delegation pack** (instructions + system/user prompts + compact JSON payload). Cursor’s chat model reads the pack and performs the work in the same conversation thread.

## 2. Goals & non-goals

### Goals

- Expose four stdio MCP tools that return human-readable delegation packs.
- Embed project Cursor rules (when `project_root` is provided) into plan-build and story-scope packs.
- Ship three bundled skills under `skills/` for story sizing, RPBW shorthand, and handoffs.
- Build with TypeScript → `dist/index.js`; register the server in the user’s Cursor MCP config.
- Keep all server logic in one `index.ts` (~700 lines).

### Non-goals

- No Anthropic / OpenAI / other LLM HTTP clients or API keys.
- No bundling of the personal companion skill `prompt-rewrite-run-confirm` (referenced by name only; installed separately under `~/.cursor/skills/`).
- No multi-transport support (stdio only).
- No splitting server logic across modules (layout constraint from the source guide).

## 3. Architecture

```
Cursor (MCP client)
    │ stdio
    ▼
node dist/index.js
    │
    ├─ rewrite_coding_prompt
    ├─ rewrite_plan_build_workflow  ──┐
    ├─ rpbw (alias)                 ──┴─ loadProjectRulesSection(project_root)
    └─ story_scope_review           ──┬─ loadBundledSkill("story-scope-review")
                                      └─ loadProjectRulesSection(project_root)
    │
    ▼
MCP text content: delegation pack (isError: false)
or "Error: …" (isError: true)
```

- **Identity** — `prompt-engineer-workflow` at `1.0.0`
- **Transport** — stdio only
- **Capabilities** — tools only
- **Startup message on stderr** — `prompt-engineer-workflow MCP running on stdio`

### Stack

| Item | Choice |
|------|--------|
| Runtime | Node.js ≥ 18 |
| Language | TypeScript 5.7, ESM (`"type": "module"`) |
| MCP SDK | `@modelcontextprotocol/sdk` ≥ 1.7 |
| Build | `tsc` → `dist/index.js` (shebang `#!/usr/bin/env node`) |
| Dev | `tsx index.ts` via `npm run dev` |
| License | MIT |

### Repository layout

```
index.ts
package.json
tsconfig.json
.gitignore          # node_modules, dist, *.tsbuildinfo
LICENSE
README.md
skills/
  story-scope-review/SKILL.md
  rpbw/SKILL.md
  rpbw-handoff/SKILL.md
docs/               # design notes + superpowers specs
```

### Repo root resolution

When loading bundled skills, resolve the package root as:

- If `import.meta.url` / current file lives under a directory named `dist`, use the parent directory.
- Otherwise use the directory containing the current file.

Skills path: `<repoRoot>/skills/<skill-name>/SKILL.md`. Missing skill → throw with reinstall/rebuild guidance.

## 4. Tools

### 4.1 `rewrite_coding_prompt`

**Purpose:** Rewrite a raw coding request into a clearer, actionable prompt. No three-phase workflow.

| Input | Type | Required | Notes |
|-------|------|----------|-------|
| `prompt` | string | yes | Raw user text |
| `language` | string | yes | Programming language |
| `confirm_before_run` | boolean | no | Default `false` |

| `confirm_before_run` | Payload `workflow` | Agent next step |
|----------------------|--------------------|-----------------|
| `false` | `prompt_rewrite_only` | Output improved prompt only; stop; no implementation; no codebase exploration unless raw prompt asks |
| `true` | `prompt_rewrite_run_gate` | Output rewrite + one-line yes/go gate; pairs with personal skill `prompt-rewrite-run-confirm` |

**Payload version:** `3`

### 4.2 `rewrite_plan_build_workflow`

**Purpose:** Rewrite into a three-phase sub-agent workflow (Research → Plan → Execute) with human approval gates.

| Input | Type | Required | Notes |
|-------|------|----------|-------|
| `prompt` | string | yes | Raw task |
| `language` | string | yes | Programming language |
| `project_root` | string | yes | Absolute workspace path; used to load project rules |

**Payload:** `workflow: "sub_agent_three_phase"`, `version: 3`  
**After return:** Agent outputs rewritten prompt (Phase 1/2/3 + Goal), then **Gate 0** (yes/go before Phase 1 research only).

### 4.3 `rpbw`

Shorthand alias for `rewrite_plan_build_workflow`. Same inputs, same handler, same payload. Tool description notes chat shortcut `RPBW <task>`.

### 4.4 `story_scope_review`

**Purpose:** Read-only preflight: assess whether a user story is too large and should be split into vertical slices before plan-build.

| Input | Type | Required | Notes |
|-------|------|----------|-------|
| `story` | string | yes | Raw user story |
| `language` | string | yes | Language context |
| `project_root` | string | yes | Absolute workspace path |

**Loads:** bundled `skills/story-scope-review/SKILL.md` + project rules.  
**Payload:** `workflow: "story_scope_review"`, `version: 1`, plus `language`, `story`, `skillName: "story-scope-review"`, optional `hasProjectRules`.  
**Agent behavior:** Shallow read-only scan; save `docs/stories/YYYY-MM-DD-<story-slug>.md`; stop for slice selection; no implementation / no plan-build until user confirms.

## 5. Project rules loader

Function: `loadProjectRulesSection(projectRoot: string) → { section: string; notes: string[] }`

**Security:**

1. Resolve `projectRoot` to an absolute path.
2. Verify it exists and is a directory.
3. Every file read must stay inside `projectRoot` (reject path traversal).

**Load order:**

1. `.cursorrules` at repo root (if present)
2. `AGENTS.md` at repo root (if present)
3. All `.md` / `.mdc` under `.cursor/rules/` recursively, sorted alphabetically by relative path

**Limits:**

- 50,000 characters per file (truncate with notice)
- 120,000 characters total across all rule files (stop with note if exceeded)

**Format:** Section string with headers like `### <relative/path>` per file; `notes` for non-fatal messages (none found, size limit, etc.).

## 6. Delegation pack format

Every successful tool returns one MCP text content block (`isError: false`) structured as:

1. Heading: **Prompt Engineer Workflow**
2. Note that no external API is called
3. Tool-specific required next-step instructions
4. **System** section (full system prompt)
5. **User** section (user message)
6. Delimiter line `BEGIN_PAYLOAD_JSON`
7. Compact JSON payload
8. Delimiter line `END_PAYLOAD_JSON`

Failures: text `Error: <message>` with `isError: true`.

## 7. Prompt content (embedded in `index.ts`)

### 7.1 Simple rewrite — system prompt

Role: expert prompt engineer for code-related Cursor tasks. Every rewrite must:

1. Preserve goal, constraints, and success criteria.
2. Add structure: objective, context, constraints, affected areas, acceptance criteria, and language-specific notes (substitute actual `language`).
3. Be specific enough to implement (no vague TBD unless raw prompt left items unresolved).
4. Exclude multi-phase workflows, approval gates, sub-agent orchestration, plan/PR artifact paths, or wait-for-confirmation-between-phases instructions.

Output: edited prompt only — no commentary, no wrapping the entire rewrite in a markdown fence.

### 7.2 Simple rewrite — user message

“Here is my raw prompt:” + prompt text + ask to format into an optimal self-contained coding prompt for Cursor AI, stating the programming language.

### 7.3 Plan-build — three-phase template (embedded in system prompt)

Mandatory structure every plan-build rewrite must enforce:

**Phase 1 — Research**

- Parent dispatches explore sub-agents for independent areas; parallel when domains do not share state.
- Sub-agents are read-only; return summaries (key files, patterns, constraints, risks); no edits.
- Each sub-agent identifies best existing reference file per layer touched (path + 1–3 sentence pattern description).
- Parent synthesizes research summary in chat and copies into Phase 2 plan under Research Context (reference implementations per layer, conventions, constraints/risks, files that must not change).
- **Gate 1:** stop; wait for yes/go before Phase 2.

**Phase 2 — Plan** (parent-only; no sub-agents)

- Save plan to `docs/plans/YYYY-MM-DD-<feature-slug>.md` (create dirs; today’s date; kebab slug).
- Required sections in order:
  1. Goal  
  2. Acceptance criteria (exact build/test commands; non-regressions; user-visible outcomes)  
  3. Research context (durable Phase 1 copy; reference implementations table)  
  4. Architecture (Mermaid)  
  5. Decisions table  
  6. Open decisions table — Gate 2 blocked until empty or all `resolved`  
  7. Scope boundary  
  8. Out of scope  
  9. Tasks (checkbox; exact paths/snippets/tests; final task = run all acceptance commands; Context7 notes for third-party libs)  
  10. Agent handoff (sizing guidance; handoff only when user requests)
- **Gate 2:** after save; resolve open decisions; user reviews file and replies yes/go before Phase 3.

**Phase 3 — Execute**

- Fresh sub-agent per plan task; pass full task text + reference implementations inline (implementers must not read the plan file themselves).
- Mirror research references; no new abstractions unless Decisions authorize; escalate unplanned tradeoffs.
- Context7-verified snippets from the plan for libraries.
- Build/tests after each task; report failures immediately.
- After each task: spec-compliance review sub-agent, then code-quality review sub-agent; update plan checkboxes.
- Before PR summary: re-run every acceptance-criteria command; all must pass.
- Draft PR summary to `docs/pr/YYYY-MM-DD-<feature-slug>.md` (why-focused capability bullets, not file enumeration).

**Context7:** When available, resolve-library-id then query-docs; batch by library; ≤3 Context7 calls per batch. Phase 2 verifies before embedding; Phase 3 follows verified snippets. If unavailable, document gap in Open Decisions before Gate 2.

**Memory rules:** Durable memory in `docs/plans`, `docs/pr`, `docs/handoffs` (resume only). Parent stays lean. No edits in Phase 1. No skipping Phase 2 or Phase 3 reviews.

### 7.4 Plan-build — system / user messages

**System:** Like simple rewrite, but wrap requirements in the three-phase workflow; derive feature slug; reference `docs/plans/` and `docs/pr/` paths; explicit gate language; end with Goal restating original requirements. Output only edited prompt with Phase 1, Phase 2, Phase 3, and Goal sections.

**User:** Raw prompt + detailed requirements covering Phase 2 sections, research persistence, handoff sizing, Phase 3 pattern mirroring, acceptance verification, PR style, Context7, artifact paths. Append project Cursor rules section when loaded.

### 7.5 Story scope — user message

Include story, language context, instructions for read-only assessment saved to `docs/stories/YYYY-MM-DD-<story-slug>.md`. Append project rules when present (align slice boundaries with project conventions).

### 7.6 Tool-specific next-step instructions

| Tool / mode | Instructions summary |
|-------------|----------------------|
| Rewrite, no confirm | Output improved prompt only; no preamble/fence; do not implement or plan-build; no codebase search unless raw prompt asks |
| Rewrite, confirm | Part A rewrite; Part B yes/go gate; reference `prompt-rewrite-run-confirm`; do not implement until confirmed |
| Plan-build / `rpbw` | Part A three-phase rewrite; Part B Gate 0; do not start phases until Gate 0; Gate 2 blocked on open decisions |
| Story scope | Announce Story Scope Review; follow bundled skill; read-only; save story artifact; stop with slice/keep-whole handoff; no plan-build/implement |

## 8. Bundled skills

### 8.1 `story-scope-review`

Front matter: name `story-scope-review`; description as read-only preflight before plan-build.

Content covers when to use / not use; five-step process (capture → shallow scan ≤1 explore sub-agent → sizing heuristics → propose vertical slices → save + stop); output template; integration flow (scope review → user picks slice → plan-build with slice text only → confirm gates).

### 8.2 `rpbw`

Front matter: name `rpbw`. When user types `RPBW` alone, ask for task (do not call tool yet). With task text / `RPBW: task` / multiline after `RPBW`, call MCP tool `rpbw` with `prompt`, language inferred from project, `project_root` = absolute workspace path. Then apply confirm-gate behavior. When not to use: handoff skill for resume; story-scope for large stories; simple rewrite for non-plan-build; direct implementation when user did not invoke plan-build.

### 8.3 `rpbw-handoff`

Front matter: name `rpbw-handoff`. Passive handoff = recommendations in plan’s Agent Handoff section (no auto files). Active handoff on user request (`handoff` / new agent / fresh chat): write `docs/handoffs/YYYY-MM-DD-<feature-slug>.md` with plan path, phase, resume task, completed tasks, verification results, escalations, constraints. Incoming agent reconciles with `git status`; continues Phase 3 rules without rewriting plan / restarting Phase 1 unless asked.

## 9. Artifact paths

| Artifact | Path |
|----------|------|
| Story assessments | `docs/stories/YYYY-MM-DD-<story-slug>.md` |
| Implementation plans | `docs/plans/YYYY-MM-DD-<feature-slug>.md` |
| PR summaries | `docs/pr/YYYY-MM-DD-<feature-slug>.md` |
| Handoffs (user-requested) | `docs/handoffs/YYYY-MM-DD-<feature-slug>.md` |

## 10. Error handling

- Validate tool arguments with type guards.
- Unknown tool name → `isError: true`.
- Missing bundled skill → error text guiding reinstall/rebuild.
- Catch-all in CallTool handler → `Error: <message>` with `isError: true`.

## 11. Cursor MCP configuration

After `npm install` and `npm run build`, add/update the user’s Cursor MCP config at:

- **Windows path:** `%USERPROFILE%\.cursor\mcp.json` (typically `C:\Users\<user>\.cursor\mcp.json`)

Entry:

- **Name:** `prompt-engineer-workflow`
- **Command:** `node`
- **Args:** absolute path to this repo’s `dist/index.js` (Windows JSON: escaped backslashes)
- Preserve any existing unrelated server entries in `mcp.json`

Dev alternative (documented in README only): `npx`/`tsx` with absolute path to `index.ts`.

**This implementation will write the production entry** into that file after a successful build. User should restart Cursor and verify connected + four tools listed.

## 12. Recommended user workflow

1. **Story scope review** for large/ambiguous stories → pick a slice or keep whole.  
2. **Plan-build / RPBW** with chosen slice text only.  
3. Apply **prompt-rewrite-run-confirm** gates: Gate 0 → Gate 1 → Gate 2 (open decisions resolved) → Phase 3.

## 13. Deliverables & verification

### Deliverables

- Complete `index.ts` (constants, loaders, builders, tool defs, handlers)
- `package.json`, `tsconfig.json`, `.gitignore`, `LICENSE` (MIT), polished `README.md`
- Three bundled skills under `skills/`
- This design spec under `docs/superpowers/specs/`

### Verification

1. `npm run build` succeeds  
2. `node dist/index.js` starts without crash on stdio (stderr startup log)  
3. Cursor MCP config entry written and server shows four tools when connected  

## 14. TTS / naming corrections (from source guide)

| Spoken artifact | Canonical form |
|-----------------|----------------|
| ECM / ECMA script modules | ESM (`"type": "module"`) |
| dast folder / dist-index.js | `dist/`, `dist/index.js` |
| project route | `project_root` / project root |
| ARP BW / RPPW / RPB-W | tool `rpbw`, skill `rpbw` |
| kibake slug | kebab-case slug |
| FPX TSX | `npx tsx` |
| running on style | running on stdio |
| Y-focused | why-focused |
| Brush sub-agent | Fresh sub-agent |
| skill dot markdown | `SKILL.md` |

## 15. Implementation constraints

- Keep server logic in a single `index.ts` (~700 lines target; clarity over artificial line-count padding).
- No external API calls from the server process.
- Delegation pack text must remain human-readable; JSON between markers must be machine-parsable.
- Polish README and skill prose for clarity without changing tool names, workflows, or pack semantics.

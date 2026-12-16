# Prompt Engineer Workflow MCP Implementation Plan

> Archived v1.0 design material. Names in the examples use the current project branding.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local stdio MCP server that returns delegation packs for prompt rewrite, three-phase plan-build, RPBW alias, and story scope review — with no external LLM API calls.

**Architecture:** Single TypeScript ESM entry (`index.ts`) using `@modelcontextprotocol/sdk` ≥1.7 over stdio. Tools load optional project rules and bundled skills, then return one human-readable text pack with `BEGIN_PAYLOAD_JSON` / `END_PAYLOAD_JSON`. Pure helpers are exported for `node:test`; the server starts only on direct run.

**Tech Stack:** Node.js ≥18, TypeScript 5.7, ESM, `@modelcontextprotocol/sdk` ≥1.7, `zod` (via SDK tool schemas), `tsx` (dev), `node:test` + `tsx` for tests.

## Global Constraints

- Server name: `prompt-engineer-workflow`, version `1.0.0`
- Transport: stdio only; capabilities: tools only
- No external LLM HTTP clients or API keys in the server
- All server logic lives in `index.ts` (target ~700 lines; do not split into modules)
- Bundled skills path: `skills/<name>/SKILL.md` under repo root
- Repo root resolution: if current file’s directory is named `dist`, use parent; else use file’s directory
- Project rules: `.cursorrules` → `AGENTS.md` → `.cursor/rules/**/*.{md,mdc}` alpha-sorted; 50_000 chars/file; 120_000 total; reject path traversal
- Pack markers: `BEGIN_PAYLOAD_JSON` / `END_PAYLOAD_JSON`
- Tool names exactly: `rewrite_coding_prompt`, `rewrite_plan_build_workflow`, `rpbw`, `story_scope_review`
- After successful build, write/update `%USERPROFILE%\.cursor\mcp.json` entry without removing other servers
- Spec of record: `docs/superpowers/specs/2026-08-04-prompt-engineer-workflow-mcp-design.md`

---

## File Structure

| Path | Responsibility |
|------|----------------|
| `package.json` | ESM package, scripts (`build`, `start`, `dev`, `test`), deps |
| `tsconfig.json` | TypeScript compile to `dist/` |
| `.gitignore` | `node_modules/`, `dist/`, `*.tsbuildinfo` |
| `LICENSE` | MIT |
| `index.ts` | All constants, loaders, pack builders, tool registration, main |
| `tests/rules-loader.test.ts` | Tests for `loadProjectRulesSection` |
| `tests/pack-format.test.ts` | Tests for pack assembly + rewrite handlers |
| `tests/repo-root.test.ts` | Tests for repo root / skill loading |
| `skills/story-scope-review/SKILL.md` | Bundled story scope skill |
| `skills/rpbw/SKILL.md` | Bundled RPBW shorthand skill |
| `skills/rpbw-handoff/SKILL.md` | Bundled handoff skill |
| `README.md` | Setup, MCP config, workflow docs |
| `dist/index.js` | Build output (gitignored) |

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `LICENSE`
- Create: `index.ts` (minimal stub that compiles and can start)

**Interfaces:**
- Consumes: nothing
- Produces: npm scripts `build`, `start`, `dev`, `test`; compilable `index.ts` with shebang and direct-run guard

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "prompt-engineer-workflow",
  "version": "1.0.0",
  "description": "Local MCP server that packages coding prompts and workflows for AI coding clients.",
  "type": "module",
  "main": "dist/index.js",
  "bin": {
    "prompt-engineer-workflow": "dist/index.js"
  },
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "tsx index.ts",
    "test": "tsx --test tests/**/*.test.ts"
  },
  "engines": {
    "node": ">=18"
  },
  "license": "MIT",
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.7.0",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "tsx": "^4.19.0",
    "typescript": "~5.7.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": ".",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "declaration": false,
    "sourceMap": true,
    "types": ["node"]
  },
  "include": ["index.ts"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: Create `.gitignore`**

```
node_modules/
dist/
*.tsbuildinfo
```

- [ ] **Step 4: Create `LICENSE` (MIT)**

Use the standard MIT license text with copyright year `2026` and copyright holder `Ross` (or the repo owner name if different — use the Windows username `rossb` mapped to a sensible name; default: `Copyright (c) 2026 Ross`).

- [ ] **Step 5: Create minimal `index.ts` stub**

```typescript
#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SERVER_NAME = "prompt-engineer-workflow";
export const SERVER_VERSION = "1.0.0";

export function getRepoRoot(currentFileDir: string = __dirname): string {
  return path.basename(currentFileDir) === "dist"
    ? path.dirname(currentFileDir)
    : currentFileDir;
}

async function main(): Promise<void> {
  console.error(`${SERVER_NAME} MCP running on stdio`);
  // Full server wiring added in later tasks; keep process alive for smoke test only if needed.
  // For stub build verification, exit 0 immediately when SMOKE_EXIT=1.
  if (process.env.SMOKE_EXIT === "1") {
    return;
  }
  // Placeholder: later tasks replace this with StdioServerTransport connect (blocks on stdin).
  await new Promise(() => {
    /* wait for stdin / later replaced */
  });
}

const isDirectRun =
  process.argv[1] != null &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectRun) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
```

Note: Task 6 replaces the placeholder `main` with real MCP connect. For Task 1 smoke, use `SMOKE_EXIT=1`.

- [ ] **Step 6: Install and build**

Run:

```powershell
npm install
npm run build
$env:SMOKE_EXIT="1"; node dist/index.js
```

Expected: install succeeds; `dist/index.js` exists; stderr contains `prompt-engineer-workflow MCP running on stdio`; process exits 0.

- [ ] **Step 7: Commit**

```powershell
git add package.json package-lock.json tsconfig.json .gitignore LICENSE index.ts
git commit -m @"
Scaffold TypeScript ESM MCP project for prompt-engineer-workflow.
"@
```

---

### Task 2: Repo root + bundled skill loader

**Files:**
- Modify: `index.ts`
- Create: `tests/repo-root.test.ts`
- Create: `skills/story-scope-review/SKILL.md` (minimal placeholder content; full content in Task 7)

**Interfaces:**
- Consumes: `getRepoRoot()` from Task 1
- Produces:
  - `loadBundledSkill(skillName: string, repoRoot?: string): string`
  - Throws `Error` including `reinstall or rebuild` if missing

- [ ] **Step 1: Write failing tests**

Create `tests/repo-root.test.ts`:

```typescript
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getRepoRoot, loadBundledSkill } from "../index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

test("getRepoRoot returns parent when dirname is dist", () => {
  const fakeDist = path.join(repoRoot, "dist");
  assert.equal(getRepoRoot(fakeDist), repoRoot);
});

test("getRepoRoot returns same dir when not dist", () => {
  assert.equal(getRepoRoot(repoRoot), repoRoot);
});

test("loadBundledSkill reads skills/<name>/SKILL.md", () => {
  const text = loadBundledSkill("story-scope-review", repoRoot);
  assert.match(text, /story-scope-review/i);
});

test("loadBundledSkill throws reinstall guidance when missing", () => {
  assert.throws(
    () => loadBundledSkill("does-not-exist-xyz", repoRoot),
    /reinstall or rebuild/i,
  );
});
```

- [ ] **Step 2: Run tests — expect fail**

Run: `npm test`  
Expected: FAIL (missing `loadBundledSkill` and/or skill file).

- [ ] **Step 3: Add minimal skill file + implement loader**

Create `skills/story-scope-review/SKILL.md`:

```markdown
---
name: story-scope-review
description: Placeholder — replaced in Task 7.
---

# story-scope-review

Placeholder content for loader tests.
```

Add to `index.ts`:

```typescript
import fs from "node:fs";

export function loadBundledSkill(
  skillName: string,
  repoRoot: string = getRepoRoot(),
): string {
  const skillPath = path.join(repoRoot, "skills", skillName, "SKILL.md");
  if (!fs.existsSync(skillPath)) {
    throw new Error(
      `Bundled skill not found at ${skillPath}. Reinstall or rebuild this MCP server package so skills/ is present.`,
    );
  }
  return fs.readFileSync(skillPath, "utf8");
}
```

- [ ] **Step 4: Run tests — expect pass**

Run: `npm test`  
Expected: PASS for repo-root tests.

- [ ] **Step 5: Commit**

```powershell
git add index.ts tests/repo-root.test.ts skills/story-scope-review/SKILL.md
git commit -m @"
Add repo root resolution and bundled skill loader.
"@
```

---

### Task 3: Project rules loader

**Files:**
- Modify: `index.ts`
- Create: `tests/rules-loader.test.ts`
- Create: `tests/fixtures/rules-project/` (fixture tree)

**Interfaces:**
- Consumes: Node `fs`/`path`
- Produces:
  - `export type ProjectRulesResult = { section: string; notes: string[] }`
  - `export function loadProjectRulesSection(projectRoot: string): ProjectRulesResult`
  - Constants: `MAX_RULE_FILE_CHARS = 50_000`, `MAX_RULE_TOTAL_CHARS = 120_000`

- [ ] **Step 1: Create fixture project**

```
tests/fixtures/rules-project/
  .cursorrules
  AGENTS.md
  .cursor/rules/a-first.mdc
  .cursor/rules/nested/b-second.md
```

`.cursorrules` content: `root-cursorrules`  
`AGENTS.md` content: `agents-md`  
`a-first.mdc` content: `rule-a`  
`b-second.md` content: `rule-b`

- [ ] **Step 2: Write failing tests**

```typescript
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { loadProjectRulesSection } from "../index.ts";

const fixture = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/rules-project",
);

test("loads rules in required order with headers", () => {
  const { section, notes } = loadProjectRulesSection(fixture);
  const posCursor = section.indexOf("### .cursorrules");
  const posAgents = section.indexOf("### AGENTS.md");
  const posA = section.indexOf("### .cursor/rules/a-first.mdc");
  const posB = section.indexOf("### .cursor/rules/nested/b-second.md");
  assert.ok(posCursor >= 0 && posAgents > posCursor);
  assert.ok(posA > posAgents && posB > posA);
  assert.match(section, /root-cursorrules/);
  assert.match(section, /rule-b/);
  assert.ok(Array.isArray(notes));
});

test("rejects missing directory", () => {
  assert.throws(
    () => loadProjectRulesSection(path.join(fixture, "nope")),
    /not a directory|does not exist/i,
  );
});

test("notes when no rules found", () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "no-rules-"));
  const { section, notes } = loadProjectRulesSection(empty);
  assert.equal(section.trim(), "");
  assert.ok(notes.some((n) => /no rules/i.test(n)));
});

test("truncates oversized file with notice", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "big-rule-"));
  fs.writeFileSync(path.join(dir, ".cursorrules"), "x".repeat(50_010));
  const { section, notes } = loadProjectRulesSection(dir);
  assert.ok(section.length <= 50_000 + 200); // header + truncate notice overhead small
  assert.ok(notes.some((n) => /truncat/i.test(n)));
});
```

- [ ] **Step 3: Run tests — expect fail**

Run: `npm test`  
Expected: FAIL on missing `loadProjectRulesSection`.

- [ ] **Step 4: Implement `loadProjectRulesSection` in `index.ts`**

Implementation requirements (exact behavior):

1. `path.resolve(projectRoot)`; if not exists or not directory → throw.
2. Collect candidate relative paths in order:
   - `.cursorrules` if file exists
   - `AGENTS.md` if file exists
   - Walk `.cursor/rules` recursively for `.md`/`.mdc`; sort relative paths with `localeCompare`
3. For each file: resolve absolute path; ensure `resolved === root || resolved.startsWith(root + path.sep)` (normalize with `path.resolve`); else skip/throw traversal.
4. Read UTF-8; if length > 50_000, truncate to 50_000 and push note; add truncate marker text in content.
5. Stop adding more files when total would exceed 120_000; push note.
6. Format each as:

```
### <posix-style-relative-path>

<content>

```

Use forward slashes in headers (`rel.split(path.sep).join("/")`).

7. If zero files loaded, note `"No project rules found under <root>"`.

- [ ] **Step 5: Run tests — expect pass**

Run: `npm test`  
Expected: all rules-loader tests PASS.

- [ ] **Step 6: Commit**

```powershell
git add index.ts tests/rules-loader.test.ts tests/fixtures/
git commit -m @"
Add secure project rules loader with size limits.
"@
```

---

### Task 4: Delegation pack format + simple rewrite tool builders

**Files:**
- Modify: `index.ts`
- Create: `tests/pack-format.test.ts`

**Interfaces:**
- Consumes: none beyond strings
- Produces:
  - `export function buildDelegationPack(parts: { nextSteps: string; system: string; user: string; payload: Record<string, unknown> }): string`
  - `export function buildRewriteCodingPromptPack(args: { prompt: string; language: string; confirmBeforeRun: boolean }): string`
  - `export function toolError(message: string): { content: [{ type: "text"; text: string }]; isError: true }`
  - `export function toolOk(text: string): { content: [{ type: "text"; text: string }]; isError: false }`

- [ ] **Step 1: Write failing tests**

```typescript
import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDelegationPack,
  buildRewriteCodingPromptPack,
} from "../index.ts";

test("buildDelegationPack includes markers and sections", () => {
  const text = buildDelegationPack({
    nextSteps: "Do the thing",
    system: "SYSTEM",
    user: "USER",
    payload: { version: 3, workflow: "prompt_rewrite_only" },
  });
  assert.match(text, /Prompt Engineer Workflow/i);
  assert.match(text, /no external API/i);
  assert.match(text, /Do the thing/);
  assert.match(text, /SYSTEM/);
  assert.match(text, /USER/);
  assert.match(text, /BEGIN_PAYLOAD_JSON/);
  assert.match(text, /END_PAYLOAD_JSON/);
  const json = text.split("BEGIN_PAYLOAD_JSON")[1].split("END_PAYLOAD_JSON")[0].trim();
  assert.deepEqual(JSON.parse(json), {
    version: 3,
    workflow: "prompt_rewrite_only",
  });
});

test("rewrite pack without confirm uses prompt_rewrite_only", () => {
  const text = buildRewriteCodingPromptPack({
    prompt: "add logging",
    language: "TypeScript",
    confirmBeforeRun: false,
  });
  assert.match(text, /prompt_rewrite_only/);
  assert.match(text, /TypeScript/);
  assert.match(text, /add logging/);
  assert.doesNotMatch(text, /prompt_rewrite_run_gate/);
});

test("rewrite pack with confirm uses prompt_rewrite_run_gate", () => {
  const text = buildRewriteCodingPromptPack({
    prompt: "add logging",
    language: "TypeScript",
    confirmBeforeRun: true,
  });
  assert.match(text, /prompt_rewrite_run_gate/);
  assert.match(text, /prompt-rewrite-run-confirm|yes or go/i);
});
```

- [ ] **Step 2: Run tests — expect fail**

Run: `npm test`  
Expected: FAIL missing builders.

- [ ] **Step 3: Implement pack helpers + rewrite builders in `index.ts`**

`buildDelegationPack` must produce:

```text
# Prompt Engineer Workflow

> No external API is called. Cursor's chat model executes this pack in-thread.

## Required next steps

<nextSteps>

## System

<system>

## User

<user>

BEGIN_PAYLOAD_JSON
<compact JSON.stringify(payload)>
END_PAYLOAD_JSON
```

**Simple rewrite system prompt** (embed exactly this intent; `{{language}}` replaced with args.language):

```text
You are an expert prompt engineer for code-related AI tasks in Cursor.

Every rewritten prompt must:
1. Preserve the user's goal, constraints, and success criteria.
2. Add helpful structure: Objective, Context, Constraints, Affected areas, Acceptance criteria, and Language-specific notes for {{language}}.
3. Be specific enough to implement. Do not invent vague TBD placeholders unless the raw prompt left items unresolved.
4. Do not include multi-phase workflows, approval gates, sub-agent orchestration, plan/PR artifact paths, or instructions to wait for confirmation between phases.

Output only the edited prompt. No commentary. Do not wrap the entire rewrite in a markdown code fence.
```

**Next steps when `confirmBeforeRun === false`:**

```text
Output the improved prompt only. No preamble. Do not wrap the entire rewrite in a markdown code fence.
Do not implement. Do not run plan-build. Do not search the codebase unless the raw prompt explicitly asks for it.
```

**Next steps when `confirmBeforeRun === true`:**

```text
Part A: Output the rewritten prompt.
Part B: Ask the user to reply yes or go before implementing (single run gate).
Do not implement until confirmed. Follow the personal skill prompt-rewrite-run-confirm.
```

**User message:**

```text
Here is my raw prompt:

<prompt>

Format this into an optimal self-contained coding prompt for Cursor AI. Programming language: <language>.
```

**Payload:**

```json
{ "version": 3, "workflow": "prompt_rewrite_only" | "prompt_rewrite_run_gate", "language": "<language>" }
```

Also add:

```typescript
export function toolOk(text: string) {
  return { content: [{ type: "text" as const, text }], isError: false as const };
}
export function toolError(message: string) {
  return {
    content: [{ type: "text" as const, text: `Error: ${message}` }],
    isError: true as const,
  };
}
```

- [ ] **Step 4: Run tests — expect pass**

Run: `npm test`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add index.ts tests/pack-format.test.ts
git commit -m @"
Add delegation pack format and coding-prompt rewrite builders.
"@
```

---

### Task 5: Plan-build + RPBW pack builders

**Files:**
- Modify: `index.ts`
- Modify: `tests/pack-format.test.ts`

**Interfaces:**
- Consumes: `loadProjectRulesSection`, `buildDelegationPack`
- Produces:
  - `export function buildPlanBuildPack(args: { prompt: string; language: string; projectRoot: string }): string`
  - `THREE_PHASE_WORKFLOW_TEMPLATE` constant (full text from spec §7.3)

- [ ] **Step 1: Extend tests**

Add to `tests/pack-format.test.ts`:

```typescript
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlanBuildPack } from "../index.ts";

const fixture = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/rules-project",
);

test("plan build pack embeds three-phase workflow and gate 0", () => {
  const text = buildPlanBuildPack({
    prompt: "Add dark mode toggle",
    language: "TypeScript",
    projectRoot: fixture,
  });
  assert.match(text, /sub_agent_three_phase/);
  assert.match(text, /Phase 1/i);
  assert.match(text, /Phase 2/i);
  assert.match(text, /Phase 3/i);
  assert.match(text, /Gate 0/i);
  assert.match(text, /docs\/plans\//);
  assert.match(text, /docs\/pr\//);
  assert.match(text, /Add dark mode toggle/);
  assert.match(text, /\.cursorrules|Project Cursor rules/i);
});
```

- [ ] **Step 2: Run — expect fail**

Run: `npm test`  
Expected: FAIL missing `buildPlanBuildPack`.

- [ ] **Step 3: Implement plan-build builders**

Embed `THREE_PHASE_WORKFLOW_TEMPLATE` covering all of design spec §7.3 (Research / Plan sections 1–10 / Execute / Context7 / memory rules). This is long — copy the full requirements from the design doc into a template string constant. Do not omit Gate 1, Gate 2 open-decisions blocking, artifact paths, Context7 batching (≤3 calls), or PR why-focused bullets.

**Plan-build system prompt structure:**

```text
You are an expert prompt engineer for code-related AI tasks in Cursor.

Rewrite the user's requirements into a single self-contained prompt that mandates the following workflow template exactly (adapt details to the task; keep all phases, gates, and section requirements):

<THREE_PHASE_WORKFLOW_TEMPLATE>

Also:
- Derive a short kebab-case feature slug from the task.
- Reference artifact paths docs/plans/YYYY-MM-DD-<feature-slug>.md and docs/pr/YYYY-MM-DD-<feature-slug>.md.
- Include explicit gate language at the end of each phase section.
- End with a Goal section restating the original requirements.

Output only the edited prompt with Phase 1, Phase 2, Phase 3, and Goal sections.
No commentary. Do not wrap the entire rewrite in a markdown code fence.
```

**Next steps:**

```text
Part A: Output the rewritten three-phase prompt with Phase 1, Phase 2, Phase 3, and Goal sections.
Part B: Gate 0 — ask the user to reply yes or go before starting Phase 1 research only.
Do not start any phase until Gate 0 is cleared.
Gate 2 remains blocked until all Open Decisions are resolved.
Follow prompt-rewrite-run-confirm for gate handling.
```

**User message:** Include raw prompt + requirements list covering Phase 2 sections, research persistence, agent handoff sizing, Phase 3 pattern mirroring, acceptance criteria verification, PR summary style, Context7 for third-party libs, handoff/plan/PR artifact paths. If `loadProjectRulesSection` returns a non-empty section, append:

```text
## Project Cursor rules

Align the rewritten workflow with these project rules:

<section>
```

Also append any `notes` as an HTML comment or short “Rules loader notes:” bullet list.

**Payload:**

```json
{
  "version": 3,
  "workflow": "sub_agent_three_phase",
  "language": "<language>",
  "hasProjectRules": true|false
}
```

`buildPlanBuildPack` is shared by tools `rewrite_plan_build_workflow` and `rpbw`.

- [ ] **Step 4: Run tests — expect pass**

Run: `npm test`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add index.ts tests/pack-format.test.ts
git commit -m @"
Add plan-build / RPBW delegation pack builders.
"@
```

---

### Task 6: Story scope pack + MCP server wiring (all four tools)

**Files:**
- Modify: `index.ts` (replace stub `main` with full server)

**Interfaces:**
- Consumes: all builders + loaders
- Produces: running stdio MCP server registering four tools

- [ ] **Step 1: Add story-scope builder + tests**

Add test:

```typescript
test("story scope pack uses version 1 workflow and skill name", () => {
  const text = buildStoryScopeReviewPack({
    story: "As a user I want billing export and SSO",
    language: "TypeScript",
    projectRoot: fixture,
  });
  assert.match(text, /story_scope_review/);
  assert.match(text, /story-scope-review/);
  assert.match(text, /docs\/stories\//);
  assert.match(text, /read-only|read only/i);
});
```

Implement `buildStoryScopeReviewPack`:

1. `const skill = loadBundledSkill("story-scope-review")`
2. Load project rules
3. System prompt: instruct agent to follow the bundled skill exactly (include full skill markdown in system or user — prefer system section titled “Bundled skill” + short role preamble)
4. Next steps: announce Story Scope Review; read-only; save `docs/stories/YYYY-MM-DD-<story-slug>.md`; stop asking user to pick a slice number or keep whole; do not call plan-build or implement
5. User message: story + language + assessment instructions + optional project rules
6. Payload:

```json
{
  "version": 1,
  "workflow": "story_scope_review",
  "language": "<language>",
  "story": "<story>",
  "skillName": "story-scope-review",
  "hasProjectRules": true|false
}
```

- [ ] **Step 2: Wire MCP server in `index.ts`**

Use SDK v1.x APIs:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

export function createServer(): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  server.registerTool(
    "rewrite_coding_prompt",
    {
      title: "Rewrite Coding Prompt",
      description:
        "Rewrite a raw coding request into a clearer actionable prompt. No three-phase workflow. Optional confirm-before-run gate.",
      inputSchema: {
        prompt: z.string().describe("Raw coding request"),
        language: z.string().describe("Programming language"),
        confirm_before_run: z
          .boolean()
          .optional()
          .describe("If true, include a yes/go run gate after the rewrite"),
      },
    },
    async (args) => {
      try {
        const text = buildRewriteCodingPromptPack({
          prompt: args.prompt,
          language: args.language,
          confirmBeforeRun: args.confirm_before_run ?? false,
        });
        return toolOk(text);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  const planBuildHandler = async (args: {
    prompt: string;
    language: string;
    project_root: string;
  }) => {
    try {
      const text = buildPlanBuildPack({
        prompt: args.prompt,
        language: args.language,
        projectRoot: args.project_root,
      });
      return toolOk(text);
    } catch (err) {
      return toolError(err instanceof Error ? err.message : String(err));
    }
  };

  const planBuildSchema = {
    prompt: z.string().describe("Raw task / requirements"),
    language: z.string().describe("Programming language"),
    project_root: z
      .string()
      .describe("Absolute path to the open workspace folder"),
  };

  server.registerTool(
    "rewrite_plan_build_workflow",
    {
      title: "Rewrite Plan Build Workflow",
      description:
        "Rewrite into a Research → Plan → Execute sub-agent workflow with human gates. Loads project Cursor rules from project_root.",
      inputSchema: planBuildSchema,
    },
    planBuildHandler,
  );

  server.registerTool(
    "rpbw",
    {
      title: "RPBW",
      description:
        "Shorthand alias for rewrite_plan_build_workflow. Users can type RPBW in chat as a shortcut.",
      inputSchema: planBuildSchema,
    },
    planBuildHandler,
  );

  server.registerTool(
    "story_scope_review",
    {
      title: "Story Scope Review",
      description:
        "Read-only preflight: assess whether a user story should be split into smaller vertical slices before plan-build.",
      inputSchema: {
        story: z.string().describe("Raw user story"),
        language: z.string().describe("Programming language context"),
        project_root: z
          .string()
          .describe("Absolute path to the open workspace folder"),
      },
    },
    async (args) => {
      try {
        const text = buildStoryScopeReviewPack({
          story: args.story,
          language: args.language,
          projectRoot: args.project_root,
        });
        return toolOk(text);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  return server;
}

async function main(): Promise<void> {
  console.error(`${SERVER_NAME} MCP running on stdio`);
  if (process.env.SMOKE_EXIT === "1") return;
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
```

If `registerTool` inputSchema typing differs slightly in the installed SDK version, adapt to the installed version’s documented API while keeping the same tool names and argument fields.

Unknown-tool handling is provided by the SDK; still ensure handler catch-alls use `toolError`.

- [ ] **Step 3: Build and smoke**

```powershell
npm run build
$env:SMOKE_EXIT="1"; node dist/index.js
npm test
```

Expected: build OK; stderr startup line; all tests PASS.

- [ ] **Step 4: Commit**

```powershell
git add index.ts tests/pack-format.test.ts
git commit -m @"
Wire stdio MCP server with four prompt-engineer tools.
"@
```

---

### Task 7: Full bundled skills content

**Files:**
- Replace: `skills/story-scope-review/SKILL.md`
- Create: `skills/rpbw/SKILL.md`
- Create: `skills/rpbw-handoff/SKILL.md`

**Interfaces:**
- Consumes: design spec §§8.1–8.3
- Produces: polished skill markdown Cursor can follow

- [ ] **Step 1: Write `skills/story-scope-review/SKILL.md`**

Must include YAML front matter:

```yaml
---
name: story-scope-review
description: Read-only preflight that assesses whether a user story should be split into smaller agent-sized slices before plan-build work.
---
```

Body (polished prose) covering:

- When to use / when not (not for brainstorming, full implementation, or design exploration; use before plan-build when size unclear)
- Five steps: capture → shallow scan (≤1 explore sub-agent) → sizing heuristics (keep vs split) → propose thin vertical slices table → save `docs/stories/YYYY-MM-DD-<story-slug>.md` and stop
- Output template sections: Story as stated; Recommendation; Sizing signals; Proposed slices; Deferred items; Suggested next step
- Handoff examples + integration flow: story-scope-review → user picks slice → `rpbw`/`rewrite_plan_build_workflow` with slice text only → confirm gates

- [ ] **Step 2: Write `skills/rpbw/SKILL.md`**

Front matter name `rpbw`. Cover:

- If only `RPBW` with no task → ask what to plan-build; do not call tool yet
- If `RPBW <task>` / `RPBW: task` / multiline after RPBW → call MCP tool `rpbw` with `prompt`, language inferred from project, `project_root` absolute workspace path
- After tool returns → apply prompt-rewrite-run-confirm (rewrite + Gate 0; wait yes/go at each gate)
- Agent handoff passive in plan; active handoff uses `rpbw-handoff` when user requests
- When not to use (handoff resume, story-scope, simple rewrite, direct implementation)

- [ ] **Step 3: Write `skills/rpbw-handoff/SKILL.md`**

Front matter name `rpbw-handoff`. Cover passive vs active handoff; write `docs/handoffs/YYYY-MM-DD-<feature-slug>.md` only on user request; outgoing/incoming steps; git status reconcile; Gate 2 split case; optional pause at recommended boundary without writing file unless user says handoff.

- [ ] **Step 4: Re-run skill loader test**

Run: `npm test`  
Expected: PASS (`loadBundledSkill` still matches `/story-scope-review/i`).

- [ ] **Step 5: Commit**

```powershell
git add skills/
git commit -m @"
Add polished bundled skills for story scope, RPBW, and handoff.
"@
```

---

### Task 8: README + Cursor MCP config wiring

**Files:**
- Create: `README.md`
- Modify: `%USERPROFILE%\.cursor\mcp.json` (user machine; preserve other servers)

**Interfaces:**
- Consumes: built `dist/index.js` absolute path
- Produces: documented setup + connected MCP entry

- [ ] **Step 1: Write polished `README.md`**

Sections:

1. What it is (prompt packager, not AI client)
2. Requirements (Node ≥18)
3. Install & build (`npm install`, `npm run build`)
4. Cursor MCP config example (Windows path with `\\`)
5. Tools table (four tools)
6. Recommended workflow (story scope → plan-build/RPBW → gates)
7. Artifact paths
8. Companion skill note (`prompt-rewrite-run-confirm` not bundled)
9. Dev mode (`npm run dev` / tsx)
10. License MIT

- [ ] **Step 2: Final verify**

```powershell
npm test
npm run build
$env:SMOKE_EXIT="1"; node dist/index.js
```

Expected: all PASS; build OK; startup log on stderr.

- [ ] **Step 3: Wire Cursor MCP config**

Read `%USERPROFILE%\.cursor\mcp.json` if present; else create `{ "mcpServers": {} }`.

Set:

```json
"prompt-engineer-workflow": {
  "command": "node",
  "args": [
    "C:\\Users\\rossb\\source\\repos\\prompt-engineer-workflow\\dist\\index.js"
  ]
}
```

Preserve all other `mcpServers` entries. Write valid JSON (2-space indent).

- [ ] **Step 4: Commit repo files (not mcp.json — that is user config outside the repo)**

```powershell
git add README.md
git commit -m @"
Document setup, workflow, and MCP usage in README.
"@
```

- [ ] **Step 5: Tell the user to restart Cursor**

After wiring, instruct: restart Cursor (or reload MCP) and confirm `prompt-engineer-workflow` shows Connected with tools `story_scope_review`, `rewrite_coding_prompt`, `rewrite_plan_build_workflow`, `rpbw`.

---

## Spec coverage checklist (self-review)

| Spec area | Task |
|-----------|------|
| Stack / layout / scripts / gitignore | Task 1 |
| Server identity + stdio log | Tasks 1, 6 |
| Repo root + bundled skills load | Tasks 2, 7 |
| Project rules loader + limits + security | Task 3 |
| Delegation pack format | Task 4 |
| `rewrite_coding_prompt` | Tasks 4, 6 |
| Plan-build three-phase template + gates | Task 5 |
| `rpbw` alias | Task 6 |
| `story_scope_review` | Tasks 6, 7 |
| Error handling / toolOk / toolError | Tasks 4, 6 |
| Bundled skills content | Task 7 |
| README + mcp.json wiring | Task 8 |
| MIT license | Task 1 |
| No external LLM APIs | Global + all tasks |

## Placeholder / consistency notes

- Tool argument names use snake_case in MCP schema (`confirm_before_run`, `project_root`) and camelCase in internal builders — keep that mapping in Task 6 handlers.
- `SMOKE_EXIT=1` is a test aid so `node dist/index.js` can exit during CI/smoke without hanging on stdio; production Cursor launches omit it.
- Skill filenames are `SKILL.md` (Cursor convention); loader path must match.

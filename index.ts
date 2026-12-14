#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "node:fs";
import path from "node:path";

export const SERVER_NAME = "cursor-prompt-engineer-local";
export const SERVER_VERSION = "1.1.0";
export const MAX_RULE_FILE_CHARS = 50_000;
export const MAX_RULE_TOTAL_CHARS = 120_000;

export type ProjectRulesResult = { section: string; notes: string[] };

export function getRepoRoot(currentFileDir: string = import.meta.dirname): string {
  return path.basename(currentFileDir) === "dist"
    ? path.dirname(currentFileDir)
    : currentFileDir;
}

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

// Skip the rest of oversized files, even when looking ahead for mandatory rules.
function readRulePrefix(file: string, buffer: Buffer): string {
  const fd = fs.openSync(file, "r");
  try {
    let length = 0;
    while (length < buffer.length) {
      const read = fs.readSync(fd, buffer, length, buffer.length - length, null);
      if (!read) break;
      length += read;
    }
    return buffer.toString("utf8", 0, length);
  } finally {
    fs.closeSync(fd);
  }
}

function unquote(value: string): string {
  return (value[0] === '"' || value[0] === "'") && value.endsWith(value[0])
    ? value.slice(1, -1)
    : value;
}

// Recognize only simple, unambiguous Cursor front matter. Other rules stay in scope.
function ruleScope(content: string): { mandatory?: boolean; globs?: string[] } {
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/);
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end < 0) return {};
  const header = lines.slice(1, end);
  if (header.some(line => /^alwaysApply:[ \t]*true(?:[ \t]+#.*)?$/i.test(line.trimEnd()))) {
    return { mandatory: true };
  }

  const fields = new Map<string, string>();
  for (const line of header) {
    if (!line.trim()) continue;
    const field = /^(description|globs|alwaysApply):(?:[ \t](.*))?$/.exec(line);
    if (!field || fields.has(field[1])) return {};
    fields.set(field[1], (field[2] ?? "").trim());
  }
  if (fields.has("alwaysApply") && fields.get("alwaysApply") !== "false") return {};
  if (!/^[\w .,()+/-]*$/.test(unquote(fields.get("description") ?? ""))) return {};
  const raw = fields.get("globs");
  if (!raw) return {};
  const list = raw.startsWith("[") && raw.endsWith("]") ? raw.slice(1, -1) : raw;
  return { globs: list.split(",").map(item => unquote(item.trim())) };
}

// Match from both ends of a single **. Unsupported patterns cannot prove a mismatch.
function couldMatch(glob: string, target: string[]): boolean {
  const parts = glob.toLowerCase().split("/");
  const recursive = parts.indexOf("**");
  if (
    !/^[\w.*\/-]+$/.test(glob) || !/[.*/]/.test(glob) ||
    recursive !== parts.lastIndexOf("**") ||
    parts.some(part => !part || part === "." || part === ".." ||
      (part !== "**" && part.indexOf("*") !== part.lastIndexOf("*")))
  ) return true;

  // A bare pattern can apply to a basename anywhere in the project.
  if (parts.length === 1) target = [target.at(-1)!];
  const extra = target.length - parts.length;
  if (recursive < 0 ? extra !== 0 : extra < -1) return false;
  return parts.every((part, i) => {
    if (part === "**") return true;
    const name = target[recursive >= 0 && i > recursive ? i + extra : i];
    const star = part.indexOf("*");
    if (star < 0) return name === part;
    return name.length >= part.length - 1 &&
      name.startsWith(part.slice(0, star)) && name.endsWith(part.slice(star + 1));
  });
}

export function loadProjectRulesSection(
  projectRoot: string,
  targetPaths?: string[],
): ProjectRulesResult {
  if (!path.isAbsolute(projectRoot)) {
    throw new Error("project_root must be an absolute path");
  }
  const root = path.resolve(projectRoot);
  if (!fs.existsSync(root)) {
    throw new Error(`Project root does not exist: ${root}`);
  }
  if (!fs.statSync(root).isDirectory()) {
    throw new Error(`Project root is not a directory: ${root}`);
  }

  const targets = targetPathsSchema.parse(targetPaths)?.map(file =>
    path.posix.normalize(file.replaceAll("\\", "/")).toLowerCase().split("/"));
  const candidates: string[] = [];
  for (const relativePath of [".cursorrules", "AGENTS.md"]) {
    const absolutePath = path.resolve(root, relativePath);
    if (
      fs.existsSync(absolutePath) &&
      !fs.lstatSync(absolutePath).isSymbolicLink() &&
      fs.statSync(absolutePath).isFile()
    ) {
      candidates.push(relativePath);
    }
  }

  const cursorDir = path.join(root, ".cursor");
  const rulesRoot = path.join(cursorDir, "rules");
  const nestedRules: string[] = [];
  function walkRules(directory: string): void {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        continue;
      } else if (entry.isDirectory()) {
        walkRules(absolutePath);
      } else if (
        entry.isFile() &&
        (entry.name.endsWith(".md") || entry.name.endsWith(".mdc"))
      ) {
        nestedRules.push(path.relative(root, absolutePath));
      }
    }
  }
  if (
    fs.existsSync(cursorDir) &&
    !fs.lstatSync(cursorDir).isSymbolicLink() &&
    fs.existsSync(rulesRoot) &&
    !fs.lstatSync(rulesRoot).isSymbolicLink() &&
    fs.statSync(rulesRoot).isDirectory()
  ) {
    walkRules(rulesRoot);
  }
  candidates.push(...nestedRules.sort((a, b) => a.localeCompare(b)));

  const notes: string[] = [];
  if (!candidates.length) {
    return { section: "", notes: [`No project rules found under ${root}`] };
  }

  // At most three UTF-8 bytes per UTF-16 code unit, plus one unit to detect truncation.
  const buffer = Buffer.allocUnsafe(3 * (MAX_RULE_FILE_CHARS + 1));
  const rules: { name: string; content: string; mandatory: boolean; truncated: boolean }[] = [];
  let mandatoryChars = 0;
  let optionalChars = 0;
  for (const relativePath of candidates) {
    const absolutePath = path.resolve(root, relativePath);
    if (
      absolutePath !== root &&
      !absolutePath.startsWith(root + path.sep)
    ) {
      throw new Error(`Project rule path escapes project root: ${relativePath}`);
    }

    const name = relativePath.split(path.sep).join("/");
    let content = readRulePrefix(absolutePath, buffer);
    const scope = name.endsWith(".mdc") ? ruleScope(content) : {};
    const mandatory = name === ".cursorrules" || name === "AGENTS.md" || !!scope.mandatory;
    if (targets && scope.globs && !scope.globs.some(glob => targets.some(t => couldMatch(glob, t)))) {
      notes.push(`Skipped project rule ${name} because no glob matches any target path`);
      continue;
    }
    const truncated = content.length > MAX_RULE_FILE_CHARS;
    if (truncated) {
      content =
        content.slice(0, MAX_RULE_FILE_CHARS) +
        "\n\n[Truncated at 50,000 characters]";
    }
    // Bound each group during discovery. A later mandatory rule can shrink the optional budget.
    if (mandatory) {
      if (mandatoryChars + content.length > MAX_RULE_TOTAL_CHARS) {
        notes.push(`Warning: mandatory project rule ${name} cannot fit within 120,000 characters`);
        continue;
      }
      mandatoryChars += content.length;
    } else {
      optionalChars += content.length;
      if (optionalChars > MAX_RULE_TOTAL_CHARS) {
        notes.push(`Stopped loading project rules at 120,000 characters before ${name}`);
        continue;
      }
    }
    rules.push({ name, content, mandatory, truncated });
  }

  const sections: string[] = [];
  let remaining = MAX_RULE_TOTAL_CHARS - mandatoryChars;
  for (const { name, content, mandatory, truncated } of rules) {
    if (!mandatory) {
      remaining -= content.length;
      if (remaining < 0) {
        notes.push(`Stopped loading project rules at 120,000 characters before ${name}`);
        continue;
      }
    }
    if (truncated) {
      notes.push(`Truncated project rule ${name} to 50,000 characters`);
      if (mandatory) {
        notes.push(`Warning: mandatory project rule ${name} exceeds 50,000 characters and is incomplete`);
      }
    }
    sections.push(`### ${name}\n\n${content}\n`);
  }

  return { section: sections.join("\n"), notes };
}

type DelegationPackParts = {
  nextSteps: string;
  system: string;
  user: string;
  payload: Record<string, unknown>;
};

export function buildDelegationPack(parts: DelegationPackParts): string {
  return `# Local Prompt Engineer — Cursor completes this

> No external API is called. Cursor's chat model executes this pack in-thread.

## Required next steps

${parts.nextSteps}

## System

${parts.system}

## User

${parts.user}

BEGIN_PAYLOAD_JSON
${JSON.stringify(parts.payload)}
END_PAYLOAD_JSON`;
}

const APPROVAL_RULE = `Stop and wait for a new user message containing only yes or go (ignore case and surrounding whitespace). Approval applies to the current gate only. The original request, earlier approvals and silence do not count.`;

export const THREE_PHASE_WORKFLOW_TEMPLATE = `## Phase 1 — Research

- The parent dispatches explore sub-agents for independent areas, in parallel when domains do not share state.
- Sub-agents are read-only and return summaries of key files, patterns, constraints, and risks. They make no edits.
- Each sub-agent identifies the best existing reference file for every layer touched, including its path and a 1–3 sentence description of the pattern to mirror.
- Run only feasible read-only baseline checks. Report the starting revision, exact commands, outcomes and existing failures in chat. Defer checks that write files. Mark every unrun check "not run" with the reason.
- The parent synthesizes the research summary in chat and copies it into the Phase 2 plan under Research Context, including reference implementations per layer, conventions, constraints and risks, and files that must not change.
- Gate 1: Stop and wait for the user to reply yes or go before Phase 2.

## Phase 2 — Plan

The parent performs this phase without sub-agents. Save the plan to docs/plans/YYYY-MM-DD-<feature-slug>.md, creating directories as needed and using today's date and a kebab-case feature slug.

The plan must contain these sections in this order:

1. Goal
2. Acceptance criteria — exact build and test commands, non-regressions, user-visible outcomes and a table with columns ID | Original requirement | Task | Check | Result | Evidence
   Preserve the original text alongside approved clarifications. Split compound requests into one row per independently verifiable obligation. Assign each a stable ID, task and specific check. Mark pending results "not run".
3. Research context — a durable copy of Phase 1, including a reference implementations table and a baseline table with columns Revision | Command | Outcome | Existing failure or reason deferred
4. Architecture — include a Mermaid diagram
5. Decisions table
6. Open decisions table — Gate 2 remains blocked until this table is empty or every item is resolved
7. Scope boundary
8. Out of scope
9. Tasks — checkbox tasks with exact paths, snippets, and tests; the final task runs every acceptance command; include Context7 notes for third-party libraries
10. Agent handoff — passive sizing only. Recommend task boundaries after verification and reviews. Create no file by default.
   Only when the user explicitly requests a handoff, pause the workflow and save docs/handoffs/YYYY-MM-DD-<feature-slug>.md. Record the current phase, pending gate, scope, references and two tables.
   Branch and SHA | Working changes | Approved gates and plan revision | Exact next action
   Completed tasks | Pending checks and reviews | Evidence and revision | Blockers
   Include staged, unstaged and untracked work, the plan path, approval evidence and each command, result and tested revision. Mark unknowns explicitly. With no plan, record "no plan", the original request, findings and pending gate. Do not start research or planning to fill gaps.
   On resume, respect Gate 0 before repository research. Reconcile Git status, staged and unstaged diffs and recent commits with plan checkboxes, evidence and approvals. Check for a different branch or SHA and unexpected working changes. Preserve local work and report material discrepancies before editing. Rerun stale checks and reviews when authorized.
   Preserve approvals only for unchanged approved scope. Routine checkbox and evidence updates need no new approval. For changed scope, a new tradeoff or uncertain approval, stop and seek fresh approval at the affected gate. Unresolved Open Decisions block Gate 2 and Phase 3. Resume the verified next action under existing gates.

- Gate 2: After saving the plan, resolve all Open Decisions. Only when the table is empty or all items are marked resolved, ask the user to review the plan file and reply yes or go before Phase 3. Stop and wait.

## Phase 3 — Execute

- At the first authorized point before implementation edits, run deferred baseline checks and update Research context. Keep "not run" and the reason for any still blocked.
- Dispatch a fresh sub-agent for each plan task. Pass the full task text and reference implementations inline; implementers must not read the plan file themselves.
- Mirror the research references. Do not introduce new abstractions unless the Decisions section authorizes them.
- Follow Context7-verified snippets embedded in the plan for third-party libraries.
- Run the relevant build and tests after each task.
- After each check, update the matching Acceptance criteria rows with the result and evidence. Checked tasks alone do not prove completion.
- After each task, dispatch a spec-compliance review sub-agent and then a code-quality review sub-agent. Check off the task only when checks and both reviews pass.

### Failed checks or reviews

- Report each failure immediately and pause dependent work. Compare with the baseline. A check that previously passed suggests a new regression. The same failure at baseline is an existing issue. Record an environment blocker if tooling or access prevents verification.
- Never weaken tests, hide or excuse baseline failures. Escalate scope changes and unplanned tradeoffs to the user immediately and wait for a decision.
- Repair only within approved scope. Rerun affected checks and reviews. Resume dependent work only with fresh passing evidence.
- After two unsuccessful attempts to correct the same failure, stop and escalate to the user with both attempts, outputs and impact.

### Final verification

- Rerun every acceptance-criteria command. When all pass, dispatch a fresh independent reviewer. Have them start from the original request and approved decisions to catch requirements omitted from the plan. Verify each obligation against the actual diff, check results and every Acceptance criteria row.
- Omissions, unresolved findings and missing or stale evidence block the PR summary and completion. After any fix, rerun affected checks and reviews, rerun all acceptance commands and repeat the independent review.
- Draft the PR summary at docs/pr/YYYY-MM-DD-<feature-slug>.md using why-focused capability bullets rather than a file enumeration.
- Phase 3 completion gate: Do not declare the work complete until all acceptance-criteria commands pass, the independent review confirms current evidence for every requirement and the PR summary is saved.

## Context7

When Context7 is available, call resolve-library-id and then query-docs. Batch by library and use no more than 3 Context7 calls per batch. Phase 2 verifies library guidance before embedding snippets; Phase 3 follows those verified snippets. If Context7 is unavailable, document the gap in Open Decisions before Gate 2.

## Memory rules

Durable memory belongs in docs/plans, docs/pr, and docs/handoffs (resume only). Keep the parent context lean. Make no edits in Phase 1. Do not skip Phase 2 or the Phase 3 reviews.`;

type PlanBuildArgs = {
  prompt: string;
  language: string;
  projectRoot: string;
  targetPaths?: string[];
};

export function buildPlanBuildPack(args: PlanBuildArgs): string {
  return buildDelegationPack(buildPlanBuildParts(args));
}

function buildPlanBuildParts(args: PlanBuildArgs): DelegationPackParts {
  const rules = loadProjectRulesSection(args.projectRoot, args.targetPaths);
  const hasProjectRules = rules.section.trim().length > 0;
  const nextSteps = `Ask one focused question and wait only if a material product choice cannot be inferred from the request and only the user can decide. Do not present the rewrite or Gate 0 while that choice is unresolved.
Leave repository facts such as file locations and test commands for read-only research after Gate 0 approval.
Incorporate the answer into the rewrite. A clarification reply, even "yes" or "go", never approves a gate.

Once the request is sufficiently specified, proceed directly to the rewrite in exactly two parts, without a preamble or an enclosing code fence.
Part A: Write the rewritten prompt with Phase 1, Phase 2, Phase 3, and Goal sections.
Part B: After the prompt, ask exactly "Gate 0: Reply yes or go to begin read-only research."
Do not start any phase yet. Gate 0 authorizes Phase 1 only.
At Gates 0, 1 and 2: ${APPROVAL_RULE}`;
  const system = `You are an expert prompt engineer for code-related AI tasks in Cursor.

For Part A, rewrite the user's requirements into a single self-contained prompt. Adapt the following workflow to the task and keep all phases, gates and section requirements:

${THREE_PHASE_WORKFLOW_TEMPLATE}

Also:
- Derive a short kebab-case feature slug from the task.
- Reference artifact paths docs/plans/YYYY-MM-DD-<feature-slug>.md and docs/pr/YYYY-MM-DD-<feature-slug>.md.
- Include the Context7 and memory rules within the relevant phases.
- End each phase with its gate. Require a separate, explicit yes or go at Gate 1 and Gate 2.
- End Part A with a Goal section restating the original requirements. Keep Gate 0 outside the rewritten prompt.`;
  let user = `Here is my raw prompt:

${args.prompt}

Rewrite it as an optimal self-contained three-phase plan-build prompt for Cursor AI. Programming language: ${args.language}.

The rewritten prompt must:
- Preserve all original requirements, constraints, and success criteria.
- Include every required Phase 2 section in order: Goal, Acceptance criteria, Research context, Architecture, Decisions, Open decisions, Scope boundary, Out of scope, Tasks, and Agent handoff.
- In Acceptance criteria, preserve the original text and approved clarifications. Map each obligation to a task and check, then record its result and evidence.
- In Research context, record the read-only baseline, existing failures and reasons for unrun checks. Defer checks that write files until authorized, before implementation edits.
- Persist Phase 1 research into the plan, including reference implementations per layer, conventions, constraints, risks, and files that must not change.
- Keep Agent handoff to passive sizing. Save a resume checkpoint with both tables only on explicit request. On resume, reconcile repository state, evidence and approvals and report material discrepancies before editing.
- Require Phase 3 implementers to mirror researched patterns and receive full task text plus reference implementations inline.
- Keep spec-compliance then code-quality reviews for each task. Report failures immediately, pause dependent work, compare with the baseline, repair in scope and rerun affected checks and reviews. Escalate scope changes or tradeoffs immediately and the same failure after two unsuccessful attempts.
- Rerun every acceptance-criteria command and require a fresh independent review against the original request, approved decisions, diff, check results and Acceptance criteria rows before the PR summary. Catch omissions even outside the plan. Require current evidence and repeat verification and review after fixes.
- Write the PR summary to docs/pr/YYYY-MM-DD-<feature-slug>.md with why-focused capability bullets, not a file enumeration.
- Use Context7 for third-party libraries: resolve the library, batch documentation queries by library with no more than 3 calls per batch, verify snippets during Phase 2, and follow them during Phase 3.
- Save the plan to docs/plans/YYYY-MM-DD-<feature-slug>.md and use docs/handoffs/YYYY-MM-DD-<feature-slug>.md only for user-requested resume handoffs.`;

  if (hasProjectRules) {
    user += `\n\n## Project Cursor rules

Align the rewritten workflow with these project rules:

${rules.section}`;
  }
  if (rules.notes.length > 0) {
    user += `\n\nRules loader notes:\n${rules.notes
      .map((note) => `- ${note}`)
      .join("\n")}`;
  }

  return {
    nextSteps,
    system,
    user,
    payload: {
      version: 3,
      workflow: "sub_agent_three_phase",
      language: args.language,
      hasProjectRules,
    },
  };
}

type RewriteArgs = {
  prompt: string;
  language: string;
  confirmBeforeRun: boolean;
};

export function buildRewriteCodingPromptPack(args: RewriteArgs): string {
  return buildDelegationPack(buildRewriteParts(args));
}

function buildRewriteParts(args: RewriteArgs): DelegationPackParts {
  const workflow = args.confirmBeforeRun
    ? "prompt_rewrite_run_gate"
    : "prompt_rewrite_only";
  const nextSteps = args.confirmBeforeRun
    ? `Respond in exactly two parts, without a preamble or an enclosing code fence.
Part A: Output the rewritten coding prompt.
Part B: After the prompt, ask exactly "Reply yes or go to implement this prompt."
${APPROVAL_RULE}
Do not implement until confirmed. This is a single run gate.`
    : `Output the improved prompt only. No preamble. Do not wrap the entire rewrite in a markdown code fence.
Do not implement. Do not run plan-build. Do not search the codebase unless the raw prompt explicitly asks for it.`;
  const system = `You are an expert prompt engineer for code-related AI tasks in Cursor.

Every rewritten prompt must:
1. Preserve the user's goal, constraints, and success criteria.
2. Add helpful structure: Objective, Context, Constraints, Affected areas, Acceptance criteria, and Language-specific notes for ${args.language}.
3. Be specific enough to implement. Do not invent vague TBD placeholders unless the raw prompt left items unresolved.
4. Keep multi-phase workflows, approval gates, sub-agent orchestration and plan/PR artifact paths out of the rewritten prompt itself.`;
  const user = `Here is my raw prompt:

${args.prompt}

Format this into an optimal self-contained coding prompt for Cursor AI. Programming language: ${args.language}.`;

  return {
    nextSteps,
    system,
    user,
    payload: { version: 3, workflow, language: args.language },
  };
}

type StoryScopeReviewArgs = {
  story: string;
  language: string;
  projectRoot: string;
  targetPaths?: string[];
};

export function buildStoryScopeReviewPack(args: StoryScopeReviewArgs): string {
  return buildDelegationPack(buildStoryScopeReviewParts(args));
}

function buildStoryScopeReviewParts(args: StoryScopeReviewArgs): DelegationPackParts {
  const skill = loadBundledSkill("story-scope-review");
  const rules = loadProjectRulesSection(args.projectRoot, args.targetPaths);
  const hasProjectRules = rules.section.trim().length > 0;
  const nextSteps = `Announce that you are starting Story Scope Review.
Inspect the project read-only. The only file you may write is the assessment at docs/stories/YYYY-MM-DD-<story-slug>.md.
Stop and ask the user to pick a slice number or keep the story whole.
Do not call plan-build and do not implement.`;
  const system = `You are a story-scope reviewer for code-related work in Cursor.
Follow the bundled skill exactly.

## Bundled skill

${skill}`;
  let user = `Assess this user story before plan-build:

${args.story}

Programming language context: ${args.language}.

Determine whether the story should remain whole or be split into smaller vertical slices. Save only the assessment, then wait for the user to choose a slice number or keep the story whole. Do not plan or implement.`;

  if (hasProjectRules) {
    user += `\n\n## Project Cursor rules

Apply these project rules during the assessment:

${rules.section}`;
  }
  if (rules.notes.length > 0) {
    user += `\n\nRules loader notes:\n${rules.notes
      .map((note) => `- ${note}`)
      .join("\n")}`;
  }

  return {
    nextSteps,
    system,
    user,
    payload: {
      version: 1,
      workflow: "story_scope_review",
      language: args.language,
      story: args.story,
      skillName: "story-scope-review",
      hasProjectRules,
    },
  };
}

export function toolOk(text: string) {
  return { content: [{ type: "text" as const, text }], isError: false as const };
}

function packResult(parts: DelegationPackParts) {
  return { ...toolOk(buildDelegationPack(parts)), structuredContent: parts.payload };
}

export function toolError(message: string) {
  return {
    content: [{ type: "text" as const, text: `Error: ${message}` }],
    isError: true as const,
  };
}

// Preserve whitespace in code samples while rejecting entirely blank requests.
const nonBlank = z.string().regex(/\S/, "Must contain non-whitespace text");
const codingTaskSchema = {
  prompt: nonBlank.describe("Raw coding request"),
  language: nonBlank.describe("Programming language"),
};
const projectRootSchema = z.string()
  .refine(path.isAbsolute, "project_root must be an absolute path")
  .describe("Absolute path to the open workspace folder");
const projectRelativePath = nonBlank.refine(value => {
  const parts = value.replaceAll("\\", "/").split("/");
  return value === value.trim() && !/[:*?\0\r\n]/.test(value) &&
    !!parts[0] && !!parts.at(-1) && parts.at(-1) !== "." && !parts.includes("..");
}, "Use a project-relative file path without wildcards or traversal");
const targetPathsSchema = z.array(projectRelativePath).nonempty().optional()
  .describe("Complete set of project-relative target files. Omit if any targets are uncertain.");
const projectSchema = { project_root: projectRootSchema, target_paths: targetPathsSchema };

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
        ...codingTaskSchema,
        confirm_before_run: z
          .boolean()
          .optional()
          .describe("If true, include a yes/go run gate after the rewrite"),
      },
      outputSchema: {
        version: z.literal(3),
        workflow: z.enum(["prompt_rewrite_only", "prompt_rewrite_run_gate"]),
        language: z.string(),
      },
    },
    async (args) => {
      try {
        const parts = buildRewriteParts({
          prompt: args.prompt,
          language: args.language,
          confirmBeforeRun: args.confirm_before_run ?? false,
        });
        return packResult(parts);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  const planBuildHandler = async (args: {
    prompt: string;
    language: string;
    project_root: string;
    target_paths?: string[];
  }) => {
    try {
      const parts = buildPlanBuildParts({
        prompt: args.prompt,
        language: args.language,
        projectRoot: args.project_root,
        targetPaths: args.target_paths,
      });
      return packResult(parts);
    } catch (err) {
      return toolError(err instanceof Error ? err.message : String(err));
    }
  };

  const planBuildSchema = {
    ...codingTaskSchema,
    ...projectSchema,
  };
  const planBuildOutputSchema = {
    version: z.literal(3),
    workflow: z.literal("sub_agent_three_phase"),
    language: z.string(),
    hasProjectRules: z.boolean(),
  };

  server.registerTool(
    "rewrite_plan_build_workflow",
    {
      title: "Rewrite Plan Build Workflow",
      description:
        "Rewrite into a Research → Plan → Execute sub-agent workflow with human gates. Loads project Cursor rules from project_root.",
      inputSchema: planBuildSchema,
      outputSchema: planBuildOutputSchema,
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
      outputSchema: planBuildOutputSchema,
    },
    planBuildHandler,
  );

  server.registerTool(
    "story_scope_review",
    {
      title: "Story Scope Review",
      description:
        "Assess whether to split a story. Cursor saves only the assessment under docs/stories/ and waits for scope selection.",
      inputSchema: {
        story: nonBlank.describe("Raw user story"),
        language: codingTaskSchema.language,
        ...projectSchema,
      },
      outputSchema: {
        version: z.literal(1),
        workflow: z.literal("story_scope_review"),
        language: z.string(),
        story: z.string(),
        skillName: z.literal("story-scope-review"),
        hasProjectRules: z.boolean(),
      },
    },
    async (args) => {
      try {
        const parts = buildStoryScopeReviewParts({
          story: args.story,
          language: args.language,
          projectRoot: args.project_root,
          targetPaths: args.target_paths,
        });
        return packResult(parts);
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

// npm links the executable on Unix. Node resolves the module's real path.
const isDirectRun =
  process.argv[1] != null &&
  fs.existsSync(process.argv[1]) &&
  fs.realpathSync(process.argv[1]) === import.meta.filename;

if (isDirectRun) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

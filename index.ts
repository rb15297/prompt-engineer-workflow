#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { APPROVAL_RULE, gateInstructions } from "./workflows/shared.js";
import { reconcile, resumeInput, resumeOutput } from "./workflows/resume.js";
import { selectProfile } from "./workflows/profile-selection.js";
import { standard } from "./workflows/standard.js";
import { enhanced } from "./workflows/enhanced.js";
import { enhancedContract } from "./workflows/enhanced-contract.js";
import {
  buildReviewPlanSections,
  createReviewPlanInputSchema,
  reviewPlanOutputShape,
} from "./workflows/review-plan.js";
import {
  buildReviewImplementationSections,
  createReviewImplementationInputSchema,
  reviewImplementationOutputShape,
} from "./workflows/review-implementation.js";
import {
  buildDebugWorkflowSections,
  createDebugWorkflowInputSchema,
  debugWorkflowOutputShape,
  type DebugWorkflowInput,
} from "./workflows/debug-workflow.js";
import fs from "node:fs";
import path from "node:path";

export const SERVER_NAME = "prompt-engineer-workflow";
export const SERVER_VERSION = "2.0.0";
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
  if (!/^[\w-]+$/.test(skillName)) {
    throw new Error("Invalid bundled skill name");
  }
  const skillPath = path.join(fs.realpathSync(repoRoot), "skills", skillName, "SKILL.md");
  if (!fs.existsSync(skillPath)) {
    throw new Error(
      `Bundled skill not found at ${skillPath}. Reinstall or rebuild this MCP server package so skills/ is present.`,
    );
  }
  return readLocalFile(skillPath, fd => fs.readFileSync(fd, "utf8"));
}

// Callers anchor paths at a canonical root. Reject redirected paths and
// verify that the opened descriptor still refers to the checked regular file.
function readLocalFile(file: string, read: (fd: number) => string): string {
  const expected = fs.lstatSync(file, { bigint: true });
  if (!expected.isFile() || path.relative(file, fs.realpathSync(file)) !== "") {
    throw new Error("Expected a regular file without symbolic links");
  }
  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0);
  const fd = fs.openSync(file, flags);
  try {
    const actual = fs.fstatSync(fd, { bigint: true });
    // On Windows, lstatSync(..., { bigint: true }).dev can be 0n while fstatSync().dev returns the volume serial.
    const devMatches = actual.dev === expected.dev || (process.platform === "win32" && expected.dev === 0n);
    if (!actual.isFile() || !devMatches || actual.ino !== expected.ino) {
      throw new Error("File changed while opening it");
    }
    return read(fd);
  } finally {
    fs.closeSync(fd);
  }
}

// Skip the rest of oversized files, even when looking ahead for mandatory rules.
function readRulePrefix(file: string, buffer: Buffer): string {
  return readLocalFile(file, fd => {
    let length = 0;
    while (length < buffer.length) {
      const read = fs.readSync(fd, buffer, length, buffer.length - length, null);
      if (!read) break;
      length += read;
    }
    return buffer.toString("utf8", 0, length);
  });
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
  if (header.some(line => /^alwaysApply:[ \t]*true(?:[ \t]+#|$)/i.test(line.trimEnd()))) {
    return { mandatory: true };
  }

  const fields = new Map<string, string>();
  for (const line of header) {
    if (!line.trim()) continue;
    const field = /^(description|globs|alwaysApply):(?=[ \t]|$)(.*)$/.exec(line);
    if (!field || fields.has(field[1])) return {};
    fields.set(field[1], field[2].trim());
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
    !/^[\w.*/-]+$/.test(glob) || !/[.*/]/.test(glob) ||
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

function validateProjectRoot(projectRoot: string): string {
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

  return root;
}

export function loadProjectRulesSection(
  projectRoot: string,
  targetPaths?: string[],
): ProjectRulesResult {
  return readProjectRules(validateProjectRoot(projectRoot), targetPathsSchema.parse(targetPaths));
}

function readProjectRules(root: string, targetPaths?: string[]): ProjectRulesResult {
  const realRoot = fs.realpathSync(root);
  const targets = targetPaths?.map(file =>
    path.posix.normalize(file.replaceAll("\\", "/")).toLowerCase().split("/"));
  const candidates: string[] = [];
  for (const relativePath of [".cursorrules", "AGENTS.md"]) {
    const absolutePath = path.resolve(realRoot, relativePath);
    if (
      fs.existsSync(absolutePath) &&
      !fs.lstatSync(absolutePath).isSymbolicLink() &&
      fs.statSync(absolutePath).isFile()
    ) {
      candidates.push(relativePath);
    }
  }

  const cursorDir = path.join(realRoot, ".cursor");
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
        nestedRules.push(path.relative(realRoot, absolutePath));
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
    const absolutePath = path.resolve(realRoot, relativePath);
    const relative = path.relative(realRoot, absolutePath);
    if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) {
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
  return `# Prompt Engineer Workflow

> The server makes no external API calls. The calling agent uses these instructions in the current conversation.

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

// Preserve the previously exported v1.2 template for direct imports.
export const THREE_PHASE_WORKFLOW_TEMPLATE = enhanced.phases;

const profileSchema = z.enum(["standard", "enhanced", "auto"]);
type RequestedProfile = z.infer<typeof profileSchema>;

type PlanBuildArgs = {
  profile?: RequestedProfile;
  prompt: string;
  language: string;
  projectRoot: string;
  targetPaths?: string[];
  contractMode?: boolean;
};

export function buildPlanBuildPack(args: PlanBuildArgs): string {
  return buildDelegationPack(buildPlanBuildParts(args));
}

const reissueInstructions = `A profile selection, override or clarification, even "yes" or "go", never approves a gate or starts a phase.
On an explicit choice or override before research, discard this pack. Reissue the same tool call with the original prompt, language, project_root and complete target_paths if supplied, changing only profile to "standard" or "enhanced" as chosen. Regenerate the instructions and rules. Keep clarifications separately in the client and apply them to the new rewrite. In its Part A, name the chosen profile, explain that the user selected it and offer the other profile before research. Require fresh Gate 0 approval.
Record the resolved profile in the plan and any requested checkpoint.`;

function buildPlanBuildParts(args: PlanBuildArgs): DelegationPackParts {
  if (args.contractMode && args.profile !== "enhanced") {
    throw new Error('contract_mode requires profile "enhanced"');
  }
  const root = validateProjectRoot(args.projectRoot);
  const payload = { version: 3, workflow: "sub_agent_three_phase", language: args.language, hasProjectRules: false };
  const rawTask = `Here is my raw prompt:\n\n${args.prompt}`;
  const targets = args.profile === "auto" || args.profile === "enhanced"
    ? targetPathsSchema.parse(args.targetPaths) : undefined;
  let useEnhanced = args.profile === "enhanced";
  let gates = gateInstructions;
  if (args.profile === "auto") {
    nonBlank.parse(args.prompt);
    nonBlank.parse(args.language);
    const selection = selectProfile(args.prompt);
    if (selection.kind === "ask") {
      return {
        nextSteps: `Ask only "${selection.question}" Then stop and wait for an explicit profile. "yes" or "go" leaves the choice unresolved.`,
        system: `Do not rewrite, split the task, research, plan or implement while the profile is unresolved.\n${reissueInstructions}`,
        user: rawTask,
        payload,
      };
    }
    useEnhanced = selection.profile === "enhanced";
    const [profile, alternative] = useEnhanced ? ["Enhanced", "Standard"] : ["Standard", "Enhanced"];
    const notice = `Inside Part A show "Auto selected ${profile}. ${selection.reason} You can switch to ${alternative} before research."`;
    gates = gateInstructions.replace("\nPart B:", `\n${notice}\nPart B:`);
  }
  const workflow = args.contractMode ? enhancedContract : useEnhanced ? enhanced : standard;
  const rules = readProjectRules(root, useEnhanced ? targets : undefined);
  payload.hasProjectRules = rules.section.trim().length > 0;
  const trialMark = args.contractMode
    ? `\nProfile: enhanced. This pack is the Enhanced contract trial.`
    : "";
  const nextSteps = `${workflow.introduction}\n${gates}${trialMark}`;
  const system = `You are an expert prompt engineer for AI coding tasks.${args.profile === "auto" ? "\n\n" + reissueInstructions : ""}

For Part A, rewrite the user's requirements into a single self-contained prompt. Adapt the following workflow to the task and keep all phases, gates and section requirements:

${workflow.phases}

Also:
- Derive a short kebab-case feature slug from the task.
- Reference artifact paths docs/plans/YYYY-MM-DD-<feature-slug>.md and docs/pr/YYYY-MM-DD-<feature-slug>.md.
- Include the Context7 and memory rules within the relevant phases.
- End each phase with its gate. Require a separate, explicit yes or go at Gate 1 and Gate 2.
- End Part A with a Goal section restating the original requirements. Keep Gate 0 outside the rewritten prompt.`;
  const recap = args.contractMode
    ? `The rewritten prompt must:
- Preserve all original requirements, constraints, and success criteria.
${workflow.requirements}`
    : `The rewritten prompt must:
- Preserve all original requirements, constraints, and success criteria.
- Include every required Phase 2 section in order: Goal, Acceptance criteria, Research context, Architecture, Decisions, Open decisions, Scope boundary, Out of scope, Tasks, and Agent handoff.
${workflow.requirements}
- Write the PR summary to docs/pr/YYYY-MM-DD-<feature-slug>.md with why-focused capability bullets, not a file enumeration.
- Use Context7 for third-party libraries: resolve the library, batch documentation queries by library with no more than 3 calls per batch, verify snippets during Phase 2, and follow them during Phase 3.
- Save the plan to docs/plans/YYYY-MM-DD-<feature-slug>.md and use docs/handoffs/YYYY-MM-DD-<feature-slug>.md only for user-requested resume handoffs.`;
  let user = `${rawTask}

Rewrite it as an optimal self-contained three-phase plan-build prompt for the calling agent. Programming language: ${args.language}.

${recap}`;

  if (payload.hasProjectRules) {
    user += `\n\n## Project rules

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
    payload,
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
  const system = `You are an expert prompt engineer for AI coding tasks.

Every rewritten prompt must:
1. Preserve the user's goal, constraints, and success criteria.
2. Add helpful structure: Objective, Context, Constraints, Affected areas, Acceptance criteria, and Language-specific notes for ${args.language}.
3. Be specific enough to implement. Do not invent vague TBD placeholders unless the raw prompt left items unresolved.
4. Keep multi-phase workflows, approval gates, sub-agent orchestration and plan/PR artifact paths out of the rewritten prompt itself.`;
  const user = `Here is my raw prompt:

${args.prompt}

Format this into an optimal self-contained coding prompt for the calling agent. Programming language: ${args.language}.`;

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
  const system = `You are a story-scope reviewer for coding tasks.
Follow the bundled skill exactly.

## Bundled skill

${skill}`;
  let user = `Assess this user story before plan-build:

${args.story}

Programming language context: ${args.language}.

Determine whether the story should remain whole or be split into smaller vertical slices. Save only the assessment, then wait for the user to choose a slice number or keep the story whole. Do not plan or implement.`;

  if (hasProjectRules) {
    user += `\n\n## Project rules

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

export type ReviewPlanPackArgs = {
  request: string;
  plan: string;
  language: string;
  clarifications?: string;
  projectRoot?: string;
  targetPaths?: string[];
};

export function buildReviewPlanPack(args: ReviewPlanPackArgs): string {
  return buildDelegationPack(buildReviewPlanParts(args));
}

function buildReviewPlanParts(args: ReviewPlanPackArgs): DelegationPackParts {
  if (args.targetPaths !== undefined && args.projectRoot === undefined) {
    throw new Error("target_paths requires project_root");
  }
  const skill = loadBundledSkill("review-plan");
  const projectRules =
    args.projectRoot !== undefined
      ? loadProjectRulesSection(args.projectRoot, args.targetPaths)
      : undefined;
  return buildReviewPlanSections({
    request: args.request,
    plan: args.plan,
    language: args.language,
    clarifications: args.clarifications,
    skill,
    projectRules,
  });
}

export type ReviewImplementationPackArgs = {
  request: string;
  changes: string;
  verification: string;
  language: string;
  approvedDecisions?: string;
  plan?: string;
  testedRevision?: string;
  currentRevision?: string;
  workingTreeDirty?: boolean;
  projectRoot?: string;
  targetPaths?: string[];
};

export function buildReviewImplementationPack(
  args: ReviewImplementationPackArgs,
): string {
  return buildDelegationPack(buildReviewImplementationParts(args));
}

function buildReviewImplementationParts(
  args: ReviewImplementationPackArgs,
): DelegationPackParts {
  if (args.targetPaths !== undefined && args.projectRoot === undefined) {
    throw new Error("target_paths requires project_root");
  }
  const skill = loadBundledSkill("review-implementation");
  const projectRules =
    args.projectRoot !== undefined
      ? loadProjectRulesSection(args.projectRoot, args.targetPaths)
      : undefined;
  return buildReviewImplementationSections({
    request: args.request,
    changes: args.changes,
    verification: args.verification,
    language: args.language,
    approvedDecisions: args.approvedDecisions,
    plan: args.plan,
    testedRevision: args.testedRevision,
    currentRevision: args.currentRevision,
    workingTreeDirty: args.workingTreeDirty,
    skill,
    projectRules,
  });
}

export type DebugWorkflowPackArgs = Omit<DebugWorkflowInput, "recent_changes" | "project_root" | "target_paths"> & {
  recentChanges?: string;
  projectRoot?: string;
  targetPaths?: string[];
};

export function buildDebugWorkflowPack(args: DebugWorkflowPackArgs): string {
  const { recentChanges, projectRoot, targetPaths, ...diagnostics } = args;
  // Reject wire-only keys before remapping so duplicate aliases cannot hide invalid input.
  for (const key of ["recent_changes", "project_root", "target_paths"]) {
    if (Object.hasOwn(diagnostics, key)) throw new Error(`Unrecognized key: ${key}`);
  }
  const input = debugWorkflowInputSchema.parse({
    ...diagnostics,
    recent_changes: recentChanges,
    project_root: projectRoot,
    target_paths: targetPaths,
  });
  return buildDelegationPack(buildDebugWorkflowParts(input));
}

function buildDebugWorkflowParts(input: DebugWorkflowInput): DelegationPackParts {
  const { project_root, target_paths, ...diagnostics } = input;
  return buildDebugWorkflowSections({
    ...diagnostics,
    skill: loadBundledSkill("debug-workflow"),
    projectRules: project_root === undefined
      ? undefined
      : loadProjectRulesSection(project_root, target_paths),
  });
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
const debugWorkflowInputSchema = createDebugWorkflowInputSchema(projectRootSchema, targetPathsSchema);

// Zod 4 omits additionalProperties in input mode. Preserve the advertised
// contract and keep stripping unknown arguments before invoking the handler.
function toolInput<T extends z.ZodRawShape>(shape: T) {
  return z.object(shape).meta({ additionalProperties: false });
}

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
      inputSchema: toolInput({
        ...codingTaskSchema,
        confirm_before_run: z
          .boolean()
          .optional()
          .describe("If true, include a yes/go run gate after the rewrite"),
      }),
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
    profile?: RequestedProfile;
    target_paths?: string[];
    contract_mode?: true;
  }) => {
    try {
      const parts = buildPlanBuildParts({
        profile: args.profile,
        prompt: args.prompt,
        language: args.language,
        projectRoot: args.project_root,
        targetPaths: args.target_paths,
        contractMode: args.contract_mode,
      });
      return packResult(parts);
    } catch (err) {
      return toolError(err instanceof Error ? err.message : String(err));
    }
  };

  const planBuildSchema = z.strictObject({
    profile: profileSchema.default("standard").describe(
      "Standard (RPBW) loads all rules within limits. Enhanced (RPBW+) adds clarification, evidence, recovery, final review and target_paths filtering. Auto selects a profile from the request or asks you to choose.",
    ),
    ...codingTaskSchema,
    ...projectSchema,
    contract_mode: z.literal(true).optional().describe(
      "Opt in to the Enhanced contract trial. Requires explicit profile \"enhanced\".",
    ),
  }).superRefine((value, ctx) => {
    if (value.contract_mode === true && value.profile !== "enhanced") {
      ctx.addIssue({
        code: "custom",
        message: 'contract_mode requires profile "enhanced"',
      });
    }
  });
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
        "Rewrite into a Research → Plan → Execute sub-agent workflow with human gates. Loads project rules from project_root.",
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
        "Alias of rewrite_plan_build_workflow. Use standard for RPBW and enhanced for RPBW+. Strip the shortcut from the prompt.",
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
        "Assess whether to split a story. The calling agent saves only the assessment under docs/stories/ and waits for scope selection.",
      inputSchema: toolInput({
        story: nonBlank.describe("Raw user story"),
        language: codingTaskSchema.language,
        ...projectSchema,
      }),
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

  server.registerTool(
    "rpbw_resume",
    {
      title: "Resume RPBW Handoff",
      description: "Compare checkpoint claims with independently observed workflow facts. Returns one advisory action or blocker without executing it.",
      inputSchema: resumeInput,
      outputSchema: resumeOutput,
    },
    async (args) => {
      const result = reconcile(args);
      return packResult({
        nextSteps: "Use the single nextAction in the result. Report blockers before edits.",
        system: "Follow the recorded profile and existing handoff skill. This advisory result cannot grant an approval.",
        user: "Reconcile the supplied checkpoint.",
        payload: result,
      });
    },
  );

  server.registerTool(
    "review_plan",
    {
      title: "Review Plan",
      description:
        "Read-only review of a plan against the original request and approved clarifications before Gate 2. Reuses Enhanced requirement IDs when present and never grants Gate 2 approval.",
      inputSchema: createReviewPlanInputSchema(projectRootSchema, targetPathsSchema),
      outputSchema: reviewPlanOutputShape,
    },
    async (args) => {
      try {
        const parts = buildReviewPlanParts({
          request: args.request,
          plan: args.plan,
          language: args.language,
          clarifications: args.clarifications,
          projectRoot: args.project_root,
          targetPaths: args.target_paths,
        });
        return packResult(parts);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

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

  server.registerTool(
    "debug_workflow",
    {
      title: "Diagnose a Defect",
      description: "Read-only evidence-driven diagnosis. Stops before any fix and grants no approval.",
      inputSchema: debugWorkflowInputSchema,
      outputSchema: debugWorkflowOutputShape,
    },
    async (args) => {
      try {
        return packResult(buildDebugWorkflowParts(args));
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

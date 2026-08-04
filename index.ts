#!/usr/bin/env node
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SERVER_NAME = "cursor-prompt-engineer-local";
export const SERVER_VERSION = "1.0.0";
export const MAX_RULE_FILE_CHARS = 50_000;
export const MAX_RULE_TOTAL_CHARS = 120_000;

export type ProjectRulesResult = { section: string; notes: string[] };

export function getRepoRoot(currentFileDir: string = __dirname): string {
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

export function loadProjectRulesSection(
  projectRoot: string,
): ProjectRulesResult {
  const root = path.resolve(projectRoot);
  if (!fs.existsSync(root)) {
    throw new Error(`Project root does not exist: ${root}`);
  }
  if (!fs.statSync(root).isDirectory()) {
    throw new Error(`Project root is not a directory: ${root}`);
  }

  const candidates: string[] = [];
  for (const relativePath of [".cursorrules", "AGENTS.md"]) {
    const absolutePath = path.resolve(root, relativePath);
    if (fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile()) {
      candidates.push(relativePath);
    }
  }

  const rulesRoot = path.join(root, ".cursor", "rules");
  const nestedRules: string[] = [];
  function walkRules(directory: string): void {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walkRules(absolutePath);
      } else if (
        entry.isFile() &&
        (entry.name.endsWith(".md") || entry.name.endsWith(".mdc"))
      ) {
        nestedRules.push(path.relative(root, absolutePath));
      }
    }
  }
  if (fs.existsSync(rulesRoot) && fs.statSync(rulesRoot).isDirectory()) {
    walkRules(rulesRoot);
  }
  candidates.push(...nestedRules.sort((a, b) => a.localeCompare(b)));

  const notes: string[] = [];
  const sections: string[] = [];
  let totalChars = 0;
  for (const relativePath of candidates) {
    const absolutePath = path.resolve(root, relativePath);
    if (
      absolutePath !== root &&
      !absolutePath.startsWith(root + path.sep)
    ) {
      throw new Error(`Project rule path escapes project root: ${relativePath}`);
    }

    let content = fs.readFileSync(absolutePath, "utf8");
    if (content.length > MAX_RULE_FILE_CHARS) {
      content =
        content.slice(0, MAX_RULE_FILE_CHARS) +
        "\n\n[Truncated at 50,000 characters]";
      notes.push(`Truncated project rule ${relativePath} to 50,000 characters`);
    }
    if (totalChars + content.length > MAX_RULE_TOTAL_CHARS) {
      notes.push(
        `Stopped loading project rules at 120,000 characters before ${relativePath}`,
      );
      break;
    }

    const headerPath = relativePath.split(path.sep).join("/");
    sections.push(`### ${headerPath}\n\n${content}\n`);
    totalChars += content.length;
  }

  if (sections.length === 0) {
    notes.push(`No project rules found under ${root}`);
    notes.push("No rules were loaded.");
  }

  return { section: sections.join("\n"), notes };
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

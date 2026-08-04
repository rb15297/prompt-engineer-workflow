#!/usr/bin/env node
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SERVER_NAME = "cursor-prompt-engineer-local";
export const SERVER_VERSION = "1.0.0";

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

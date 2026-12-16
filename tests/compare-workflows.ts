import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { captureWorkflows, compareWorkflows, exitStatus } from "./workflow-comparison.ts";

const pin = "e6bb6686ccc8fd0ae004160fa8f05096805007e8";

function samePath(left: string, right: string) {
  return path.relative(left, right) === "";
}

// dist is ignored by Git. Compare against in-memory compiler output without rebuilding either checkout.
async function checkBuild(root: string, entry: string) {
  const { default: ts } = await import("typescript");
  const config = ts.getParsedCommandLineOfConfigFile(path.join(root, "tsconfig.json"), {}, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic: error => { throw new Error(String(error.messageText)); },
  });
  if (!config || config.errors.length) throw new Error("Invalid tsconfig.json");
  let checked = false;
  ts.createProgram(config.fileNames, config.options).emit(undefined, (file, source) => {
    if (!file.endsWith(".js")) return;
    if (fs.readFileSync(file, "utf8") !== source) throw new Error(`Stale ${file}. Run npm run build.`);
    if (samePath(fs.realpathSync.native(file), entry)) checked = true;
  });
  if (!checked) throw new Error("Server entry is not a compiler output");
}

function checkout(file: string) {
  if (!path.isAbsolute(file)) throw new Error("Expected an absolute path to dist/index.js");
  const entry = fs.realpathSync.native(file);
  const root = path.dirname(path.dirname(entry));
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
  // Ask Git whether cwd is the root. Its absolute path spelling can differ from Node's on Windows.
  if (!samePath(entry, path.join(root, "dist", "index.js")) ||
      git("rev-parse", "--is-inside-work-tree") !== "true" || git("rev-parse", "--show-prefix") !== "") {
    throw new Error("Expected dist/index.js in a Git checkout");
  }
  const sha = git("rev-parse", "--verify", "HEAD");
  if (git("status", "--porcelain", "--untracked-files=all")) throw new Error("Expected a clean checkout");
  return { root, entry, sha };
}

async function inspect(build: ReturnType<typeof checkout>) {
  await checkBuild(build.root, build.entry);
  const { server, records } = await captureWorkflows(build.entry);
  const pkg = JSON.parse(fs.readFileSync(path.join(build.root, "package.json"), "utf8"));
  if (!server || server.version !== pkg.version || pkg.name !== server.name) {
    throw new Error("Server identity differs from the expected package");
  }
  return { sha: build.sha, server, records };
}

let side = "baseline";
try {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new Error("Pass absolute v1.3 and candidate dist/index.js paths");
  const before = checkout(args[0]);
  if (before.sha !== pin) throw new Error(`Expected v1.3.0 at ${pin}, received ${before.sha}`);
  side = "candidate";
  const after = checkout(args[1]);
  if (samePath(before.root, after.root)) throw new Error("Use two distinct checkouts");
  if (!samePath(after.root, fs.realpathSync.native(path.resolve(import.meta.dirname, "..")))) {
    throw new Error("Run the comparison script from the candidate checkout");
  }
  side = "baseline";
  const baseline = await inspect(before);
  if (baseline.server.version !== "1.3.0") throw new Error("Expected baseline server version 1.3.0");
  side = "candidate";
  const candidate = await inspect(after);
  if (candidate.server.name !== "prompt-engineer-workflow" && candidate.server.name !== baseline.server.name) {
    throw new Error("Candidate does not advertise an expected server identity");
  }
  const report = compareWorkflows(baseline, candidate);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = exitStatus(report);
} catch (error) {
  console.error(`${side}: ${error instanceof Error ? error.message : String(error)}`);
  console.log(JSON.stringify({ status: "incomplete", side }));
  process.exitCode = 2;
}

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(import.meta.dirname, "..");
const fixture = path.join(root, "tests", "fixtures", "rules-project");
const entry = path.join(root, "dist", "index.js");
const task = { prompt: "Add CSV export", language: "TypeScript" };
const plan = { ...task, project_root: fixture };
const story = { story: task.prompt, language: task.language, project_root: fixture };

async function startServer(t: TestContext, script = entry) {
  const client = new Client({ name: "integration-test", version: "1.0.0" });
  t.after(() => client.close());
  // Deliberately run outside the package, as an editor would.
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [script],
    cwd: fixture,
  }));
  return client;
}

async function call(client: Client, name: string, args: Record<string, unknown>) {
  const result = await client.callTool({ name, arguments: args });
  assert.equal(result.isError, false, JSON.stringify(result.content));
  assert.ok(Array.isArray(result.content));
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, "text");
  const text: string = result.content[0].text;
  // The last three lines frame the payload, even when the story mentions a marker.
  const [begin, json, end] = text.split("\n").slice(-3);
  assert.equal(begin, "BEGIN_PAYLOAD_JSON");
  assert.equal(end, "END_PAYLOAD_JSON");
  return { text, payload: JSON.parse(json) };
}

test("compiled server advertises the package version and serves all four tools", async (t) => {
  const client = await startServer(t);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.deepEqual(client.getServerVersion(), { name: pkg.name, version: pkg.version });
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), [
    "rewrite_coding_prompt", "rewrite_plan_build_workflow", "rpbw", "story_scope_review",
  ]);

  const workflow = await call(client, "rewrite_plan_build_workflow", plan);
  assert.deepEqual(await call(client, "rpbw", plan), workflow);
  assert.match(workflow.text, /root-cursorrules/);
  assert.deepEqual(workflow.payload, {
    version: 3, workflow: "sub_agent_three_phase", language: task.language, hasProjectRules: true,
  });

  const rewrite = await call(client, "rewrite_coding_prompt", task);
  assert.equal(rewrite.payload.workflow, "prompt_rewrite_only");
  const gated = await call(client, "rewrite_coding_prompt", { ...task, confirm_before_run: true });
  assert.equal(gated.payload.workflow, "prompt_rewrite_run_gate");

  const request = { ...story, story: "Document BEGIN_PAYLOAD_JSON\nand END_PAYLOAD_JSON." };
  const review = await call(client, "story_scope_review", request);
  assert.match(review.text, /## Assessment format/);
  assert.match(review.text, /root-cursorrules/);
  assert.deepEqual(review.payload, {
    version: 1, workflow: "story_scope_review", language: task.language,
    story: request.story, skillName: "story-scope-review", hasProjectRules: true,
  });
});

test("only rule-aware tools accept target_paths and report whether rules were emitted", async (t) => {
  const client = await startServer(t);
  const project_root = fs.mkdtempSync(path.join(os.tmpdir(), "stdio-rules-"));
  t.after(() => fs.rmSync(project_root, { recursive: true, force: true }));
  const dir = path.join(project_root, ".cursor", "rules");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "doc.mdc"), "---\nglobs: docs/**\n---\nDOC-RULE");
  const { tools } = await client.listTools();
  for (const { name, inputSchema } of tools) {
    const acceptsPaths = name !== "rewrite_coding_prompt";
    assert.equal(Object.hasOwn(inputSchema.properties!, "target_paths"), acceptsPaths, name);
    if (!acceptsPaths) continue;
    const args = { ...(name === "story_scope_review" ? story : plan), project_root };
    const all = await call(client, name, args);
    assert.match(all.text, /DOC-RULE/);
    assert.equal(all.payload.hasProjectRules, true);
    assert.deepEqual(await call(client, name, { ...args, target_paths: ["docs/new.md"] }), all);
    const filtered = await call(client, name, { ...args, target_paths: ["src/app.ts"] });
    assert.doesNotMatch(filtered.text, /DOC-RULE|## Project Cursor rules|No project rules found/);
    assert.match(filtered.text, /doc\.mdc.*target/i);
    assert.equal(filtered.payload.hasProjectRules, false);
  }
});

test("invalid requests return tool errors and leave the server ready for the next call", async (t) => {
  const client = await startServer(t);
  const invalid: [string, Record<string, unknown>][] = [
    ["rewrite_coding_prompt", { ...task, prompt: "" }],
    ["rewrite_coding_prompt", { ...task, language: "  " }],
    ["rewrite_coding_prompt", { ...task, confirm_before_run: "yes" }],
    ["rewrite_plan_build_workflow", { ...plan, prompt: " \t\n" }],
    ["rpbw", { ...plan, language: "" }],
    ["rpbw", { ...plan, project_root: "" }],
    ["rpbw", { ...plan, project_root: "." }],
    ["rpbw", { ...plan, target_paths: [] }],
    ["rpbw", { ...plan, target_paths: ["  "] }],
    ["rewrite_plan_build_workflow", { ...plan, target_paths: ["/absolute/path"] }],
    ["rewrite_plan_build_workflow", { ...plan, target_paths: ["src/../file.ts"] }],
    ["story_scope_review", { ...story, target_paths: ["C:\\file.ts"] }],
    ["story_scope_review", { ...story, target_paths: ["file.ts", "..\\file.ts"] }],
    ["story_scope_review", { ...story, story: "  " }],
    ["story_scope_review", { ...story, language: "\n" }],
    ["story_scope_review", { ...story, project_root: "." }],
    ["story_scope_review", { ...story, project_root: path.join(fixture, "missing") }],
    ["rewrite_plan_build_workflow", task],
  ];
  for (const [name, args] of invalid) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, true, `${name} accepted ${JSON.stringify(args)}`);
    assert.doesNotMatch(JSON.stringify(result.content), /root-cursorrules/);
  }
  await call(client, "rpbw", plan);
});

test("a symlinked npm executable answers initialization", {
  skip: process.platform === "win32" && "Windows npm uses command shims",
}, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-bin-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const bin = path.join(dir, "cursor-prompt-engineer-local");
  fs.symlinkSync(entry, bin);
  const client = await startServer(t, bin);
  assert.equal((await client.listTools()).tools.length, 4);
});

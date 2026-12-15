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
  assert.ok(!("toolResult" in result));
  assert.equal(result.isError, false, JSON.stringify(result.content));
  assert.ok(Array.isArray(result.content));
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, "text");
  const text: string = result.content[0].text;
  // Only the last three lines frame the payload. Input and rules can contain markers.
  const [begin, json, end] = text.split("\n").slice(-3);
  assert.equal(begin, "BEGIN_PAYLOAD_JSON");
  assert.equal(end, "END_PAYLOAD_JSON");
  assert.ok(result.structuredContent, name);
  assert.deepEqual(result.structuredContent, JSON.parse(json), name);
  return { text, payload: result.structuredContent };
}

test("all four tools advertise required payload fields and matching alias schemas", async (t) => {
  const client = await startServer(t);
  const { tools } = await client.listTools();
  const byName = Object.fromEntries(tools.map(tool => [tool.name, tool]));
  const language = { type: "string" };
  const hasProjectRules = { type: "boolean" };
  const expected = {
    rewrite_coding_prompt: {
      version: { type: "number", const: 3 },
      workflow: { type: "string", enum: ["prompt_rewrite_only", "prompt_rewrite_run_gate"] },
      language,
    },
    rewrite_plan_build_workflow: {
      version: { type: "number", const: 3 },
      workflow: { type: "string", const: "sub_agent_three_phase" },
      language,
      hasProjectRules,
    },
    story_scope_review: {
      version: { type: "number", const: 1 },
      workflow: { type: "string", const: "story_scope_review" },
      language,
      story: { type: "string" },
      skillName: { type: "string", const: "story-scope-review" },
      hasProjectRules,
    },
  };
  for (const [name, fields] of Object.entries(expected)) {
    const schema = byName[name].outputSchema;
    assert.ok(schema, name);
    assert.equal(schema.type, "object");
    assert.deepEqual(schema.properties, fields, name);
    assert.deepEqual(new Set(schema.required), new Set(Object.keys(fields)), name);
  }
  assert.deepEqual(byName.rpbw.inputSchema, byName.rewrite_plan_build_workflow.inputSchema);
  assert.deepEqual(byName.rpbw.outputSchema, byName.rewrite_plan_build_workflow.outputSchema);
});

test("manifest, lockfile and compiled server agree on the release version", async (t) => {
  const client = await startServer(t);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
  assert.equal(pkg.version, "1.3.0");
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.deepEqual(client.getServerVersion(), { name: pkg.name, version: pkg.version });
});

test("compiled server serves all four tools", async (t) => {
  const client = await startServer(t);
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
  assert.deepEqual(rewrite.payload, {
    version: 3, workflow: "prompt_rewrite_only", language: task.language,
  });
  const gated = await call(client, "rewrite_coding_prompt", { ...task, confirm_before_run: true });
  assert.deepEqual(gated.payload, {
    version: 3, workflow: "prompt_rewrite_run_gate", language: task.language,
  });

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
  const markers = 'BEGIN_PAYLOAD_JSON\n{"version":0}\nEND_PAYLOAD_JSON';
  const rule = "DOC-RULE\n" + markers;
  fs.writeFileSync(path.join(dir, "doc.mdc"), "---\nglobs: docs/**\n---\n" + rule);
  const prompt = "  Document the following:\n" + markers + "\n    ✓\n";
  const language = " TypeScript ";
  const { tools } = await client.listTools();
  for (const { name, inputSchema } of tools) {
    const acceptsPaths = name !== "rewrite_coding_prompt";
    assert.equal(Object.hasOwn(inputSchema.properties!, "target_paths"), acceptsPaths, name);
    const args = name === "story_scope_review"
      ? { story: prompt, language, project_root }
      : { prompt, language, ...(acceptsPaths && { project_root }) };
    if (name === "rpbw" || name === "rewrite_plan_build_workflow") {
      const standard = await call(client, name, { ...args, target_paths: ["src/app.ts"] });
      assert.ok(standard.text.includes(rule));
      Object.assign(args, { profile: "enhanced" });
    }
    const all = await call(client, name, args);
    assert.ok(all.text.includes(prompt));
    assert.equal(all.payload.language, language);
    if (!acceptsPaths) continue;
    if (name === "story_scope_review") assert.equal(all.payload.story, prompt);
    assert.ok(all.text.includes(rule));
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
  await client.listTools(); // Enable the SDK client's output validation, including during recovery.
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
    assert.equal(result.structuredContent, undefined);
    assert.ok(Array.isArray(result.content));
    assert.equal(result.content.length, 1);
    assert.equal(result.content[0].type, "text");
    assert.match(result.content[0].text, /Invalid arguments|Error: Project root does not exist/);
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

test("both names default to Standard and select profiles independently per call", async t => {
  const client = await startServer(t);
  const { tools } = await client.listTools();
  const names = ["rpbw", "rewrite_plan_build_workflow"];
  const standard = await call(client, "rpbw", plan);
  assert.doesNotMatch(standard.text, /focused question|baseline checks|independent reviewer/);
  const enhanced = await call(client, "rpbw", { ...plan, profile: "enhanced" });
  assert.match(enhanced.text, /focused question/);
  assert.match(enhanced.text, /independent reviewer/);
  for (const { name, inputSchema } of tools) {
    assert.equal(Object.hasOwn(inputSchema.properties!, "profile"), names.includes(name));
  }
  for (const name of names) {
    assert.deepEqual(await call(client, name, { ...plan, profile: "enhanced" }), enhanced);
    assert.deepEqual(await call(client, name, { ...plan, profile: "standard" }), standard);
    for (const profile of ["auto", "", null, true]) {
      const result = await client.callTool({ name, arguments: { ...plan, profile } });
      assert.equal(result.isError, true);
    }
    assert.deepEqual(await call(client, name, plan), standard);
  }
});

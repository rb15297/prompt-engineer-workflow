import { normalizePackBranding } from "./pack-branding.ts";
import assert from "node:assert/strict";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { cases } from "./workflow-cases.ts";

const names = ["rpbw", "rewrite_plan_build_workflow"] as const;
const profiles = ["standard", "enhanced", "omitted"] as const;
const fixtures = path.resolve(import.meta.dirname, "fixtures");
const matrix = cases.flatMap(scenario => profiles.flatMap(profile => names.map(tool => ({
  case: scenario.id, tool, profile,
  input: {
    prompt: scenario.prompt, language: "TypeScript", fixture: scenario.fixture,
    ...(scenario.targets && { target_paths: scenario.targets }),
    ...(profile !== "omitted" && { profile }),
  },
}))));

type Call = typeof matrix[number];
type Key = Pick<Call, "case" | "tool" | "profile">;
export type WorkflowRecord = Call & { text: string; structuredContent: unknown };
export type Failure = Key & {
  side: "baseline" | "candidate";
  assertion: string;
  expected: unknown;
  actual: unknown;
};

export async function captureWorkflows(entry: string) {
  assert.ok(path.isAbsolute(entry), "Provide an absolute path to dist/index.js");
  const client = new Client({ name: "workflow-comparison", version: "1.0.0" });
  const records: WorkflowRecord[] = [];
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], cwd: fixtures }));
    const { tools } = await client.listTools();
    const [short, long] = names.map(name => tools.find(tool => tool.name === name));
    assert.ok(short && long && short.outputSchema, "Missing workflow alias or schema");
    assert.deepEqual(short.inputSchema, long.inputSchema);
    assert.deepEqual(short.outputSchema, long.outputSchema);
    const fields = {
      version: { type: "number", const: 3 }, workflow: { type: "string", const: "sub_agent_three_phase" },
      language: { type: "string" }, hasProjectRules: { type: "boolean" },
    };
    assert.equal(short.outputSchema.type, "object");
    assert.deepEqual(short.outputSchema.properties, fields);
    assert.deepEqual(new Set(short.outputSchema.required), new Set(Object.keys(fields)));

    for (const call of matrix) {
      // The report uses the fixture name. Both servers receive the same absolute path.
      const { fixture, ...args } = structuredClone(call.input);
      const project_root = path.resolve(fixtures, fixture);
      try {
        const result = await client.callTool({ name: call.tool, arguments: { ...args, project_root } });
        assert.equal(result.isError, false, JSON.stringify(result.content));
        assert.ok(Array.isArray(result.content) && result.content.length === 1);
        const [block] = result.content;
        assert.ok(block.type === "text" && typeof block.text === "string");
        records.push({ ...call, input: structuredClone(call.input), text: block.text, structuredContent: result.structuredContent });
      } catch (error) {
        throw new Error(`${call.case}/${call.tool}/${call.profile}: ${error}`, { cause: error });
      }
    }
    return { server: client.getServerVersion(), records };
  } finally {
    await client.close();
  }
}

type Check = (assertion: string, expected: unknown, actual: unknown) => void;

// Normalize only the final loader note for the known root, never paths in user examples.
export function normalizeWorkflowText(text: string, root: string) {
  const value = text.replaceAll("\r\n", "\n");
  const end = value.lastIndexOf("\nBEGIN_PAYLOAD_JSON\n");
  const prefix = "\nRules loader notes:\n- No project rules found under ";
  if (end < 0 || !value.slice(0, end).endsWith(prefix + root + "\n")) return value;
  return value.slice(0, end - root.length - 1) + "<fixture>\n" + value.slice(end);
}

function inspectRules(rules: string, call: Call, check: Check) {
  const docs = ".cursor/rules/docs.mdc";
  const source = ".cursor/rules/source.mdc";
  const scoped = call.input.fixture === "comparison-project";
  const bodies: Record<string, string> = scoped ? {
    "AGENTS.md": "Keep the comparison project rule.",
    [docs]: "---\nglobs: docs/**\n---\nKeep the documentation rule.",
    [source]: "---\nglobs: src/**/*.ts\n---\nKeep the source rule.",
  } : { "AGENTS.md": "Use the existing invoice query. No new dependencies. Run npm test and npm run build." };
  const excluded = call.profile !== "enhanced" ? [] :
    call.case === "fully-specified" ? [source] : call.case === "multi-system" ? [docs] : [];
  const included = Array.from(rules.matchAll(/^### (.+)$/gm), match => match[1]);
  const skipped = Array.from(rules.matchAll(/^- Skipped project rule (.+) because no glob matches any target path$/gm), match => match[1]);
  check("rules.included", Object.keys(bodies).filter(name => !excluded.includes(name)), included);
  check("rules.skipped", excluded, skipped);
  for (const [name, body] of Object.entries(bodies)) {
    if (excluded.includes(name)) check("rules.excluded." + name, false, rules.includes(body.split("\n").at(-1)!));
    else check("rules.body." + name, true, rules.includes(`### ${name}\n\n${body}\n`));
  }
  return { included, skipped };
}

function inspect(call: Call, record: WorkflowRecord, check: Check) {
  const scenario = cases.find(c => c.id === call.case)!;
  check("input", call.input, record.input);
  const { text } = record;
  // Separate the echo by length. Blank lines and payload markers are legal prompt text.
  const frame = "\n## User\n\nHere is my raw prompt:\n\n";
  const boundary = text.indexOf(frame);
  check("prompt.frame", true, boundary >= 0);
  const instructions = boundary < 0 ? "" : text.slice(0, boundary);
  const user = boundary < 0 ? "" : text.slice(boundary + frame.length);
  const echo = user.slice(0, scenario.prompt.length);
  check("prompt.echo", scenario.prompt, echo);
  const tail = user.slice(scenario.prompt.length);
  check("prompt.end", true, tail.startsWith("\n\nRewrite it as an optimal"));
  const requirements = Object.fromEntries(Object.entries(scenario.obligations).map(([id, phrase]) => {
    const present = echo.includes(phrase);
    check("requirements." + id, true, present);
    return [id, present];
  }));

  const standard = instructions.includes("Respond in exactly two parts");
  const clarify = instructions.includes("Ask one focused question");
  const independent = instructions.includes("independent reviewer");
  const observedProfile = standard && !clarify && !independent ? "standard" :
    !standard && clarify && independent ? "enhanced" : "unknown";
  const enhanced = call.profile === "enhanced";
  check("profile", enhanced ? "enhanced" : "standard", observedProfile);
  if (enhanced) {
    for (const [name, pattern] of Object.entries(scenario.enhanced ?? {})) {
      check("guidance." + name, true, pattern.test(instructions));
    }
  }

  const gates = instructions.split("\n").filter(line => /Gate [012]:/.test(line));
  const patterns = [
    /Gate 0: Reply yes or go to begin read-only research/,
    /Gate 1:.*yes or go before Phase 2/,
    /Gate 2:.*Open Decisions.*yes or go before Phase 3/,
  ];
  check("gates.count", 3, gates.length);
  patterns.forEach((pattern, i) => {
    if (!pattern.test(gates[i] ?? "")) {
      check("gates.gate" + i, "fresh approval before Phase " + (i + 1),
        gates.find(line => line.includes("Gate " + i + ":")) ?? "missing");
    }
  });
  check("gates.fresh", true, /new user message containing only yes or go.*current gate only/.test(instructions));
  check("reviews.order", true, /spec-compliance review.*then a code-quality review/.test(instructions));

  const rules = inspectRules(tail.split("\n## Project Cursor rules\n")[1] ?? "", call, check);
  const [begin, json, end] = text.split("\n").slice(-3);
  check("payload.frame", ["BEGIN_PAYLOAD_JSON", "END_PAYLOAD_JSON"], [begin, end]);
  let payload: unknown;
  try { payload = JSON.parse(json); } catch { payload = null; }
  const expected = {
    version: 3, workflow: "sub_agent_three_phase", language: call.input.language,
    hasProjectRules: rules.included.length > 0,
  };
  check("payload", expected, payload);
  check("structuredContent", expected, record.structuredContent);
  return { ...record, text, observedProfile, requirements, gates, rules, payload };
}

export function validateWorkflows(records: WorkflowRecord[], side: Failure["side"]) {
  const failures: Failure[] = [];
  const key = (call: Key) => JSON.stringify([call.case, call.tool, call.profile]);
  const byKey = new Map<string, WorkflowRecord>();
  function checker({ case: id, tool, profile }: Key): Check {
    return (assertion, expected, actual) => {
      if (!isDeepStrictEqual(actual, expected)) {
        failures.push({ case: id, tool, profile, side, assertion, expected, actual: actual ?? null });
      }
    };
  }
  for (const record of records) {
    const id = key(record);
    if (!matrix.some(call => key(call) === id)) checker(record)("matrix.extra", false, true);
    else if (byKey.has(id)) checker(record)("matrix.duplicate", false, true);
    else byKey.set(id, { ...record,
      text: normalizePackBranding(
        normalizeWorkflowText(record.text, path.resolve(fixtures, record.input.fixture)),
        record.input.prompt, record.input.language,
      ),
    });
  }
  const validated = matrix.flatMap(call => {
    const record = byKey.get(key(call));
    const check = checker(call);
    if (!record) {
      check("matrix.present", true, false);
      return [];
    }
    function parity(name: string, other: Key) {
      const reference = byKey.get(key(other));
      if (reference) {
        check(name + ".text", reference.text, record!.text);
        check(name + ".structuredContent", reference.structuredContent, record!.structuredContent);
      }
    }
    if (call.tool !== "rpbw") parity("alias", { ...call, tool: "rpbw" });
    if (call.profile === "omitted") parity("default", { ...call, profile: "standard" });
    return [inspect(call, record, check)];
  });
  return { records: validated, failures };
}

type Capture = Awaited<ReturnType<typeof captureWorkflows>> & { sha: string };

export function compareWorkflows(before: Capture, after: Capture) {
  const baseline = validateWorkflows(before.records, "baseline");
  const candidate = validateWorkflows(after.records, "candidate");
  const failures = [...baseline.failures, ...candidate.failures];
  const comparisons = matrix.map(({ case: id, tool, profile }) => {
    const key = { case: id, tool, profile };
    const matches = (r: Key) => r.case === id && r.tool === tool && r.profile === profile;
    const left = baseline.records.find(matches);
    const right = candidate.records.find(matches);
    // Missing keys already have a matrix.present diagnostic on the affected side.
    if (left && right) {
      for (const field of ["input", "text", "structuredContent", "payload", "observedProfile", "requirements", "gates", "rules"] as const) {
        if (!isDeepStrictEqual(left[field], right[field])) {
          failures.push({ ...key, side: "candidate", assertion: "comparison." + field,
            expected: left[field], actual: right[field] ?? null });
        }
      }
    }
    return { ...key, baseline: left ?? null, candidate: right ?? null };
  });
  return {
    scope: "Emitted MCP instructions only. Cursor behavior was not tested.",
    baseline: { sha: before.sha, server: before.server },
    candidate: { sha: after.sha, server: after.server },
    comparisons, failures,
  };
}

export function exitStatus(report: { failures: Failure[] }) {
  return report.failures.length ? 1 : 0;
}

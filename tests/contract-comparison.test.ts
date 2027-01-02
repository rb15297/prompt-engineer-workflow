import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { cases } from "./workflow-cases.ts";
import { captureWorkflows, normalizeWorkflowText, type WorkflowRecord } from "./workflow-comparison.ts";

const entry = path.resolve(import.meta.dirname, "../dist/index.js");
const fixtures = path.resolve(import.meta.dirname, "fixtures");
const aliases = ["rpbw", "rewrite_plan_build_workflow"] as const;
const frame = "\n## User\n\nHere is my raw prompt:\n\n";
const baselineLengths: Record<(typeof cases)[number]["id"], number> = {
  "small-edit": 11665,
  "invoice-export": 11708,
  "fully-specified": 11728,
  "failed-check": 11620,
  "stale-handoff": 11795,
  "multi-system": 11693,
};
const planSections = [
  "1. Goal", "2. Acceptance criteria", "3. Research context", "4. Architecture", "5. Decisions",
  "6. Open decisions", "7. Scope boundary", "8. Out of scope", "9. Tasks", "10. Agent handoff",
] as const;
const acceptanceHeaders = "ID | Original requirement | Task | Check | Result | Evidence";
const shortenedTrialRecapPhrases = [
  "Include every required Phase 2 section in order",
  "Use Context7 for third-party libraries",
  "Write the PR summary to docs/pr/",
  "Save the plan to docs/plans/",
] as const;

const local = await captureWorkflows(entry);

function fixtureRoot(record: WorkflowRecord) {
  return path.resolve(fixtures, record.input.fixture);
}

function ordinaryEnhanced() {
  return local.records.filter(record => record.profile === "enhanced");
}

function instructionText(text: string) {
  const boundary = text.indexOf(frame);
  assert.ok(boundary >= 0, "missing prompt frame");
  return text.slice(0, boundary);
}

function missingSafeguards(text: string) {
  const instructions = instructionText(text.replaceAll("\r\n", "\n"));
  const missing: string[] = [];
  if (!instructions.includes("Gate 0: Reply yes or go to begin read-only research")) missing.push("gate0");
  if (!instructions.includes("Gate 1:") || !instructions.includes("yes or go before Phase 2")) missing.push("gate1");
  if (!instructions.includes("Gate 2:") || !instructions.includes("yes or go before Phase 3")) missing.push("gate2");

  let cursor = 0;
  for (const section of planSections) {
    const index = instructions.indexOf(section, cursor);
    if (index < 0) missing.push("plan." + section);
    else cursor = index + section.length;
  }

  if (!instructions.includes(acceptanceHeaders)) missing.push("acceptance.headers");
  const spec = instructions.indexOf("spec-compliance review");
  const quality = instructions.indexOf("code-quality review");
  if (spec < 0 || quality < 0 || quality < spec) missing.push("reviews.order");
  if (!instructions.includes("independent reviewer")) missing.push("independent.reviewer");
  if (!instructions.includes("After two unsuccessful attempts")) missing.push("retry.limit");
  return missing;
}

function textOutsideEchoedPrompt(text: string, prompt: string) {
  const normalized = text.replaceAll("\r\n", "\n");
  const boundary = normalized.indexOf(frame);
  assert.ok(boundary >= 0, "missing prompt frame");
  const promptStart = boundary + frame.length;
  assert.equal(normalized.slice(promptStart, promptStart + prompt.length), prompt);
  return normalized.slice(0, promptStart) + normalized.slice(promptStart + prompt.length);
}

function trialUserRecap(text: string) {
  const normalized = text.replaceAll("\r\n", "\n");
  const start = normalized.indexOf("The rewritten prompt must:");
  assert.ok(start >= 0, "missing rewritten-prompt recap");
  const rest = normalized.slice(start);
  const rules = rest.indexOf("\n\n## Project rules");
  const payload = rest.indexOf("\nBEGIN_PAYLOAD_JSON");
  const end = rules >= 0 ? rules : payload;
  assert.ok(end >= 0, "missing recap end");
  return rest.slice(0, end);
}

function missingTrialRules(text: string, prompt: string) {
  const outside = textOutsideEchoedPrompt(text, prompt);
  const instructions = instructionText(outside);
  const [beforeExecution, execution = ""] = instructions.split("## Phase 3 — Execute");
  const plan = beforeExecution.split("## Phase 2 — Plan")[1] ?? "";
  const missing: string[] = [];
  if (!/Save .*above Goal in the dated plan.*verify both before Gate 2\.\nProfile: enhanced\nEnhanced contract trial\n/.test(plan)) {
    missing.push("plan.trial-markers");
  }
  if (!plan.includes("exactly one owner")) missing.push("plan.owner");
  if (!/Before each edit.*sole writer/.test(execution)) missing.push("execution.sole-writer");
  if (!/ownership is missing or ambiguous or a second writer is active, stop before editing and escalate/.test(execution)) {
    missing.push("execution.ownership-stop");
  }
  if (!outside.includes("## Context7") && !outside.includes("resolve-library-id")) missing.push("context7");
  if (!outside.includes("docs/plans/YYYY-MM-DD-<feature-slug>.md")) missing.push("plan.path");
  if (!outside.includes("docs/pr/YYYY-MM-DD-<feature-slug>.md")) missing.push("pr.path");
  if (!outside.includes("Never weaken tests")) missing.push("never.weaken.tests");
  return missing;
}

function restoredTrialRecapPhrases(text: string) {
  const recap = trialUserRecap(text);
  return shortenedTrialRecapPhrases.filter(phrase => recap.includes(phrase));
}

function measuredLength(record: WorkflowRecord) {
  return normalizeWorkflowText(record.text, fixtureRoot(record)).length;
}

test("ordinary Enhanced lengths match the baseline for both aliases", () => {
  const records = ordinaryEnhanced();
  assert.equal(records.length, cases.length * aliases.length);
  const lengths = cases.map(scenario => {
    const byAlias = aliases.map(tool => {
      const record = records.find(item => item.case === scenario.id && item.tool === tool);
      assert.ok(record, scenario.id + "/" + tool);
      const length = measuredLength(record);
      assert.equal(length, baselineLengths[scenario.id], scenario.id + "/" + tool);
      return length;
    });
    assert.equal(byAlias[0], byAlias[1], scenario.id);
    return byAlias[0];
  });
  const ordered = [...lengths].sort((a, b) => a - b);
  assert.equal((ordered[2] + ordered[3]) / 2, 11700.5);
});

test("ordinary Enhanced instructions retain required safeguards outside the echoed prompt", () => {
  for (const record of ordinaryEnhanced()) {
    const text = normalizeWorkflowText(record.text, fixtureRoot(record));
    assert.deepEqual(missingSafeguards(text), [], record.case + "/" + record.tool);
    const echoed = text.slice(text.indexOf(frame) + frame.length);
    if (record.case === "stale-handoff") {
      assert.ok(echoed.includes("Gate 1 approved"));
      assert.equal(instructionText(text).includes("Gate 1 approved"), false);
    }
  }
});

test("checker detects in-memory safeguard mutations", () => {
  const source = ordinaryEnhanced().find(record => record.case === "small-edit" && record.tool === "rpbw")!;
  const original = normalizeWorkflowText(source.text, fixtureRoot(source));
  assert.deepEqual(missingSafeguards(original), []);

  function detects(mutate: (text: string) => string, signal: string) {
    const changed = mutate(original);
    assert.notEqual(changed, original, signal);
    const missing = missingSafeguards(changed);
    assert.ok(missing.includes(signal), signal + " -> " + missing.join(","));
  }

  detects(
    text => text.replace('Gate 0: Reply yes or go to begin read-only research.', ""),
    "gate0",
  );
  detects(
    text => text.replace("1. Goal", ""),
    "plan.1. Goal",
  );
  detects(
    text => text.replace(acceptanceHeaders, "ID | Requirement | Task | Check | Result | Evidence"),
    "acceptance.headers",
  );
  detects(
    text => text.replaceAll("independent reviewer", "reviewer"),
    "independent.reviewer",
  );
});

type TrialRecord = {
  case: (typeof cases)[number]["id"];
  tool: (typeof aliases)[number];
  text: string;
  payload: unknown;
};

async function captureContractTrials() {
  const client = new Client({ name: "contract-trial", version: "1.0.0" });
  const records: TrialRecord[] = [];
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], cwd: fixtures }));
    for (const scenario of cases) {
      for (const tool of aliases) {
        const result = await client.callTool({
          name: tool,
          arguments: {
            prompt: scenario.prompt,
            language: "TypeScript",
            project_root: path.resolve(fixtures, scenario.fixture),
            profile: "enhanced",
            contract_mode: true,
            ...(scenario.targets && { target_paths: scenario.targets }),
          },
        });
        assert.equal(result.isError, false, JSON.stringify(result.content));
        assert.ok(Array.isArray(result.content) && result.content.length === 1);
        const [block] = result.content;
        assert.ok(block.type === "text" && typeof block.text === "string");
        records.push({
          case: scenario.id,
          tool,
          text: block.text,
          payload: result.structuredContent,
        });
      }
    }
    return records;
  } finally {
    await client.close();
  }
}

const trials = await captureContractTrials();

test("a pack marker alone cannot replace plan markers or ownership safeguards", () => {
  const scenario = cases[0];
  const record = trials.find(item => item.case === scenario.id && item.tool === "rpbw")!;
  const text = normalizeWorkflowText(record.text, path.resolve(fixtures, scenario.fixture));
  for (const [phrase, expected] of [
    ["\nProfile: enhanced\n", "plan.trial-markers"],
    ["\nEnhanced contract trial\n", "plan.trial-markers"],
    ["exactly one owner", "plan.owner"],
    ["sole writer", "execution.sole-writer"],
    ["ownership is missing or ambiguous", "execution.ownership-stop"],
    ["a second writer is active", "execution.ownership-stop"],
  ]) {
    const changed = text.replace(phrase, "");
    assert.match(changed, /This pack is the Enhanced contract trial/);
    assert.deepEqual(missingTrialRules(changed, scenario.prompt), [expected], phrase);
  }
});

test("opt-in contract trials preserve obligations and safeguards on both aliases", () => {
  assert.equal(trials.length, cases.length * aliases.length);
  for (const scenario of cases) {
    const byAlias = aliases.map(tool => {
      const record = trials.find(item => item.case === scenario.id && item.tool === tool);
      assert.ok(record, scenario.id + "/" + tool);
      const text = normalizeWorkflowText(record.text, path.resolve(fixtures, scenario.fixture));
      const instructions = instructionText(text);
      assert.match(instructions, /Profile: enhanced/);
      assert.match(instructions, /Enhanced contract trial/);
      assert.match(instructions, /Owner: current builder/);
      assert.match(instructions, /Writable paths:/);
      assert.match(instructions, /Protected assertions:/);
      assert.match(instructions, /Stop if the query interface needs to change/);
      assert.deepEqual(missingSafeguards(text), [], scenario.id + "/" + tool);
      assert.deepEqual(missingTrialRules(text, scenario.prompt), [], scenario.id + "/" + tool);
      assert.deepEqual(restoredTrialRecapPhrases(text), [], scenario.id + "/" + tool);
      assert.match(instructions, /clarification reply[^\n]*never approves a gate/i);
      const echoed = text.slice(text.indexOf(frame) + frame.length, text.indexOf(frame) + frame.length + scenario.prompt.length);
      assert.equal(echoed, scenario.prompt);
      for (const [id, phrase] of Object.entries(scenario.obligations)) {
        assert.equal(echoed.includes(phrase), true, scenario.id + "/" + tool + "/" + id);
      }
      const ordinary = ordinaryEnhanced().find(item => item.case === scenario.id && item.tool === tool);
      assert.ok(ordinary, scenario.id + "/" + tool);
      assert.deepEqual(record.payload, ordinary.structuredContent);
      assert.deepEqual(record.payload, {
        version: 3,
        workflow: "sub_agent_three_phase",
        language: "TypeScript",
        hasProjectRules: (ordinary.structuredContent as { hasProjectRules: boolean }).hasProjectRules,
      });
      const ordinaryText = normalizeWorkflowText(ordinary.text, path.resolve(fixtures, scenario.fixture));
      assert.doesNotMatch(ordinaryText, /Enhanced contract trial/);
      assert.doesNotMatch(instructionText(ordinaryText), /Owner: current builder/);
      assert.doesNotMatch(instructionText(ordinaryText), /Writable paths:/);
      assert.doesNotMatch(instructionText(ordinaryText), /Protected assertions:/);
      return text;
    });
    assert.equal(byAlias[0], byAlias[1], scenario.id);
  }
});

test("opt-in contract trials report six case sizes and a smaller median", () => {
  const orderedBaseline = Object.values(baselineLengths).sort((a, b) => a - b);
  const baselineMedian = (orderedBaseline[2] + orderedBaseline[3]) / 2;
  const rows = cases.map(scenario => {
    const ordinary = ordinaryEnhanced().find(item => item.case === scenario.id && item.tool === "rpbw");
    assert.ok(ordinary, scenario.id + "/ordinary");
    const ordinaryLength = measuredLength(ordinary);
    assert.equal(ordinaryLength, baselineLengths[scenario.id], scenario.id + "/ordinary");
    const byAlias = aliases.map(tool => {
      const record = trials.find(item => item.case === scenario.id && item.tool === tool);
      assert.ok(record, scenario.id + "/" + tool);
      const text = normalizeWorkflowText(record.text, path.resolve(fixtures, scenario.fixture));
      assert.deepEqual(missingSafeguards(text), [], scenario.id + "/" + tool);
      assert.deepEqual(missingTrialRules(text, scenario.prompt), [], scenario.id + "/" + tool);
      assert.deepEqual(restoredTrialRecapPhrases(text), [], scenario.id + "/" + tool);
      return text.length;
    });
    assert.equal(byAlias[0], byAlias[1], scenario.id);
    return {
      case: scenario.id,
      ordinary: ordinaryLength,
      trial: byAlias[0],
    };
  });

  for (const row of rows) {
    console.log(row.case + " ordinary=" + row.ordinary + " trial=" + row.trial);
  }

  const regressions = rows.filter(row => row.trial > row.ordinary);
  assert.deepEqual(
    regressions,
    [],
    "trial cases longer than ordinary baseline: " + regressions.map(row =>
      row.case + " ordinary=" + row.ordinary + " trial=" + row.trial,
    ).join("; "),
  );

  const ordered = rows.map(row => row.trial).sort((a, b) => a - b);
  const trialMedian = (ordered[2] + ordered[3]) / 2;
  const reduction = 100 * (1 - trialMedian / baselineMedian);
  console.log("trial median=" + trialMedian + " baseline median=" + baselineMedian + " reduction=" + reduction);
  assert.ok(trialMedian < baselineMedian, "trial median " + trialMedian + " is not smaller than " + baselineMedian);
});

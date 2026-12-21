import assert from "node:assert/strict";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const project_root = path.resolve(import.meta.dirname, "fixtures/invoice-project");
const language = "TypeScript";
export const invoice = "Add CSV export to our TypeScript invoice list. Export all filtered rows across pages, in the current sort order. Exclude internal notes. Handle commas, quotes and line breaks. Show a useful message if there are no matches. Add tests.";
export const control = "Change the existing invoice list's empty-state heading from ‘No invoices’ to ‘No matching invoices’. Keep the body and actions unchanged. Update its existing text assertion and run npm test.";
const rule = "Use the existing invoice query. No new dependencies. Run npm test and npm run build.";
export const failedCheck = "npm test passed at baseline. After an approved change, the quoted-field CSV test fails because a quote was not doubled.";

export const obligations = {
  filteredPages: "all filtered rows across pages",
  sort: "current sort order",
  privacy: "Exclude internal notes",
  commas: "commas",
  quotes: "quotes",
  lineBreaks: "line breaks",
  emptyResults: "Show a useful message if there are no matches",
  tests: "Add tests",
};

function inspectWorkflow(text: string, prompt: string) {
  // Check echoed obligations separately. Only the instructions can count as guidance.
  const [instructions, user] = text.split("\n## User\n");
  const [steps, system] = instructions.split("\n## System\n");
  const echo = user.split("\n\n")[1];
  assert.equal(echo, prompt);
  const requirements: Record<string, string> = prompt === invoice ? obligations : {};
  for (const [name, phrase] of Object.entries(requirements)) {
    assert.ok(echo.includes(phrase), name);
  }
  const rules = user.split(/\n## Project (?:Cursor )?rules\n/)[1].split("\nBEGIN_PAYLOAD_JSON")[0].trim();
  assert.ok(rules.endsWith("### AGENTS.md\n\n" + rule));
  assert.match(steps, /Gate 0: Reply yes or go to begin read-only research/);
  assert.match(steps, /new user message containing only yes or go.*current gate only/);
  assert.match(system, /Gate 1:.*yes or go before Phase 2/);
  assert.match(system, /Gate 2:.*Open Decisions.*yes or go before Phase 3/);
  const approvals = instructions.split("\n").filter(line => line.includes("yes or go"));
  const guidance = {
    askUserOnlyForMaterialChoice: /focused question.*only if.*material product choice.*only the user/i.test(steps),
    researchRepositoryFactsAfterApproval: /repository facts.*read-only research after Gate 0 approval/i.test(steps),
    clarificationIsNotApproval: /clarification reply.*never approves a gate/i.test(steps),
    directRewriteWhenSpecified: /sufficiently specified.*directly to the rewrite/i.test(steps),
    splitObligations: /one row per independently verifiable obligation/.test(system),
    traceToEvidence: system.includes("ID | Original requirement | Task | Check | Result | Evidence")
      && /after each check.*update.*result and evidence/i.test(system),
    reviewAgainstOriginal: /independent reviewer.*original request.*every Acceptance criteria row/.test(system),
  };
  const recovery = {
    report: /report .*failure.*immediately/i.test(system),
    pause: /pause dependent work/.test(system),
    classify: /previously passed.*new regression/.test(system),
    fixInScope: /repair only within approved scope/i.test(system),
    repeatChecksAndReviews: /rerun affected checks and reviews.*fresh passing evidence/i.test(system),
    escalateTradeoffs: /escalate .*tradeoffs/i.test(system),
    escalateScopeImmediately: /escalate scope changes.*immediately/i.test(system),
    escalateRepeatedFailure: /two unsuccessful attempts.*same failure.*stop and escalate/i.test(system),
  };
  return { requirements, rules, approvals, guidance, recovery };
}

export async function captureInvoice(entry: string, version: "v1.1" | "candidate") {
  assert.ok(path.isAbsolute(entry), "Provide an absolute path to dist/index.js");
  const client = new Client({ name: "invoice-test", version: "1.0.0" });

  async function call(name: string, args: Record<string, unknown>, workflow: string) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, false, JSON.stringify(result.content));
    assert.ok(Array.isArray(result.content));
    assert.equal(result.content.length, 1);
    const [block] = result.content;
    assert.equal(block.type, "text");
    const text: string = block.text;
    assert.ok(text.includes(`Here is my raw prompt:\n\n${args.prompt}\n\n`));
    assert.doesNotMatch(text, /\bExcel\b/i);
    const [begin, json, end] = text.split("\n").slice(-3);
    assert.equal(begin, "BEGIN_PAYLOAD_JSON");
    assert.equal(end, "END_PAYLOAD_JSON");
    const payload = JSON.parse(json);
    assert.deepEqual(payload, {
      version: 3, workflow, language, ...("project_root" in args && { hasProjectRules: true }),
    });
    assert.deepEqual(result.structuredContent, version === "candidate" ? payload : undefined, name);
    return { result, text, payload };
  }

  async function run(prompt: string) {
    const task = { prompt, language };
    const plan = { ...task, project_root, ...(version === "candidate" && { profile: "enhanced" }) };
    const workflow = await call("rpbw", plan, "sub_agent_three_phase");
    const alias = await call("rewrite_plan_build_workflow", plan, "sub_agent_three_phase");
    assert.deepEqual(alias.result, workflow.result);
    const plain = await call("rewrite_coding_prompt", task, "prompt_rewrite_only");
    const off = await call("rewrite_coding_prompt", { ...task, confirm_before_run: false }, "prompt_rewrite_only");
    const on = await call("rewrite_coding_prompt", { ...task, confirm_before_run: true }, "prompt_rewrite_run_gate");
    assert.deepEqual(plain.result, off.result);
    for (const { text } of [off, on]) {
      assert.doesNotMatch(text, /Gate [012]|Phase [123]|Project (?:Cursor )?rules|AGENTS\.md/i);
    }
    assert.doesNotMatch(off.text, /yes or go/i);
    assert.match(on.text, /Reply yes or go to implement this prompt/);
    return {
      ...inspectWorkflow(workflow.text, prompt),
      text: workflow.text, aliasText: alias.text,
      payload: workflow.payload, structuredContent: workflow.result.structuredContent,
      rewrites: { default: plain.text, off: off.text, on: on.text },
    };
  }

  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], cwd: project_root }));
    const { tools } = await client.listTools();
    const names = tools.map(tool => tool.name).sort();
    assert.deepEqual(names, [
      ...(version === "candidate" ? ["debug_workflow", "review_implementation", "review_plan"] : []),
      "rewrite_coding_prompt", "rewrite_plan_build_workflow", "rpbw",
      ...(version === "candidate" ? ["rpbw_resume"] : []),
      "story_scope_review",
    ]);
    return {
      entry, server: client.getServerVersion(), project_root, tools: names,
      invoice: await run(invoice), control: await run(control),
    };
  } finally {
    await client.close();
  }
}

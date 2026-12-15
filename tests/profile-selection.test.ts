import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildPlanBuildPack } from "../index.ts";
import { selectProfile } from "../workflows/profile-selection.ts";
import { control, invoice } from "./invoice-cases.ts";
import { cases } from "./workflow-cases.ts";

const fixture = path.resolve(import.meta.dirname, "fixtures/comparison-project");
const args = { projectRoot: fixture, language: " TypeScript ", profile: "auto" } as const;
const migration = cases.find(item => item.id === "multi-system")!.prompt;

test("only a bounded text edit selects Standard, even with assertion maintenance", () => {
  for (const prompt of [
    control, cases.find(item => item.id === "fully-specified")!.prompt,
    "Change only the label from “Migration” to “Rollback”.",
    "Change only the empty-state heading. Keep the body and actions unchanged. Update its assertion.",
    "Change only the heading from Help to Support.",
    "  RENAME the label from 'Hello' to 'Bienvenue'.\nRun npm test. ",
    "Update the page title. Preserve the body.",
    "Change only the button label to Continue.",
    "Edit only the button label from “Migrate the API and worker together.” to “Go”.",
  ]) {
    assert.deepEqual(selectProfile(prompt), {
      kind: "selected", profile: "standard", reason: "The request limits the change to a specific text edit.",
    }, prompt);
  }
});

test("coordination or explicit multi-system scope accompanies a migration", () => {
  for (const prompt of [
    migration, "Migrate the API and the worker together.",
    "Migrate an API and worker together with rollback tests.", "Migrate the API and worker.",
    "Migrate authentication across several services and databases",
    "Migrate data across multiple systems. Run npm test.", "Migrate two services.",
  ]) {
    assert.deepEqual(selectProfile(prompt), {
      kind: "selected", profile: "enhanced", reason: "The migration requires coordination across components or systems.",
    }, prompt);
  }
});

test("incomplete, mixed, uncertain, quoted, negated and unsupported instructions ask", () => {
  for (const prompt of [
    invoice, "Improve invoice export.", "Rename a heading and migrate two services.",
    "Rename the heading.", "Change the button label to Continue.", "Change only this.", "Heading from Help to Support.",
    "Migration rollback API worker", "Migrate authentication.", "Coordinate the API and worker.",
    "Migrate the API and API together.", "Maybe migrate the API and worker together.",
    "Do not migrate the API and worker together.", "Don't change only the heading.",
    "Change only the heading and also remove authentication.", "Change only the label. Add a queue.",
    "Change only the label from “Migration to Rollback.", "Change only the heading if possible.",
    "Change only the heading. " + migration, migration + " Change only the heading.",
    migration + " Maybe add an export too.", '"Migrate the API and worker together."',
    "Example: Change only the label.", "```\nChange only the label.\n```", "`" + migration + "`",
    "请仅更改标题", "yes", "go", "Migrate ".repeat(5000),
  ]) {
    assert.equal(selectProfile(prompt).kind, "ask", prompt);
  }
});

test("the direct builder validates Auto before clarification and never discovers rules for it", t => {
  const prompt = "Improve invoice export.";
  for (const override of [
    { projectRoot: "." }, { projectRoot: path.join(fixture, "missing") },
    { projectRoot: path.join(fixture, "AGENTS.md") },
    { targetPaths: ["../file"] }, { targetPaths: [] }, { language: "\t" }, { prompt: " " },
  ]) {
    assert.throws(() => buildPlanBuildPack({ ...args, prompt, ...override }));
  }
  const exists = t.mock.method(fs, "existsSync");
  const read = t.mock.method(fs, "openSync");
  const pack = buildPlanBuildPack({ ...args, prompt });
  assert.deepEqual(exists.mock.calls.map(call => call.arguments[0]), [fixture]);
  assert.equal(read.mock.callCount(), 0);
  assert.match(pack, /Standard for bounded edits or Enhanced for extra verification/);
  assert.doesNotMatch(pack, /Project Cursor rules|Rules loader notes|Reply yes or go|## Phase/);
});

test("Auto changes only profile guidance in a resolved pack", () => {
  for (const [prompt, profile] of [[control, "standard"], [migration, "enhanced"]] as const) {
    const task = { ...args, prompt, targetPaths: ["docs/help.md"] };
    const actual = buildPlanBuildPack(task);
    const explicit = buildPlanBuildPack({ ...task, profile });
    assert.equal(actual.slice(actual.indexOf("For Part A,")), explicit.slice(explicit.indexOf("For Part A,")));
    assert.equal(actual.slice(0, actual.indexOf("Inside Part A")), explicit.slice(0, explicit.indexOf("Part B:")));
    assert.equal(buildPlanBuildPack(task), actual);
  }
});

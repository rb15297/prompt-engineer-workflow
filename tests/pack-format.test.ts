import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDelegationPack,
  buildPlanBuildPack,
  buildRewriteCodingPromptPack,
  buildStoryScopeReviewPack,
} from "../index.ts";

const fixture = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/rules-project",
);

test("buildDelegationPack includes markers and sections", () => {
  const text = buildDelegationPack({
    nextSteps: "Do the thing",
    system: "SYSTEM",
    user: "USER",
    payload: { version: 3, workflow: "prompt_rewrite_only" },
  });
  assert.match(text, /Local Prompt Engineer/i);
  assert.match(text, /no external API/i);
  assert.match(text, /Do the thing/);
  assert.match(text, /SYSTEM/);
  assert.match(text, /USER/);
  assert.match(text, /BEGIN_PAYLOAD_JSON/);
  assert.match(text, /END_PAYLOAD_JSON/);
  const json = text.split("\n").at(-2)!;
  assert.deepEqual(JSON.parse(json), {
    version: 3,
    workflow: "prompt_rewrite_only",
  });
});

test("rewrite pack without confirm uses prompt_rewrite_only", () => {
  const text = buildRewriteCodingPromptPack({
    prompt: "add logging",
    language: "TypeScript",
    confirmBeforeRun: false,
  });
  assert.match(text, /prompt_rewrite_only/);
  assert.match(text, /TypeScript/);
  assert.match(text, /add logging/);
  assert.doesNotMatch(text, /prompt_rewrite_run_gate/);
});

test("rewrite pack with confirm uses prompt_rewrite_run_gate", () => {
  const text = buildRewriteCodingPromptPack({
    prompt: "add logging",
    language: "TypeScript",
    confirmBeforeRun: true,
  });
  assert.match(text, /prompt_rewrite_run_gate/);
  assert.match(text, /yes or go/i);
});

test("plan build pack embeds three-phase workflow and gate 0", () => {
  const text = buildPlanBuildPack({
    prompt: "Add dark mode toggle",
    language: "TypeScript",
    projectRoot: fixture,
  });
  assert.match(text, /sub_agent_three_phase/);
  assert.match(text, /Phase 1/i);
  assert.match(text, /Phase 2/i);
  assert.match(text, /Phase 3/i);
  assert.match(text, /Gate 0/i);
  assert.match(text, /docs\/plans\//);
  assert.match(text, /docs\/pr\//);
  assert.match(text, /Add dark mode toggle/);
  assert.match(text, /\.cursorrules|Project Cursor rules/i);
});

test("story scope pack uses version 1 workflow and skill name", () => {
  const text = buildStoryScopeReviewPack({
    story: "As a user I want billing export and SSO",
    language: "TypeScript",
    projectRoot: fixture,
  });
  assert.match(text, /story_scope_review/);
  assert.match(text, /story-scope-review/);
  assert.match(text, /docs\/stories\//);
  assert.match(text, /read-only|read only/i);
});

test("only the confirmed rewrite requests approval outside the rewritten prompt", () => {
  const prompt = "  Preserve indentation:\n    print('✓')\n";
  const args = { prompt, language: "Python" };
  const plain = buildRewriteCodingPromptPack({ ...args, confirmBeforeRun: false });
  const gated = buildRewriteCodingPromptPack({ ...args, confirmBeforeRun: true });
  assert.ok(plain.includes(prompt) && gated.includes(prompt));
  assert.match(plain, /Do not implement/);
  assert.doesNotMatch(plain, /Part B|reply yes or go/i);
  assert.match(gated, /Part A[\s\S]*Part B[\s\S]*reply yes or go to implement/i);
  assert.match(gated, /stop and wait/i);
  assert.doesNotMatch(gated, /Output only the edited prompt|prompt-rewrite-run-confirm/i);
});

test("plan-build gates are explicit, ordered and independent of personal skills", () => {
  const pack = buildPlanBuildPack({ prompt: "Add alerts", language: "Go", projectRoot: fixture });
  assert.match(pack, /Part A[\s\S]*Part B[\s\S]*Gate 0: Reply yes or go to begin read-only research/i);
  assert.match(pack, /current gate only/i);
  assert.match(pack, /Gate 1:[^\n]*yes or go[^\n]*Phase 2/i);
  assert.match(pack, /Gate 2:[^\n]*Open Decisions[^\n]*yes or go[^\n]*Phase 3/i);
  assert.doesNotMatch(pack, /Output only the edited prompt|prompt-rewrite-run-confirm/i);
});

test("story review permits just the assessment and stops for scope selection", () => {
  const pack = buildStoryScopeReviewPack({ story: "Add alerts", language: "Go", projectRoot: fixture });
  assert.match(pack, /only file[^\n]*docs\/stories\//i);
  assert.match(pack, /stop and ask the user to pick a slice/i);
  assert.doesNotMatch(pack, /prompt-rewrite-run-confirm/);
});

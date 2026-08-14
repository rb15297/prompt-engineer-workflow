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
  const json = text
    .split("BEGIN_PAYLOAD_JSON")[1]
    .split("END_PAYLOAD_JSON")[0]
    .trim();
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
  assert.match(text, /prompt-rewrite-run-confirm|yes or go/i);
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

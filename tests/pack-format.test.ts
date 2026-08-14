import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDelegationPack,
  buildRewriteCodingPromptPack,
} from "../index.ts";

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

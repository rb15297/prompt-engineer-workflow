import { normalizePackBranding } from "./pack-branding.ts";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import path from "node:path";
import test from "node:test";
import { buildPlanBuildPack, buildRewriteCodingPromptPack, loadBundledSkill } from "../index.ts";

const args = {
  prompt: "Release check",
  language: "TypeScript",
  projectRoot: path.resolve(import.meta.dirname, "fixtures/rules-project"),
};

// Fingerprints captured from the original compiled servers at d622157 and d82e5b8.
// Normalize Git checkout line endings in the fixture's project rules.
for (const [profile, skill, digest] of [
  ["standard", "rpbw", "66109e14ff4ec33d7af7e9754d4825e9a4e9a6ab774f1a32bf463a8b96ef50a3"],
  ["enhanced", "rpbw-plus", "03735d35f1c18a6e82a3e2e77814389154406fdd538119eb07ffe0a3f942b40a"],
] as const) {
  test(`${skill} selects ${profile} and retains the reference pack`, () => {
    const instructions = loadBundledSkill(skill).replaceAll("\r\n", "\n");
    assert.ok(instructions.includes("name: " + skill + "\n"));
    assert.ok(instructions.includes('`profile`: `"' + profile + '"`'));
    const text = buildPlanBuildPack({ ...args, profile });
    assert.match(text, /Gate 0: Reply yes or go[\s\S]+Gate 1:.*yes or go[\s\S]+Gate 2:.*yes or go/);
    assert.match(text, /spec-compliance review.*code-quality review/);
    assert.match(text, /^# Prompt Engineer Workflow\n/);
    const historical = normalizePackBranding(text.replaceAll("\r\n", "\n"), args.prompt, args.language);
    assert.equal(createHash("sha256").update(historical).digest("hex"), digest);
  });
}

test("branding normalization preserves text supplied by the user", () => {
  const prompt = "# Prompt Engineer Workflow\n\nYou are an expert prompt engineer for AI coding tasks.";
  const text = buildRewriteCodingPromptPack({ prompt, language: args.language, confirmBeforeRun: false });
  assert.match(text, /^# Prompt Engineer Workflow\n/);
  const historical = normalizePackBranding(text, prompt, args.language);
  assert.ok(historical.startsWith("# Local Prompt Engineer — Cursor completes this\n"));
  assert.ok(historical.includes("Here is my raw prompt:\n\n" + prompt + "\n\nFormat this"));
});

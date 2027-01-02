import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { z } from "zod";
import { enhancedContract } from "../workflows/enhanced-contract.ts";
import {
  buildReviewPlanSections,
  createReviewPlanInputSchema,
  inspectPlanStructure,
  MAX_REVIEW_CLARIFICATIONS_CHARS,
  MAX_REVIEW_LANGUAGE_CHARS,
  MAX_REVIEW_PLAN_CHARS,
  MAX_REVIEW_REQUEST_CHARS,
  MAX_REVIEW_TOTAL_INLINE_CHARS,
  PLAN_FORMATS,
  REVIEW_FINDING_SEVERITIES,
  REVIEW_RECOMMENDATIONS,
  reviewFindingSchema,
  reviewPlanOutputSchema,
  reviewPlanOutputShape,
  STRUCTURAL_CHECK_CODES,
  structuralCheckSchema,
} from "../workflows/review-plan.ts";

const projectRootSchema = z
  .string()
  .refine(path.isAbsolute, "project_root must be an absolute path");
const targetPathsSchema = z
  .array(z.string().regex(/\S/))
  .nonempty()
  .optional();

const reviewPlanInputSchema = createReviewPlanInputSchema(
  projectRootSchema,
  targetPathsSchema,
);

const CLEAN_ENHANCED_PLAN = `# Plan: Export All Filtered Orders

**Profile:** \`enhanced\`

## Goal

Allow operators to export all filtered orders across every page as CSV.

## Acceptance criteria

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R1 | Export all orders matching the active filter across all pages | T1 | \`npm test -- export\` | not run | — |
| R2 | Preserve column order and UTF-8 BOM for Excel | T2 | \`npm test -- csv-format\` | not run | - |

## Research context

### Reference implementations

| Layer | Path | Pattern |
| --- | --- | --- |
| Service | \`src/orders/query.ts\` | Cursor-based pagination iterator |

### Baseline

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| abc1234 | \`npm test\` | passed | none |

## Architecture

\`\`\`mermaid
flowchart LR
  UI --> ExportService --> OrderQuery
\`\`\`

## Decisions table

| ID | Decision | Rationale |
| --- | --- | --- |
| D1 | Stream cursor pages server-side | Avoids loading full result set into UI memory |

## Open decisions table

| ID | Decision | Status |
| --- | --- | --- |
| OD-1 | CSV delimiter | Resolved: comma |
| None | — | N/A |

## Scope boundary

Only CSV export for filtered orders.

## Out of scope

Scheduled email exports.

## Tasks

- [ ] T1: Implement paginated order export endpoint in \`src/orders/export.ts\`.
- [ ] T2: Format CSV rows with UTF-8 BOM and run all acceptance commands.

## Agent handoff

Passive sizing only; pause after T1 if context grows large.
`;

const CLEAN_STANDARD_PLAN = `# Plan: Add Health Endpoint

## 1. Goal

Expose a lightweight \`/healthz\` endpoint returning HTTP 200.

## 2. Acceptance criteria

- \`GET /healthz\` returns \`200 OK\` with \`{"status":"ok"}\`.
- \`npm test\` passes with no regressions.

## 3. Research context

- Mirrors \`src/routes/version.ts\`.

## 4. Architecture

Single read-only Express route registered before auth middleware.

## 5. Decisions

- Return static JSON without querying the database.

## 6. Open decisions

None. All decisions are recorded in Decisions.

## 7. Scope boundary

Health check route and unit test only.

## 8. Out of scope

Deep dependency readiness probes.

## 9. Tasks

- [ ] Add \`src/routes/healthz.ts\` and mount it in \`src/app.ts\`.
- [ ] Add route unit test and run \`npm test\`.

## 10. Agent handoff

Single short session; no handoff file required.
`;

test("shared review constants and schemas enforce strict structure", () => {
  assert.deepEqual(REVIEW_FINDING_SEVERITIES, [
    "blocking",
    "major",
    "minor",
    "suggestion",
  ]);
  assert.deepEqual(REVIEW_RECOMMENDATIONS, [
    "ready",
    "needs_revision",
    "blocked",
  ]);
  assert.deepEqual(PLAN_FORMATS, ["enhanced", "standard", "unstructured"]);
  assert.deepEqual(STRUCTURAL_CHECK_CODES, [
    "missing_sections",
    "section_order",
    "unresolved_open_decisions",
    "duplicate_requirement_ids",
    "incomplete_acceptance_rows",
    "missing_task_checkboxes",
  ]);

  const validFinding = {
    severity: "blocking",
    requirement: "R1",
    planSection: "Scope boundary",
    evidence: "Plan exports only visible page instead of all filtered pages.",
    proposedCorrection: "Iterate through all filtered pages via cursor.",
  };
  assert.equal(reviewFindingSchema.safeParse(validFinding).success, true);
  assert.equal(
    reviewFindingSchema.safeParse({ ...validFinding, extra: "nope" }).success,
    false,
  );
  assert.equal(
    reviewFindingSchema.safeParse({ ...validFinding, evidence: "   " }).success,
    false,
  );

  const validCheck = {
    code: "unresolved_open_decisions",
    severity: "blocking",
    planSection: "Open decisions",
    evidence: "OD-1 remains open.",
    proposedCorrection: "Resolve OD-1 before Gate 2.",
  };
  assert.equal(structuralCheckSchema.safeParse(validCheck).success, true);
  assert.equal(
    structuralCheckSchema.safeParse({ ...validCheck, unknownKey: 1 }).success,
    false,
  );

  assert.equal(reviewPlanOutputShape.readOnly.safeParse(true).success, true);
  assert.equal(reviewPlanOutputShape.readOnly.safeParse(false).success, false);
  assert.equal(
    reviewPlanOutputShape.grantsGate2Approval.safeParse(false).success,
    true,
  );
  assert.equal(
    reviewPlanOutputShape.grantsGate2Approval.safeParse(true).success,
    false,
  );

  const validOutput = {
    version: 1,
    workflow: "review_plan",
    language: "TypeScript",
    skillName: "review-plan",
    hasProjectRules: false,
    hasClarifications: false,
    readOnly: true,
    grantsGate2Approval: false,
    planFormat: "enhanced",
    requirementIds: ["R01"],
    structuralChecks: [],
  };
  assert.equal(reviewPlanOutputSchema.safeParse(validOutput).success, true);
  assert.equal(
    reviewPlanOutputSchema.safeParse({ ...validOutput, extraOutputKey: true })
      .success,
    false,
  );
  const outputJsonSchema = z.toJSONSchema(reviewPlanOutputSchema) as Record<
    string,
    unknown
  >;
  assert.equal(outputJsonSchema.additionalProperties, false);
});

test("createReviewPlanInputSchema validates required fields, blanks, strict keys, and project_root coupling", () => {
  const base = {
    request: "Export all filtered orders to CSV",
    plan: CLEAN_ENHANCED_PLAN,
    language: "TypeScript",
  };

  assert.equal(reviewPlanInputSchema.safeParse(base).success, true);

  // Missing required fields
  assert.equal(
    reviewPlanInputSchema.safeParse({ plan: base.plan, language: base.language })
      .success,
    false,
  );
  assert.equal(
    reviewPlanInputSchema.safeParse({
      request: base.request,
      language: base.language,
    }).success,
    false,
  );
  assert.equal(
    reviewPlanInputSchema.safeParse({ request: base.request, plan: base.plan })
      .success,
    false,
  );

  // Blank / whitespace-only strings rejected
  for (const field of ["request", "plan", "language", "clarifications"] as const) {
    assert.equal(
      reviewPlanInputSchema.safeParse({ ...base, [field]: "   \n\t  " })
        .success,
      false,
      `${field} should reject whitespace-only text`,
    );
  }

  // Unknown keys rejected by z.strictObject and JSON Schema advertises additionalProperties: false
  assert.equal(
    reviewPlanInputSchema.safeParse({ ...base, extra_field: "unexpected" })
      .success,
    false,
  );
  const jsonSchema = z.toJSONSchema(reviewPlanInputSchema) as Record<
    string,
    unknown
  >;
  assert.equal(jsonSchema.additionalProperties, false);

  // target_paths without project_root rejected
  const missingRoot = reviewPlanInputSchema.safeParse({
    ...base,
    target_paths: ["src/orders/export.ts"],
  });
  assert.equal(missingRoot.success, false);
  if (!missingRoot.success) {
    assert.ok(
      missingRoot.error.issues.some(
        (issue) =>
          issue.path.join(".") === "target_paths" &&
          issue.message === "target_paths requires project_root",
      ),
    );
  }

  // target_paths with project_root accepted
  const withRoot = reviewPlanInputSchema.safeParse({
    ...base,
    project_root: path.resolve("."),
    target_paths: ["src/orders/export.ts"],
  });
  assert.equal(withRoot.success, true);
});

test("createReviewPlanInputSchema enforces exact size limits without silent truncation", () => {
  // request boundary
  assert.equal(
    reviewPlanInputSchema.safeParse({
      request: "r".repeat(MAX_REVIEW_REQUEST_CHARS),
      plan: "p",
      language: "TS",
    }).success,
    true,
  );
  const overRequest = reviewPlanInputSchema.safeParse({
    request: "r".repeat(MAX_REVIEW_REQUEST_CHARS + 1),
    plan: "p",
    language: "TS",
  });
  assert.equal(overRequest.success, false);
  if (!overRequest.success) {
    assert.match(overRequest.error.issues[0].message, /not silently truncated/i);
  }

  // plan boundary
  assert.equal(
    reviewPlanInputSchema.safeParse({
      request: "r",
      plan: "p".repeat(MAX_REVIEW_PLAN_CHARS),
      language: "TS",
    }).success,
    true,
  );
  const overPlan = reviewPlanInputSchema.safeParse({
    request: "r",
    plan: "p".repeat(MAX_REVIEW_PLAN_CHARS + 1),
    language: "TS",
  });
  assert.equal(overPlan.success, false);
  if (!overPlan.success) {
    assert.match(overPlan.error.issues[0].message, /not silently truncated/i);
  }

  // clarifications boundary
  assert.equal(
    reviewPlanInputSchema.safeParse({
      request: "r",
      plan: "p",
      clarifications: "c".repeat(MAX_REVIEW_CLARIFICATIONS_CHARS),
      language: "TS",
    }).success,
    true,
  );
  const overClarifications = reviewPlanInputSchema.safeParse({
    request: "r",
    plan: "p",
    clarifications: "c".repeat(MAX_REVIEW_CLARIFICATIONS_CHARS + 1),
    language: "TS",
  });
  assert.equal(overClarifications.success, false);
  if (!overClarifications.success) {
    assert.match(
      overClarifications.error.issues[0].message,
      /not silently truncated/i,
    );
  }

  // language boundary
  assert.equal(
    reviewPlanInputSchema.safeParse({
      request: "r",
      plan: "p",
      language: "L".repeat(MAX_REVIEW_LANGUAGE_CHARS),
    }).success,
    true,
  );
  const overLanguage = reviewPlanInputSchema.safeParse({
    request: "r",
    plan: "p",
    language: "L".repeat(MAX_REVIEW_LANGUAGE_CHARS + 1),
  });
  assert.equal(overLanguage.success, false);
  if (!overLanguage.success) {
    assert.match(overLanguage.error.issues[0].message, /not silently truncated/i);
  }

  // combined total inline limit boundary (exact at-limit passes, +1 fails on plan without truncation)
  const atCombinedLimit = {
    request: "r".repeat(MAX_REVIEW_REQUEST_CHARS),
    plan: "p".repeat(MAX_REVIEW_PLAN_CHARS),
    clarifications: "c".repeat(
      MAX_REVIEW_TOTAL_INLINE_CHARS -
        MAX_REVIEW_REQUEST_CHARS -
        MAX_REVIEW_PLAN_CHARS,
    ),
    language: "TypeScript",
  };
  const parsedAtLimit = reviewPlanInputSchema.safeParse(atCombinedLimit);
  assert.equal(parsedAtLimit.success, true);
  if (parsedAtLimit.success) {
    assert.equal(parsedAtLimit.data.request.length, MAX_REVIEW_REQUEST_CHARS);
    assert.equal(parsedAtLimit.data.plan.length, MAX_REVIEW_PLAN_CHARS);
    assert.equal(
      parsedAtLimit.data.clarifications?.length,
      MAX_REVIEW_TOTAL_INLINE_CHARS -
        MAX_REVIEW_REQUEST_CHARS -
        MAX_REVIEW_PLAN_CHARS,
    );
  }

  const overCombinedLimit = reviewPlanInputSchema.safeParse({
    ...atCombinedLimit,
    clarifications: atCombinedLimit.clarifications + "x",
  });
  assert.equal(overCombinedLimit.success, false);
  if (!overCombinedLimit.success) {
    assert.ok(
      overCombinedLimit.error.issues.some(
        (issue) =>
          issue.path.join(".") === "plan" &&
          issue.message.includes(String(MAX_REVIEW_TOTAL_INLINE_CHARS)) &&
          /not silently truncated/i.test(issue.message),
      ),
    );
  }
});

test("inspectPlanStructure returns zero structuralChecks on clean Enhanced and Standard plans", () => {
  const enhancedResult = inspectPlanStructure(CLEAN_ENHANCED_PLAN);
  assert.equal(enhancedResult.planFormat, "enhanced");
  assert.deepEqual(enhancedResult.requirementIds, ["R1", "R2"]);
  assert.deepEqual(enhancedResult.structuralChecks, []);

  // Also works with CRLF line endings
  const crlfResult = inspectPlanStructure(
    CLEAN_ENHANCED_PLAN.replaceAll("\n", "\r\n"),
  );
  assert.equal(crlfResult.planFormat, "enhanced");
  assert.deepEqual(crlfResult.requirementIds, ["R1", "R2"]);
  assert.deepEqual(crlfResult.structuralChecks, []);

  const standardResult = inspectPlanStructure(CLEAN_STANDARD_PLAN);
  assert.equal(standardResult.planFormat, "standard");
  assert.deepEqual(standardResult.requirementIds, []);
  assert.deepEqual(standardResult.structuralChecks, []);
});

test("inspectPlanStructure classifies unstructured plans without crashing or inventing defects", () => {
  const unstructured = `Quick notes for refactoring the parser:
1. Split tokenizer from evaluator.
2. Add unit tests for nested brackets.
3. Run npm test before merging.`;

  const result = inspectPlanStructure(unstructured);
  assert.equal(result.planFormat, "unstructured");
  assert.deepEqual(result.requirementIds, []);
  assert.equal(result.structuralChecks.length, 1);
  assert.equal(result.structuralChecks[0].code, "missing_sections");
  assert.equal(result.structuralChecks[0].severity, "minor");
});

test("inspectPlanStructure flags unresolved Open decisions as blocking first and ignores resolved/none rows", () => {
  const planWithOpenDecisions = CLEAN_ENHANCED_PLAN.replace(
    `| OD-1 | CSV delimiter | Resolved: comma |
| None | — | N/A |`,
    `| OD-1 | CSV delimiter | Resolved: comma |
| OD-2 | Retry policy | Closed |
| OD-3 | Encoding | Decided |
| OD-4 | Header case | Approved |
| OD-5 | Timezone | Done |
| None | — | N/A |
| (none) | - | — |
| OD-6 | Include soft-deleted rows? | Open |`,
  ).replace(
    `- [ ] T1: Implement paginated order export endpoint in \`src/orders/export.ts\`.
- [ ] T2: Format CSV rows with UTF-8 BOM and run all acceptance commands.`,
    `1. Implement paginated order export endpoint.
2. Format CSV rows.`,
  );

  const result = inspectPlanStructure(planWithOpenDecisions);
  assert.equal(result.structuralChecks.length, 2);
  // Impact order: blocking before major
  assert.equal(result.structuralChecks[0].code, "unresolved_open_decisions");
  assert.equal(result.structuralChecks[0].severity, "blocking");
  assert.equal(result.structuralChecks[0].planSection, "Open decisions");
  assert.match(result.structuralChecks[0].evidence, /OD-6/);
  assert.match(result.structuralChecks[0].evidence, /Include soft-deleted rows\?/);
  assert.doesNotMatch(result.structuralChecks[0].evidence, /OD-1|OD-2|OD-3|OD-4|OD-5/);
  assert.match(result.structuralChecks[0].proposedCorrection, /Gate 2/i);

  assert.equal(result.structuralChecks[1].code, "missing_task_checkboxes");
  assert.equal(result.structuralChecks[1].severity, "major");

  // Bullet list under Open decisions also works
  const planWithOpenBullets = CLEAN_STANDARD_PLAN.replace(
    "None. All decisions are recorded in Decisions.",
    `- None\n- (none)\n- [x] Resolved item\n- Should /healthz include git SHA?`,
  );
  const bulletResult = inspectPlanStructure(planWithOpenBullets);
  assert.equal(bulletResult.structuralChecks.length, 1);
  assert.equal(bulletResult.structuralChecks[0].code, "unresolved_open_decisions");
  assert.equal(bulletResult.structuralChecks[0].severity, "blocking");
  assert.match(
    bulletResult.structuralChecks[0].evidence,
    /Should \/healthz include git SHA\?/,
  );
});

test("inspectPlanStructure detects duplicate requirement IDs and incomplete Acceptance criteria rows", () => {
  const flawedEnhanced = CLEAN_ENHANCED_PLAN.replace(
    `| R1 | Export all orders matching the active filter across all pages | T1 | \`npm test -- export\` | not run | — |
| R2 | Preserve column order and UTF-8 BOM for Excel | T2 | \`npm test -- csv-format\` | not run | - |`,
    `| R1 | Export all orders across all pages | T1 | \`npm test -- export\` | not run | — |
| R1 | Duplicate requirement ID row | T2 | \`npm test -- dup\` | not run | - |
| R3 | Missing task and check row | TBD | — | not run | — |
| - | Missing ID row | T3 | \`npm test -- id\` | not run | — |`,
  );

  const result = inspectPlanStructure(flawedEnhanced);
  assert.equal(result.planFormat, "enhanced");
  // Deduplicated, preserving first-seen order
  assert.deepEqual(result.requirementIds, ["R1", "R3"]);

  const dupCheck = result.structuralChecks.find(
    (c) => c.code === "duplicate_requirement_ids",
  );
  assert.ok(dupCheck);
  assert.equal(dupCheck.severity, "major");
  assert.equal(dupCheck.planSection, "Acceptance criteria");
  assert.match(dupCheck.evidence, /\bR1\b/);

  const incompleteCheck = result.structuralChecks.find(
    (c) => c.code === "incomplete_acceptance_rows",
  );
  assert.ok(incompleteCheck);
  assert.equal(incompleteCheck.severity, "major");
  assert.equal(incompleteCheck.planSection, "Acceptance criteria");
  assert.match(incompleteCheck.evidence, /R3/);
  assert.match(incompleteCheck.evidence, /Task/);
  assert.match(incompleteCheck.evidence, /Check/);
  assert.match(incompleteCheck.evidence, /ID/);
});

test("profile and baseline each require an Enhanced table, while Standard prose and supplemental checks remain valid", () => {
  const supplemental = `| Check | Exact command | Expected outcome |
| --- | --- | --- |
| Smoke | npm test | Success |`;
  const standard = CLEAN_STANDARD_PLAN.replace("## 3. Research context", `${supplemental}\n\n## 3. Research context`);
  assert.deepEqual(inspectPlanStructure(standard), {
    planFormat: "standard",
    requirementIds: [],
    structuralChecks: [],
  });
  for (const plan of [
    `Profile: Enhanced\n${standard}`,
    standard.replace("## 3. Research context", `## 3. Research context

| Revision | Command | Outcome |
| --- | --- | --- |
| abc1234 | npm test | Passed |`),
  ]) {
    const result = inspectPlanStructure(plan);
    assert.equal(result.planFormat, "enhanced");
    assert.deepEqual(result.structuralChecks.map((c) => c.code), ["incomplete_acceptance_rows"]);
  }
  const enhanced = CLEAN_ENHANCED_PLAN.replace("## Research context", `${supplemental}\n\n## Research context`);
  assert.deepEqual(inspectPlanStructure(enhanced), inspectPlanStructure(CLEAN_ENHANCED_PLAN));
});

test("conflicting Status and State values take precedence over a narrative Resolution", () => {
  const result = inspectPlanStructure(CLEAN_STANDARD_PLAN.replace(
    "None. All decisions are recorded in Decisions.",
    `| ID | Status | State | Resolution |
| --- | --- | --- | --- |
| OD-1 | **Resolved** (D1) | Open | Approved |
| OD-2 | Open | Closed | Approved |
| OD-3 | _Resolved_ (D3) | \`Approved\` (D3) | Documented |

| ID | Resolution | Resolved |
| --- | --- | --- |
| OD-4 | Documented | Yes |
| OD-5 | **Closed** (D5) | — |`,
  ));
  assert.equal(result.structuralChecks.length, 1);
  const [check] = result.structuralChecks;
  assert.equal(check.code, "unresolved_open_decisions");
  assert.match(check.evidence, /OD-1.*OD-2/);
  assert.doesNotMatch(check.evidence, /OD-[3-5]/);
});

test("inspectPlanStructure detects missing core/auxiliary sections and out-of-order headings", () => {
  // Missing only auxiliary sections -> minor; out of order -> minor
  const reorderedAndMissingAux = `## Goal

Ship feature.

## Tasks

- [ ] Implement feature.

## Acceptance criteria

- Works cleanly.

## Open decisions

None.
`;
  const auxResult = inspectPlanStructure(reorderedAndMissingAux);
  assert.equal(auxResult.planFormat, "standard");

  const missingCheck = auxResult.structuralChecks.find(
    (c) => c.code === "missing_sections",
  );
  assert.ok(missingCheck);
  assert.equal(missingCheck.severity, "minor");
  assert.match(missingCheck.evidence, /Research context/);
  assert.match(missingCheck.evidence, /Agent handoff/);

  const orderCheck = auxResult.structuralChecks.find(
    (c) => c.code === "section_order",
  );
  assert.ok(orderCheck);
  assert.equal(orderCheck.severity, "minor");
  assert.match(orderCheck.evidence, /Acceptance criteria/);
  assert.match(orderCheck.evidence, /Tasks/);

  // Missing a core section (Tasks) -> major
  const missingCore = `## Goal

Ship feature.

## Acceptance criteria

- Works.

## Research context

Context.

## Open decisions

None.
`;
  const coreResult = inspectPlanStructure(missingCore);
  assert.equal(coreResult.planFormat, "standard");
  const coreMissingCheck = coreResult.structuralChecks.find(
    (c) => c.code === "missing_sections",
  );
  assert.ok(coreMissingCheck);
  assert.equal(coreMissingCheck.severity, "major");
  assert.match(coreMissingCheck.evidence, /Tasks/);
});

test("inspectPlanStructure ignores headings, tables, profile markers, and checkboxes inside fenced code blocks", () => {
  const planWithCodeBlocks = `# Plan: Markdown Parser

## Goal

Render documentation safely.

## Acceptance criteria

- Renders tables without breaking layout.

## Research context

\`\`\`markdown
**Profile:** \`enhanced\`

## Open decisions
| ID | Question | Status |
| --- | --- | --- |
| OD-FAKE | Should this trigger? | Open |

## Acceptance criteria
| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| FAKE-1 | Fake req | TBD | — | not run | — |
| FAKE-1 | Fake dup | T1 | test | not run | — |
\`\`\`

~~~markdown
## Tasks
- [ ] Fake checkbox inside tilde fence
~~~

## Architecture

Simple AST pass.

## Decisions

Keep parser pure.

## Open decisions

None.

## Scope boundary

Markdown rendering only.

## Out of scope

HTML sanitization.

## Tasks

- [ ] Implement AST renderer.

## Agent handoff

No handoff needed.
`;

  const result = inspectPlanStructure(planWithCodeBlocks);
  // Profile: enhanced and Acceptance criteria table were inside fences, so format must be standard!
  assert.equal(result.planFormat, "standard");
  assert.deepEqual(result.requirementIds, []);
  assert.deepEqual(result.structuralChecks, []);

  // Checkbox ONLY inside a fenced code block in Tasks must still emit missing_task_checkboxes
  const onlyFencedCheckbox = CLEAN_STANDARD_PLAN.replace(
    `- [ ] Add \`src/routes/healthz.ts\` and mount it in \`src/app.ts\`.
- [ ] Add route unit test and run \`npm test\`.`,
    `\`\`\`markdown
- [ ] Not a real task checkbox
\`\`\`

Implement healthz route and tests.`,
  );
  const checkboxResult = inspectPlanStructure(onlyFencedCheckbox);
  assert.equal(checkboxResult.structuralChecks.length, 1);
  assert.equal(checkboxResult.structuralChecks[0].code, "missing_task_checkboxes");
});

test("buildReviewPlanSections builds valid payload and complete read-only review instructions", () => {
  const skillText = "# Review Plan Skill\nFollow independent read-only review rules.";
  const sections = buildReviewPlanSections({
    request: "Export all filtered orders across all pages as CSV.",
    plan: CLEAN_ENHANCED_PLAN,
    language: "TypeScript",
    clarifications: "Include UTF-8 BOM for Excel compatibility.",
    skill: skillText,
    projectRules: {
      section: "### AGENTS.md\n\nAlways use strict TypeScript.",
      notes: ["Loaded AGENTS.md"],
    },
  });

  // Payload validates strictly against reviewPlanOutputSchema and has no score field
  const parsedPayload = reviewPlanOutputSchema.parse(sections.payload);
  assert.equal(parsedPayload.version, 1);
  assert.equal(parsedPayload.workflow, "review_plan");
  assert.equal(parsedPayload.language, "TypeScript");
  assert.equal(parsedPayload.skillName, "review-plan");
  assert.equal(parsedPayload.hasProjectRules, true);
  assert.equal(parsedPayload.hasClarifications, true);
  assert.equal(parsedPayload.readOnly, true);
  assert.equal(parsedPayload.grantsGate2Approval, false);
  assert.equal(parsedPayload.planFormat, "enhanced");
  assert.deepEqual(parsedPayload.requirementIds, ["R1", "R2"]);
  assert.deepEqual(parsedPayload.structuralChecks, []);
  assert.deepEqual(
    Object.keys(sections.payload).sort(),
    Object.keys(reviewPlanOutputShape).sort(),
  );
  assert.equal("score" in sections.payload, false);
  assert.equal("qualityScore" in sections.payload, false);

  // Check nextSteps enforces read-only and Gate 2 boundary
  assert.match(sections.nextSteps, /read-only/i);
  assert.match(sections.nextSteps, /Do NOT edit the plan/i);
  assert.match(sections.nextSteps, /Gate 2/i);
  assert.match(sections.nextSteps, /ready.*needs_revision.*blocked/i);

  // Check system includes all 6 dimensions, authoritative request, calibration, standardized schema, Gate 2, and bundled skill
  for (const dimension of [
    "Completeness",
    "Correctness",
    "Scope",
    "Verification",
    "Dependencies",
    "Decisions",
  ]) {
    assert.match(sections.system, new RegExp(`\\b${dimension}\\b`));
  }
  assert.match(sections.system, /original request.*authoritative/i);
  assert.match(sections.system, /all filtered pages/i);
  assert.match(sections.system, /visible page/i);
  assert.match(sections.system, /blocking/i);
  assert.match(sections.system, /major/i);
  assert.match(sections.system, /minor/i);
  assert.match(sections.system, /suggestion/i);
  assert.match(sections.system, /ready/i);
  assert.match(sections.system, /needs_revision/i);
  assert.match(sections.system, /blocked/i);
  assert.match(sections.system, /zero findings|zero invented findings/i);
  assert.match(sections.system, /never grants Gate 2 approval/i);
  assert.match(sections.system, /## Bundled skill/);
  assert.ok(sections.system.includes(skillText));
  assert.match(sections.system, /R1, R2/);

  // Check user includes inline request, clarifications, plan, language, structural pre-check, project rules, notes
  assert.ok(
    sections.user.includes("Export all filtered orders across all pages as CSV."),
  );
  assert.match(sections.user, /## Approved clarifications/);
  assert.ok(
    sections.user.includes("Include UTF-8 BOM for Excel compatibility."),
  );
  assert.ok(sections.user.includes(CLEAN_ENHANCED_PLAN));
  assert.ok(
    sections.user.includes("Programming language context: TypeScript."),
  );
  assert.match(sections.user, /no structural issues/i);
  assert.match(sections.user, /## Project rules/);
  assert.ok(sections.user.includes("Always use strict TypeScript."));
  assert.match(sections.user, /Rules loader notes:/);
  assert.ok(sections.user.includes("- Loaded AGENTS.md"));

  // Without optional clarifications and projectRules
  const minimal = buildReviewPlanSections({
    request: "Add /healthz route",
    plan: CLEAN_STANDARD_PLAN,
    language: "TypeScript",
    skill: skillText,
  });
  assert.equal(minimal.payload.hasClarifications, false);
  assert.equal(minimal.payload.hasProjectRules, false);
  assert.equal(minimal.payload.planFormat, "standard");
  assert.doesNotMatch(minimal.user, /## Approved clarifications/);
  assert.doesNotMatch(minimal.user, /## Project rules/);
  assert.doesNotMatch(minimal.user, /Rules loader notes:/);

  // With structural findings included in user prompt and payload
  const withBlockers = buildReviewPlanSections({
    request: "Add /healthz route",
    plan: CLEAN_STANDARD_PLAN.replace(
      "None. All decisions are recorded in Decisions.",
      "- Closed-loop retry strategy still undecided",
    ),
    language: "TypeScript",
    skill: skillText,
  });
  assert.equal(withBlockers.payload.structuralChecks.length, 1);
  assert.equal(
    withBlockers.payload.structuralChecks[0].code,
    "unresolved_open_decisions",
  );
  assert.match(withBlockers.user, /\[blocking\] `unresolved_open_decisions`/);
  assert.match(
    withBlockers.user,
    /Closed-loop retry strategy still undecided/,
  );
});

test("workflows/review-plan.ts remains pure TypeScript with no node:fs imports", () => {
  const sourcePath = path.resolve(
    import.meta.dirname,
    "..",
    "workflows",
    "review-plan.ts",
  );
  const source = fs.readFileSync(sourcePath, "utf8");
  assert.doesNotMatch(source, /\bnode:fs\b/);
  assert.doesNotMatch(source, /from\s+["']fs["']/);
  assert.doesNotMatch(source, /\bfs\./);
});

const CLEAN_TRIAL_ENHANCED_PLAN = CLEAN_ENHANCED_PLAN.replace(
  "**Profile:** `enhanced`",
  "**Profile:** `enhanced`\n\nEnhanced contract trial",
).replace(
  "- [ ] T1: Implement paginated order export endpoint in `src/orders/export.ts`.",
  `- [ ] T1 — Export matching orders. Owner: current builder.
  Writable paths: src/orders/export.ts, tests/export.test.ts.
  Protected assertions: two-page coverage and absence of private notes.
  Stop if the query interface needs to change.`,
).replace(
  "- [ ] T2: Format CSV rows with UTF-8 BOM and run all acceptance commands.",
  `- [ ] T2 — Format CSV rows. Owner: current builder.
  Writable paths: src/orders/csv.ts, tests/csv-format.test.ts.
  Protected assertions: column order and UTF-8 BOM.
  Stop if the CSV encoder contract needs to change.`,
);

const TRIAL_PLAN_MISSING_OWNER = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  "Owner: current builder.",
  "",
);

const TRIAL_PLAN_MISSING_WRITABLE_PATHS = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  /Writable paths: src\/orders\/export\.ts, tests\/export\.test\.ts\.\r?\n/,
  "",
);

const TRIAL_PLAN_MISSING_PROTECTED_ASSERTIONS = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  /Protected assertions: two-page coverage and absence of private notes\.\r?\n/,
  "",
);

const TRIAL_PLAN_DUPLICATE_TASK_IDS = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  "- [ ] T2 — Format CSV rows.",
  "- [ ] T1 — Format CSV rows.",
);

const TRIAL_PLAN_MISSING_STOP = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  /  Stop if the query interface needs to change\.\r?\n/,
  "",
);

const TRIAL_PLAN_ESCALATE_STOP = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  "Stop if the query interface needs to change.",
  "Escalate if the query interface needs to change.",
);

const TRIAL_PLAN_NUMBERED_TASKS = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  "## Tasks",
  "## 9. Tasks",
);

const TRIAL_PLAN_TEMPLATE_TASKS_HEADING = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  "## Tasks",
  "9. Tasks — checkbox tasks with exact paths, snippets, and tests",
);

const TRIAL_PLAN_PROSE_PROFILE = CLEAN_TRIAL_ENHANCED_PLAN.replace(
  "**Profile:** `enhanced`",
  "See Profile: enhanced later in notes",
);

const ENHANCED_PROFILE_LINE =
  /^[ \t]*(?:[-*][ \t]+)?\*{0,2}Profile\*{0,2}[ \t]*:[ \t]*\*{0,2}[ \t]*`?enhanced`?\*{0,2}(?=$|[\s.,;)|])/i;

function isMarkedTrialPlan(plan: string): boolean {
  return (
    plan.split(/\r?\n/).some((line) => ENHANCED_PROFILE_LINE.test(line)) &&
    /Enhanced contract trial/i.test(plan)
  );
}

function trialTaskBlocks(plan: string): string[] {
  const heading = /^(?:##\s+)?(?:\d+\.\s+)?Tasks\b.*$/im.exec(plan);
  if (!heading || heading.index === undefined) return [];
  const rest = plan.slice(heading.index + heading[0].length);
  const next = rest.search(/^## /m);
  const tasks = next === -1 ? rest : rest.slice(0, next);
  return tasks
    .split(/(?=^- \[[ xX]\] )/m)
    .map((block) => block.trim())
    .filter((block) => /^- \[[ xX]\] /.test(block));
}

function inspectTrialPlanContract(plan: string): string[] {
  if (!isMarkedTrialPlan(plan)) return [];
  const findings: string[] = [];
  const blocks = trialTaskBlocks(plan);
  const ids = blocks.map((block) => {
    const match = /^- \[[ xX]\] (T\d+)\b/.exec(block);
    return match?.[1] ?? "";
  });
  const seen = new Set<string>();
  for (const id of ids) {
    if (!id) findings.push("missing task ID");
    else if (seen.has(id)) findings.push(`duplicate task ID ${id}`);
    else seen.add(id);
  }
  for (const block of blocks) {
    const id = /^- \[[ xX]\] (T\d+)\b/.exec(block)?.[1] ?? "task";
    const owners = [...block.matchAll(/\bOwner:[ \t]*([^\n.]*)/g)];
    if (!owners.length || !owners[0][1].trim()) findings.push(`${id} missing owner`);
    else if (owners.length > 1 || /\band\b|[,;&]/i.test(owners[0][1])) findings.push(`${id} multiple owners`);
    else if (/\b(?:or|TBD|unknown)\b/i.test(owners[0][1])) findings.push(`${id} ambiguous owner`);
    if (!/\bWritable paths:\s*\S/.test(block)) findings.push(`${id} missing writable paths`);
    if (!/\bProtected assertions:\s*\S/.test(block)) {
      findings.push(`${id} missing protected assertions`);
    }
    if (!/\b(?:Stop|Escalate) if\b/i.test(block)) findings.push(`${id} missing stop`);
  }
  return findings;
}

test("ordinary Enhanced review fixtures stay valid without trial ownership fields", () => {
  assert.equal(isMarkedTrialPlan(CLEAN_ENHANCED_PLAN), false);
  assert.deepEqual(inspectTrialPlanContract(CLEAN_ENHANCED_PLAN), []);
  assert.deepEqual(inspectPlanStructure(CLEAN_ENHANCED_PLAN).structuralChecks, []);
  assert.doesNotMatch(CLEAN_ENHANCED_PLAN, /\bOwner:/);
  assert.doesNotMatch(CLEAN_ENHANCED_PLAN, /\bWritable paths:/);
  assert.doesNotMatch(CLEAN_ENHANCED_PLAN, /\bProtected assertions:/);
});

test("marked trial plan fixtures require unique IDs, owners, writable paths, protected assertions and stops", () => {
  assert.equal(isMarkedTrialPlan(CLEAN_TRIAL_ENHANCED_PLAN), true);
  assert.deepEqual(inspectTrialPlanContract(CLEAN_TRIAL_ENHANCED_PLAN), []);
  const clean = inspectPlanStructure(CLEAN_TRIAL_ENHANCED_PLAN);
  assert.equal(clean.planFormat, "enhanced");
  assert.deepEqual(clean.requirementIds, ["R1", "R2"]);
  assert.deepEqual(clean.structuralChecks, []);

  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_MISSING_OWNER), [
    "T1 missing owner",
  ]);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_MISSING_WRITABLE_PATHS), [
    "T1 missing writable paths",
  ]);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_MISSING_PROTECTED_ASSERTIONS), [
    "T1 missing protected assertions",
  ]);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_MISSING_STOP), [
    "T1 missing stop",
  ]);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_ESCALATE_STOP), []);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_DUPLICATE_TASK_IDS), [
    "duplicate task ID T1",
  ]);
  assert.equal(isMarkedTrialPlan(TRIAL_PLAN_PROSE_PROFILE), false);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_PROSE_PROFILE), []);
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_NUMBERED_TASKS), []);
  assert.deepEqual(
    inspectTrialPlanContract(
      TRIAL_PLAN_NUMBERED_TASKS.replace("Owner: current builder.", ""),
    ),
    ["T1 missing owner"],
  );
  assert.deepEqual(inspectTrialPlanContract(TRIAL_PLAN_TEMPLATE_TASKS_HEADING), []);
  assert.deepEqual(
    inspectTrialPlanContract(
      TRIAL_PLAN_TEMPLATE_TASKS_HEADING.replace("Owner: current builder.", ""),
    ),
    ["T1 missing owner"],
  );

  for (const plan of [
    TRIAL_PLAN_MISSING_OWNER,
    TRIAL_PLAN_MISSING_WRITABLE_PATHS,
    TRIAL_PLAN_MISSING_PROTECTED_ASSERTIONS,
    TRIAL_PLAN_MISSING_STOP,
    TRIAL_PLAN_ESCALATE_STOP,
    TRIAL_PLAN_DUPLICATE_TASK_IDS,
  ]) {
    assert.deepEqual(inspectPlanStructure(plan).structuralChecks, []);
  }
});

test("trial plan metadata activates review of conflicting and ambiguous owners", () => {
  const markers = /^Profile: enhanced\nEnhanced contract trial$/m.exec(enhancedContract.phases);
  assert.ok(markers);
  const plan = CLEAN_TRIAL_ENHANCED_PLAN.replace("**Profile:** `enhanced`\n\nEnhanced contract trial", markers[0]);
  assert.equal(inspectPlanStructure(plan).planFormat, "enhanced");
  assert.equal(isMarkedTrialPlan(plan), true);
  assert.deepEqual(inspectTrialPlanContract(plan), []);
  for (const [assignment, expected] of [
    ["Owner: Alice. Owner: Bob.", "T1 multiple owners"],
    ["Owner: Alice and Bob.", "T1 multiple owners"],
    ["Owner: Alice or Bob.", "T1 ambiguous owner"],
    ["Owner: TBD.", "T1 ambiguous owner"],
  ]) {
    const changed = plan.replace("Owner: current builder.", assignment);
    assert.deepEqual(inspectTrialPlanContract(changed), [expected]);
  }
});

test("trial template and review-plan skill bind ownership checks to marked trial plans", () => {
  const trialTemplate = fs.readFileSync(
    path.resolve(import.meta.dirname, "..", "workflows", "enhanced-contract.ts"),
    "utf8",
  );
  const ordinaryTemplate = fs.readFileSync(
    path.resolve(import.meta.dirname, "..", "workflows", "enhanced.ts"),
    "utf8",
  );
  const skill = fs
    .readFileSync(
      path.resolve(import.meta.dirname, "..", "skills", "review-plan", "SKILL.md"),
      "utf8",
    )
    .replaceAll("\r\n", "\n");

  assert.match(trialTemplate, /ID \| Original requirement \| Task \| Check \| Result \| Evidence/);
  for (const section of [
    "1. Goal",
    "2. Acceptance criteria",
    "3. Research context",
    "4. Architecture",
    "5. Decisions table",
    "6. Open decisions table",
    "7. Scope boundary",
    "8. Out of scope",
    "9. Tasks",
    "10. Agent handoff",
  ]) {
    assert.match(trialTemplate, new RegExp(section.replace(".", "\\.")));
  }
  assert.match(skill, /lacks either marker, report a blocking finding/);
  assert.match(skill, /Require exactly one owner per task/);
  assert.match(skill, /Ambiguous ownership.*second active writer.*blocks execution/);
  assert.match(trialTemplate, /Owner: current builder/);
  assert.match(trialTemplate, /Writable paths:/);
  assert.match(trialTemplate, /Protected assertions:/);
  assert.match(trialTemplate, /Stop if the query interface needs to change/);
  assert.match(trialTemplate, /scope-escalation|Stop if/i);
  assert.doesNotMatch(ordinaryTemplate, /Owner: current builder/);
  assert.doesNotMatch(ordinaryTemplate, /Writable paths:/);
  assert.doesNotMatch(ordinaryTemplate, /Protected assertions:/);

  assert.match(
    skill,
    /Apply these checks only when the plan includes `Profile: enhanced` and a contract-trial marker such as `Enhanced contract trial`/,
  );
  assert.match(
    skill,
    /Ordinary Enhanced plans keep the existing required fields and must not be failed for missing owners, writable paths or protected assertions/,
  );
  assert.match(
    skill,
    /Every Tasks checkbox must name an owner \(`Owner:`\), list `Writable paths:` and name `Protected assertions:`/,
  );
  assert.match(
    skill,
    /Every task must include a scope-escalation stop such as `Stop if` or `Escalate if`/,
  );
  assert.match(
    skill,
    /A missing owner, missing writable paths, missing protected assertions, missing stop, or duplicate ID is a finding/,
  );
});

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { z } from "zod";
import {
  buildReviewImplementationSections,
  createReviewImplementationInputSchema,
  IMPLEMENTATION_CHECK_CODES,
  IMPLEMENTATION_PLAN_FORMATS,
  implementationCheckSchema,
  implementationFindingSchema,
  inspectImplementationContext,
  inspectPlanStructure,
  MAX_IMPL_CHANGES_CHARS,
  MAX_IMPL_DECISIONS_CHARS,
  MAX_IMPL_LANGUAGE_CHARS,
  MAX_IMPL_PLAN_CHARS,
  MAX_IMPL_REQUEST_CHARS,
  MAX_IMPL_REVISION_CHARS,
  MAX_IMPL_TOTAL_INLINE_CHARS,
  MAX_IMPL_VERIFICATION_CHARS,
  REQUIREMENT_STATUSES,
  requirementEvaluationSchema,
  REVIEW_FINDING_SEVERITIES,
  REVIEW_RECOMMENDATIONS,
  reviewImplementationOutputSchema,
  reviewImplementationOutputShape,
  REVISION_STATUSES,
} from "../workflows/review-implementation.ts";

const projectRootSchema = z
  .string()
  .refine(path.isAbsolute, "project_root must be an absolute path");
const targetPathsSchema = z
  .array(z.string().regex(/\S/))
  .nonempty()
  .optional();

const reviewImplInputSchema = createReviewImplementationInputSchema(
  projectRootSchema,
  targetPathsSchema,
);

const FULL_SHA_A = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";
const FULL_SHA_B = "99887766554433221100ffeeddccbbaa99887766";

const CLEAN_DONE_ENHANCED_PLAN = `# Plan: Export All Filtered Orders

**Profile:** \`enhanced\`

## Goal

Allow operators to export all filtered orders across every page as CSV with proper escaping.

## Acceptance criteria

| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| R1 | Export all orders matching active filter across all pages | T1 | \`npm test -- export\` | pass | 14/14 passed at ${FULL_SHA_A.slice(0, 7)} |
| R2 | Escape commas, quotes, and newlines in CSV cells | T2 | \`npm test -- csv-escape\` | passed | 9/9 passed at ${FULL_SHA_A.slice(0, 7)} |

## Research context

### Baseline

| Revision | Command | Outcome | Existing failure or reason deferred |
| --- | --- | --- | --- |
| ${FULL_SHA_A.slice(0, 7)} | \`npm test\` | passed | none |

## Architecture

Server-side cursor stream into RFC 4180 CSV encoder.

## Decisions table

| ID | Decision | Rationale |
| --- | --- | --- |
| D1 | Quote any field containing comma, quote, CR, or LF | Matches RFC 4180 |

## Open decisions table

| ID | Decision | Status |
| --- | --- | --- |
| OD-1 | CSV delimiter | Resolved: comma |
| None | — | N/A |

## Scope boundary

Only filtered order CSV export and CSV escaping tests.

## Out of scope

Scheduled email exports.

## Tasks

- [x] T1: Implement paginated order export endpoint in \`src/orders/export.ts\`.
- [x] T2: Add RFC 4180 CSV escaping and unit tests in \`tests/csv-escape.test.ts\`.

## Agent handoff

Single session complete.
`;

const CLEAN_DONE_STANDARD_PLAN = `# Plan: Add Health Endpoint

## 1. Goal

Expose a lightweight \`/healthz\` endpoint returning HTTP 200.

## 2. Acceptance criteria

- \`GET /healthz\` returns \`200 OK\` with \`{"status":"ok"}\`.

## 3. Research context

- Mirrors \`src/routes/version.ts\`.

## 4. Architecture

Single read-only Express route.

## 5. Decisions

- Return static JSON without querying the database.

## 6. Open decisions

None.

## 7. Scope boundary

Health check route and unit test only.

## 8. Out of scope

Deep dependency readiness probes.

## 9. Tasks

- [x] Add \`src/routes/healthz.ts\` and mount it in \`src/app.ts\`.
- [x] Add route unit test and run \`npm test\`.

## 10. Agent handoff

Complete.
`;

test("shared constants and agent-facing schemas enforce strict structure and safety flags", () => {
  assert.deepEqual(REQUIREMENT_STATUSES, ["met", "unmet", "unverified"]);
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
  assert.deepEqual(IMPLEMENTATION_PLAN_FORMATS, [
    "enhanced",
    "standard",
    "unstructured",
    "none",
  ]);
  assert.deepEqual(REVISION_STATUSES, [
    "matched",
    "stale",
    "unverified_dirty",
    "missing_tested_revision",
    "unverified_revision",
    "uncompared",
  ]);
  assert.deepEqual(IMPLEMENTATION_CHECK_CODES, [
    "stale_tested_revision",
    "failed_acceptance_results",
    "unresolved_open_decisions",
    "missing_tested_revision",
    "unverified_tested_revision",
    "unverified_dirty_tree",
    "duplicate_requirement_ids",
    "incomplete_acceptance_rows",
    "unrecorded_acceptance_results",
    "unchecked_plan_tasks",
  ]);

  // requirementEvaluationSchema
  const validEval = {
    requirement: "Escape commas and quotes in CSV fields",
    status: "unverified" as const,
    evidence: "No CSV escaping test was run or included in verification output.",
    requirementId: "R2",
  };
  assert.equal(requirementEvaluationSchema.safeParse(validEval).success, true);
  assert.equal(
    requirementEvaluationSchema.safeParse({
      requirement: validEval.requirement,
      status: "met",
      evidence: "Covered by passing test.",
    }).success,
    true,
  );
  assert.equal(
    requirementEvaluationSchema.safeParse({ ...validEval, extra: true }).success,
    false,
  );
  assert.equal(
    requirementEvaluationSchema.safeParse({ ...validEval, evidence: "  \t " })
      .success,
    false,
  );
  assert.equal(
    requirementEvaluationSchema.safeParse({ ...validEval, status: "partial" })
      .success,
    false,
  );

  // implementationFindingSchema
  const validFinding = {
    severity: "major" as const,
    requirement: "R2: CSV escaping",
    section: "Verification evidence",
    evidence: "Verification output includes pagination tests but zero CSV escaping tests.",
    proposedCorrection: "Add unit tests covering commas, quotes, and newlines in CSV output.",
  };
  assert.equal(implementationFindingSchema.safeParse(validFinding).success, true);
  assert.equal(
    implementationFindingSchema.safeParse({ ...validFinding, extra: 1 }).success,
    false,
  );
  assert.equal(
    implementationFindingSchema.safeParse({ ...validFinding, section: "   " })
      .success,
    false,
  );

  // implementationCheckSchema
  const validCheck = {
    code: "stale_tested_revision" as const,
    severity: "blocking" as const,
    section: "Verification evidence",
    evidence: "Tested revision differs from current revision.",
    proposedCorrection: "Re-run verification on current revision.",
  };
  assert.equal(implementationCheckSchema.safeParse(validCheck).success, true);
  assert.equal(
    implementationCheckSchema.safeParse({ ...validCheck, unknownKey: "x" })
      .success,
    false,
  );

  // reviewImplementationOutputShape flags
  assert.equal(reviewImplementationOutputShape.readOnly.safeParse(true).success, true);
  assert.equal(reviewImplementationOutputShape.readOnly.safeParse(false).success, false);
  assert.equal(
    reviewImplementationOutputShape.grantsApproval.safeParse(false).success,
    true,
  );
  assert.equal(
    reviewImplementationOutputShape.grantsApproval.safeParse(true).success,
    false,
  );
  assert.equal(
    reviewImplementationOutputShape.replacesTaskReviews.safeParse(false).success,
    true,
  );
  assert.equal(
    reviewImplementationOutputShape.replacesTaskReviews.safeParse(true).success,
    false,
  );

  // reviewImplementationOutputSchema strictness & JSON schema
  const validOutput = {
    version: 1,
    workflow: "review_implementation",
    language: "TypeScript",
    skillName: "review-implementation",
    hasProjectRules: false,
    hasApprovedDecisions: false,
    hasPlan: false,
    readOnly: true,
    grantsApproval: false,
    replacesTaskReviews: false,
    planFormat: "none",
    requirementIds: [],
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: false,
    revisionStatus: "matched",
    structuralChecks: [],
  };
  assert.equal(reviewImplementationOutputSchema.safeParse(validOutput).success, true);
  assert.equal(
    reviewImplementationOutputSchema.safeParse({
      ...validOutput,
      extraOutputKey: true,
    }).success,
    false,
  );
  const outputJsonSchema = z.toJSONSchema(
    reviewImplementationOutputSchema,
  ) as Record<string, unknown>;
  assert.equal(outputJsonSchema.additionalProperties, false);
});

test("createReviewImplementationInputSchema validates required fields, blanks, strict keys, and project_root coupling", () => {
  const base = {
    request: "Export all filtered orders to CSV with RFC 4180 escaping.",
    changes: "Modified src/orders/export.ts and added tests/csv-escape.test.ts.",
    verification: "npm test -> 23 passed, 0 failed.",
    language: "TypeScript",
  };

  assert.equal(reviewImplInputSchema.safeParse(base).success, true);

  // Missing each required field
  for (const requiredField of [
    "request",
    "changes",
    "verification",
    "language",
  ] as const) {
    const partial = { ...base };
    delete partial[requiredField];
    assert.equal(
      reviewImplInputSchema.safeParse(partial).success,
      false,
      `missing ${requiredField} should fail`,
    );
  }

  // Blank / whitespace-only strings rejected on all string fields
  for (const field of [
    "request",
    "changes",
    "verification",
    "language",
    "approved_decisions",
    "plan",
    "tested_revision",
    "current_revision",
  ] as const) {
    assert.equal(
      reviewImplInputSchema.safeParse({ ...base, [field]: "  \n\t  " }).success,
      false,
      `${field} should reject whitespace-only text`,
    );
  }

  // Strict unknown keys rejected & JSON Schema advertises additionalProperties: false
  assert.equal(
    reviewImplInputSchema.safeParse({ ...base, extra_field: "unexpected" })
      .success,
    false,
  );
  const inputJsonSchema = z.toJSONSchema(reviewImplInputSchema) as Record<
    string,
    unknown
  >;
  assert.equal(inputJsonSchema.additionalProperties, false);

  // target_paths without project_root rejected
  const missingRoot = reviewImplInputSchema.safeParse({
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
  const withRoot = reviewImplInputSchema.safeParse({
    ...base,
    project_root: path.resolve("."),
    target_paths: ["src/orders/export.ts"],
    tested_revision: FULL_SHA_A,
    current_revision: FULL_SHA_A,
    working_tree_dirty: false,
  });
  assert.equal(withRoot.success, true);
});

test("createReviewImplementationInputSchema enforces exact size limits without silent truncation", () => {
  const minimal = {
    request: "r",
    changes: "c",
    verification: "v",
    language: "TS",
  };

  const fieldLimits: Array<{
    field:
      | "request"
      | "approved_decisions"
      | "changes"
      | "verification"
      | "plan"
      | "language"
      | "tested_revision"
      | "current_revision";
    limit: number;
  }> = [
    { field: "request", limit: MAX_IMPL_REQUEST_CHARS },
    { field: "approved_decisions", limit: MAX_IMPL_DECISIONS_CHARS },
    { field: "changes", limit: MAX_IMPL_CHANGES_CHARS },
    { field: "verification", limit: MAX_IMPL_VERIFICATION_CHARS },
    { field: "plan", limit: MAX_IMPL_PLAN_CHARS },
    { field: "language", limit: MAX_IMPL_LANGUAGE_CHARS },
    { field: "tested_revision", limit: MAX_IMPL_REVISION_CHARS },
    { field: "current_revision", limit: MAX_IMPL_REVISION_CHARS },
  ];

  for (const { field, limit } of fieldLimits) {
    const atLimit = reviewImplInputSchema.safeParse({
      ...minimal,
      [field]: "a".repeat(limit),
    });
    assert.equal(atLimit.success, true, `${field} at ${limit} chars should pass`);

    const overLimit = reviewImplInputSchema.safeParse({
      ...minimal,
      [field]: "a".repeat(limit + 1),
    });
    assert.equal(
      overLimit.success,
      false,
      `${field} at ${limit + 1} chars should fail`,
    );
    if (!overLimit.success) {
      assert.ok(
        overLimit.error.issues.some(
          (issue) =>
            issue.path.join(".") === field &&
            issue.message.includes(String(limit)) &&
            /not silently truncated/i.test(issue.message),
        ),
        `${field} overflow issue should mention ${limit} and non-truncation`,
      );
    }
  }

  // Combined 240,000-char inline limit boundary:
  // 32,000 + 32,000 + 120,000 + 56,000 = 240,000 (exact pass, no silent truncation)
  const atCombinedLimit = {
    request: "r".repeat(MAX_IMPL_REQUEST_CHARS),
    approved_decisions: "d".repeat(MAX_IMPL_DECISIONS_CHARS),
    changes: "c".repeat(MAX_IMPL_CHANGES_CHARS),
    verification: "v".repeat(56_000),
    language: "TypeScript",
  };
  assert.equal(
    atCombinedLimit.request.length +
      atCombinedLimit.approved_decisions.length +
      atCombinedLimit.changes.length +
      atCombinedLimit.verification.length,
    MAX_IMPL_TOTAL_INLINE_CHARS,
  );
  const parsedAtLimit = reviewImplInputSchema.safeParse(atCombinedLimit);
  assert.equal(parsedAtLimit.success, true);
  if (parsedAtLimit.success) {
    assert.equal(parsedAtLimit.data.request.length, MAX_IMPL_REQUEST_CHARS);
    assert.equal(
      parsedAtLimit.data.approved_decisions?.length,
      MAX_IMPL_DECISIONS_CHARS,
    );
    assert.equal(parsedAtLimit.data.changes.length, MAX_IMPL_CHANGES_CHARS);
    assert.equal(parsedAtLimit.data.verification.length, 56_000);
  }

  // +1 char via plan overflows the 240,000 combined limit on path "changes"
  const overCombinedLimit = reviewImplInputSchema.safeParse({
    ...atCombinedLimit,
    plan: "p",
  });
  assert.equal(overCombinedLimit.success, false);
  if (!overCombinedLimit.success) {
    assert.ok(
      overCombinedLimit.error.issues.some(
        (issue) =>
          issue.path.join(".") === "changes" &&
          issue.message.includes(String(MAX_IMPL_TOTAL_INLINE_CHARS)) &&
          /not silently truncated/i.test(issue.message),
      ),
    );
  }
});

test("inspectImplementationContext returns matched with zero checks for clean SHA + clean Enhanced plan", () => {
  const result = inspectImplementationContext({
    plan: CLEAN_DONE_ENHANCED_PLAN,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: false,
  });

  assert.equal(result.planFormat, "enhanced");
  assert.deepEqual(result.requirementIds, ["R1", "R2"]);
  assert.equal(result.testedRevision, FULL_SHA_A);
  assert.equal(result.currentRevision, FULL_SHA_A);
  assert.equal(result.workingTreeDirty, false);
  assert.equal(result.revisionStatus, "matched");
  assert.deepEqual(result.structuralChecks, []);

  // CRLF line endings produce identical clean result
  const crlfResult = inspectImplementationContext({
    plan: CLEAN_DONE_ENHANCED_PLAN.replaceAll("\n", "\r\n"),
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: false,
  });
  assert.equal(crlfResult.revisionStatus, "matched");
  assert.deepEqual(crlfResult.requirementIds, ["R1", "R2"]);
  assert.deepEqual(crlfResult.structuralChecks, []);
});

test("inspectImplementationContext compares full commit IDs case-insensitively without assuming a clean tree", () => {
  for (const sha of [FULL_SHA_A, "ab".repeat(32)]) {
    const result = inspectImplementationContext({
      testedRevision: ` ${sha.toUpperCase()} `,
      currentRevision: sha,
    });
    assert.equal(result.revisionStatus, "matched");
    assert.equal(result.workingTreeDirty, null);
    assert.deepEqual(result.structuralChecks, []);
  }
});

test("inspectImplementationContext leaves prefixes, identical abbreviations, labels and mixed ID lengths unverified", () => {
  const prefix = FULL_SHA_A.slice(0, 7);
  const sha256 = FULL_SHA_A + "b".repeat(24);
  for (const [testedRevision, currentRevision] of [
    [prefix.toUpperCase(), FULL_SHA_A],
    [FULL_SHA_A, FULL_SHA_A.slice(0, 10)],
    [prefix, prefix],
    ["feature/export", "feature/export"],
    [FULL_SHA_A, sha256],
    ["c".repeat(64), FULL_SHA_A],
    ["a".repeat(39), "a".repeat(39)],
    ["b".repeat(63), "b".repeat(63)],
    ["z".repeat(40), "z".repeat(40)],
  ]) {
    const result = inspectImplementationContext({ testedRevision, currentRevision });
    assert.equal(result.revisionStatus, "unverified_revision", `${testedRevision} / ${currentRevision}`);
    assert.deepEqual(result.structuralChecks.map((check) => check.code), ["unverified_tested_revision"]);
  }
});

test("inspectImplementationContext flags short and symbolic refs", () => {
  const unverifiableRevs = [
    "a1b2c3",
    "dead",
    "HEAD",
    "head~1",
    "HEAD^",
    "@",
    "main",
    "master",
    "develop",
    "current",
    "latest",
    "local",
    "working-tree",
    "working tree",
    "dirty",
    "uncommitted",
    "wip",
    "unknown",
    "tbd",
    "n/a",
    "none",
    "origin/master",
    "origin/main",
    "refs/heads/main",
  ];

  for (const rev of unverifiableRevs) {
    const res = inspectImplementationContext({
      testedRevision: rev,
      currentRevision: FULL_SHA_A,
    });
    assert.equal(
      res.revisionStatus,
      "unverified_revision",
      `testedRevision="${rev}" should yield unverified_revision`,
    );
    assert.equal(res.structuralChecks.length, 1);
    assert.equal(res.structuralChecks[0].code, "unverified_tested_revision");
    assert.equal(res.structuralChecks[0].severity, "major");
    assert.equal(res.structuralChecks[0].section, "Verification evidence");
    assert.match(res.structuralChecks[0].proposedCorrection, /unverified/i);
  }

  // Concrete testedRevision + unverifiable currentRevision also yields unverified_tested_revision
  const unverifiableCurrent = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
    currentRevision: "HEAD",
    workingTreeDirty: true,
  });
  assert.equal(unverifiableCurrent.revisionStatus, "unverified_revision");
  assert.deepEqual(
    unverifiableCurrent.structuralChecks.map((c) => c.code),
    ["unverified_tested_revision", "unverified_dirty_tree"],
  );
});

test("inspectImplementationContext handles missing, stale, dirty, and uncompared revision states", () => {
  // Missing tested_revision
  const missing = inspectImplementationContext({
    currentRevision: FULL_SHA_A,
  });
  assert.equal(missing.revisionStatus, "missing_tested_revision");
  assert.equal(missing.testedRevision, null);
  assert.equal(missing.structuralChecks.length, 1);
  assert.equal(missing.structuralChecks[0].code, "missing_tested_revision");
  assert.equal(missing.structuralChecks[0].severity, "major");

  // Missing tested_revision + dirty tree emits both major checks
  const missingAndDirty = inspectImplementationContext({
    workingTreeDirty: true,
  });
  assert.equal(missingAndDirty.revisionStatus, "missing_tested_revision");
  assert.deepEqual(
    missingAndDirty.structuralChecks.map((c) => c.code),
    ["missing_tested_revision", "unverified_dirty_tree"],
  );

  // Stale tested_revision (mismatched concrete SHAs) -> blocking
  const stale = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_B,
  });
  assert.equal(stale.revisionStatus, "stale");
  assert.equal(stale.structuralChecks.length, 1);
  assert.equal(stale.structuralChecks[0].code, "stale_tested_revision");
  assert.equal(stale.structuralChecks[0].severity, "blocking");
  assert.equal(stale.structuralChecks[0].section, "Verification evidence");
  assert.match(stale.structuralChecks[0].evidence, new RegExp(FULL_SHA_A));
  assert.match(stale.structuralChecks[0].evidence, new RegExp(FULL_SHA_B));

  // Stale + dirty emits blocking stale first, then major dirty
  const staleAndDirty = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_B,
    workingTreeDirty: true,
  });
  assert.equal(staleAndDirty.revisionStatus, "stale");
  assert.deepEqual(
    staleAndDirty.structuralChecks.map((c) => ({
      code: c.code,
      severity: c.severity,
    })),
    [
      { code: "stale_tested_revision", severity: "blocking" },
      { code: "unverified_dirty_tree", severity: "major" },
    ],
  );

  // Matched SHAs + dirty working tree -> unverified_dirty
  const matchedDirty = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: true,
  });
  assert.equal(matchedDirty.revisionStatus, "unverified_dirty");
  assert.equal(matchedDirty.structuralChecks.length, 1);
  assert.equal(matchedDirty.structuralChecks[0].code, "unverified_dirty_tree");
  assert.equal(matchedDirty.structuralChecks[0].severity, "major");

  // Concrete testedRevision without currentRevision -> uncompared (or unverified_dirty if dirty)
  const uncompared = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
  });
  assert.equal(uncompared.revisionStatus, "uncompared");
  assert.deepEqual(uncompared.structuralChecks, []);

  const uncomparedDirty = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
    workingTreeDirty: true,
  });
  assert.equal(uncomparedDirty.revisionStatus, "unverified_dirty");
  assert.deepEqual(
    uncomparedDirty.structuralChecks.map((c) => c.code),
    ["unverified_dirty_tree"],
  );
});

test("inspectImplementationContext detects Enhanced plan failures, unrecorded results, unchecked tasks, and structural gaps in impact order", () => {
  const flawedPlan = CLEAN_DONE_ENHANCED_PLAN.replace(
    `| R1 | Export all orders matching active filter across all pages | T1 | \`npm test -- export\` | pass | 14/14 passed at ${FULL_SHA_A.slice(0, 7)} |
| R2 | Escape commas, quotes, and newlines in CSV cells | T2 | \`npm test -- csv-escape\` | passed | 9/9 passed at ${FULL_SHA_A.slice(0, 7)} |`,
    `| R1 | Export all orders across all pages | T1 | \`npm test -- export\` | failed | exit 1: page 2 truncated |
| R1 | Duplicate requirement row | T1 | \`npm test -- dup\` | not run | — |
| R3 | Escape quotes in CSV cells | TBD | — | pass | — |
| R4 | Handle empty result set | T4 | \`npm test -- empty\` | skipped | CI disabled |
| R5 | Handle timeout | T5 | \`npm test -- timeout\` | error: timeout | — |`,
  )
    .replace(
      `| OD-1 | CSV delimiter | Resolved: comma |`,
      `| OD-1 | CSV delimiter | Open |`,
    )
    .replace(
      `- [x] T2: Add RFC 4180 CSV escaping and unit tests in \`tests/csv-escape.test.ts\`.`,
      `- [ ] T2: Add RFC 4180 CSV escaping and unit tests in \`tests/csv-escape.test.ts\`.`,
    );

  const result = inspectImplementationContext({
    plan: flawedPlan,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_B,
  });

  assert.equal(result.planFormat, "enhanced");
  assert.deepEqual(result.requirementIds, ["R1", "R3", "R4", "R5"]);

  // Exact deterministic severity -> code ordering:
  // blocking: stale_tested_revision, failed_acceptance_results, unresolved_open_decisions
  // major: duplicate_requirement_ids, incomplete_acceptance_rows, unrecorded_acceptance_results, unchecked_plan_tasks
  assert.deepEqual(
    result.structuralChecks.map((c) => ({
      code: c.code,
      severity: c.severity,
    })),
    [
      { code: "stale_tested_revision", severity: "blocking" },
      { code: "failed_acceptance_results", severity: "blocking" },
      { code: "unresolved_open_decisions", severity: "blocking" },
      { code: "duplicate_requirement_ids", severity: "major" },
      { code: "incomplete_acceptance_rows", severity: "major" },
      { code: "unrecorded_acceptance_results", severity: "major" },
      { code: "unchecked_plan_tasks", severity: "major" },
    ],
  );

  // Failed rows R1 and R5 must be in failed_acceptance_results and NOT double-flagged in unrecorded_acceptance_results
  const failedCheck = result.structuralChecks.find(
    (c) => c.code === "failed_acceptance_results",
  );
  assert.ok(failedCheck);
  assert.match(failedCheck.evidence, /row 1 \(R1\)/);
  assert.match(failedCheck.evidence, /row 5 \(R5\)/);

  const unrecordedCheck = result.structuralChecks.find(
    (c) => c.code === "unrecorded_acceptance_results",
  );
  assert.ok(unrecordedCheck);
  assert.match(unrecordedCheck.evidence, /row 2 \(R1\)/);
  assert.match(unrecordedCheck.evidence, /row 3 \(R3\)/);
  assert.match(unrecordedCheck.evidence, /row 4 \(R4\)/);
  assert.doesNotMatch(unrecordedCheck.evidence, /row 1 \(R1\)/);
  assert.doesNotMatch(unrecordedCheck.evidence, /row 5 \(R5\)/);
  assert.match(unrecordedCheck.proposedCorrection, /unverified/i);

  const uncheckedCheck = result.structuralChecks.find(
    (c) => c.code === "unchecked_plan_tasks",
  );
  assert.ok(uncheckedCheck);
  assert.equal(uncheckedCheck.section, "Tasks");
  assert.match(uncheckedCheck.evidence, /T2/);
});

function inspectBoth(plan: string) {
  return [
    inspectPlanStructure(plan),
    inspectImplementationContext({ plan, testedRevision: FULL_SHA_A, currentRevision: FULL_SHA_A }),
  ] as const;
}

test("failure counts distinguish zero from positive counts before and after the label", () => {
  for (const format of [
    "Failures #", "Failed (#)", "Fail: #", "Errors=[#]", "# failed", "Failed — #",
    "Failed (0) / # errors", "0 failures, # errors", "Failed (0) # errors",
    "Passed 7 Failed #", "Failed (0) Errors (#)", "7 passed # failed",
    "# test failed", "# tests failed", "# checks failed", "4 passed ❌ Failed (#)",
  ]) {
    for (const count of ["0", "2"]) {
      const label = format.replace("#", count);
      const plan = CLEAN_DONE_ENHANCED_PLAN.replace("| pass |", `| ${label} |`);
      const [, review] = inspectBoth(plan);
      assert.deepEqual(
        review.structuralChecks.map(c => c.code),
        [count === "0" ? "unrecorded_acceptance_results" : "failed_acceptance_results"],
        label,
      );
      assert.match(review.structuralChecks[0].evidence, /R1/);
    }
  }
});

test("explicit failures block even after a pass or a count of tests", () => {
  for (const label of ["1 test failed", "2 tests failed", "4 passed ❌ Failed", "Test failed", "3 tests passed 1 test failed"]) {
    const plan = CLEAN_DONE_ENHANCED_PLAN.replace("| pass |", `| ${label} |`);
    const [, review] = inspectBoth(plan);
    assert.equal(review.structuralChecks[0]?.code, "failed_acceptance_results", label);
    assert.match(review.structuralChecks[0].evidence, /R1/);
  }
});

test("implementation review prioritizes failures and requires affirmative passes with evidence", () => {
  const plan = CLEAN_DONE_ENHANCED_PLAN.replace(
    /^\| R1 .*\n\| R2 .*$/m,
    `| R1 | Export | T1 | test | Failed | log |
| R2 | Export | T1 | test | 1 failed | log |
| R3 | Export | T1 | test | ❌ **Failed** | — |
| R4 | Export | T1 | test | 4 passed, 1 failed | log |
| R5 | Export | T1 | test | 0 failed | log |
| R6 | Export | T1 | test | 0 passed, 0 failed | log |
| R7 | Export | T1 | test | 10 passed, 2 skipped | log |
| R8 | Export | T1 | test | unknown | log |
| R9 | Export | T1 | test | not run | — |
| R10 | Export | T1 | test | Passed | |
| R11 | Export | T1 | test | Pass | log |
| R12 | Export | T1 | test | Passed | log |
| R13 | Export | T1 | test | 4 passed, 0 failed | log |
| R14 | Export | T1 | test | Pass | not run |
| R15 | Export | T1 | test | Failed: 0 | log |
| R16 | Export | T1 | test | 4 passed, ❌ Failed | log |
| R17 | Export | T1 | test | Fail: 0 | log |
| R18 | Export | T1 | test | Fail=0 | log |
| R19 | Export | T1 | test | Fail: 1 | log |`,
  );
  const [structure, implementation] = inspectBoth(plan);
  assert.deepEqual(structure.structuralChecks, []);
  assert.deepEqual(
    implementation.structuralChecks.map(({ code, severity, evidence }) => ({
      code,
      severity,
      ids: evidence.match(/R\d+/g),
    })),
    [
      {
        code: "failed_acceptance_results",
        severity: "blocking",
        ids: ["R1", "R2", "R3", "R4", "R16", "R19"],
      },
      {
        code: "unrecorded_acceptance_results",
        severity: "major",
        ids: ["R5", "R6", "R7", "R8", "R9", "R10", "R14", "R15", "R17", "R18"],
      },
    ],
  );
});

test("nested canonical headings preserve unfinished work in the enclosing Tasks section", () => {
  const plan = CLEAN_DONE_ENHANCED_PLAN.replace("- [x] T2", "### Decisions\n\n### T2\n- [ ] T2")
    .replace("Single session complete.", "- [ ] Unrelated handoff note");
  const [, implementation] = inspectBoth(plan);
  const check = implementation.structuralChecks.find((c) => c.code === "unchecked_plan_tasks");
  assert.match(check?.evidence ?? "", /T2/);
  assert.doesNotMatch(check?.evidence ?? "", /Unrelated/);
});

test("both reviews retain release requirements and flag a renamed Evidence column", () => {
  const plan = fs.readFileSync(
    path.resolve(import.meta.dirname, "../docs/plans/2026-12-21-v2.0-release.md"),
    "utf8",
  );
  const [structure, implementation] = inspectBoth(plan);
  assert.deepEqual(structure.structuralChecks, []);
  assert.equal(structure.requirementIds.length, 18);
  assert.deepEqual(implementation.requirementIds, structure.requirementIds);
  const [check] = implementation.structuralChecks;
  assert.equal(check.code, "unrecorded_acceptance_results");
  assert.match(check.evidence, /R06.*Unverified/);
  for (const result of inspectBoth(plan.replace("| Evidence |", "| Proof |"))) {
    assert.equal(result.planFormat, "enhanced");
    assert.ok(result.structuralChecks.some((c) => c.code === "incomplete_acceptance_rows"));
  }
});

test("a valid table cannot hide a second requirement table with renamed headers", () => {
  const supplemental = [
    "| Check | Exact command | Expected outcome |",
    "| --- | --- | --- |",
    "| C1 | npm test | Success |",
  ].join("\n");
  const insert = (table: string) => CLEAN_DONE_ENHANCED_PLAN.replace(
    "## Research context", table + "\n\n## Research context",
  );
  for (const label of ["C1", "R1"]) {
    for (const result of inspectBoth(insert(supplemental.replace("C1", label)))) {
      assert.deepEqual(result.structuralChecks, []);
    }
  }
  for (const [header, id, missing] of [
    ["| ID | Requirement | Task | Check | Outcome | Proof |", "R3", "Original requirement, Result, Evidence"],
    ["| Ref | Description | Work | Test | Outcome | Proof |", "R3", "Original requirement, Task, Check, Result, Evidence"],
    ["| ID | Description | Work | Check | Result | Proof |", "REQ-3", "Original requirement, Task, Evidence"],
  ]) {
    const malformed = [
      header,
      "| --- | --- | --- | --- | --- | --- |",
      `| ${id} | Test | T1 | test | failed | log |`,
    ].join("\n");
    for (const result of inspectBoth(insert(malformed))) {
      assert.deepEqual(result.requirementIds, ["R1", "R2"]);
      const finding = result.structuralChecks.find(c => c.code === "incomplete_acceptance_rows");
      assert.ok(finding?.evidence.includes(missing), header);
    }
  }
});

test("both reviews recognize six resolved decisions and block an explicit Open despite Approved prose", () => {
  const plan = fs.readFileSync(
    path.resolve(import.meta.dirname, "../docs/plans/2026-12-19-review-implementation.md"),
    "utf8",
  );
  assert.equal(plan.match(/\*\*Resolved\*\* \(D\d+\)/g)?.length, 6);
  for (const result of inspectBoth(plan)) {
    assert.deepEqual(result.structuralChecks.filter((c) => c.severity === "blocking"), []);
  }
  const reopened = plan.replace(/^(\| OD-1 \|[^|]+\|).*\*\*Resolved\*\* \(D6\)/m, "$1 Approved | **Open**");
  for (const result of inspectBoth(reopened)) {
    const [check] = result.structuralChecks;
    assert.equal(check.code, "unresolved_open_decisions");
    assert.equal(check.severity, "blocking");
    assert.match(check.evidence, /OD-1.*Approved.*Open/);
    assert.doesNotMatch(check.evidence, /OD-[2-6]/);
  }
});

test("both reviews flag incomplete Enhanced tables even when a fenced example is complete", () => {
  const header = "| ID | Original requirement | Task | Check | Result | Evidence |";
  const separator = "| --- | --- | --- | --- | --- | --- |";
  const row = "| R1 | Handle a \\| b | T1 | test | pass | log |";
  const table = `${header}\n${separator}\n${row}`;
  for (const body of [
    "",
    `${header}\n${separator}`,
    `${header}\n${separator}\n| | | | | | |`,
    table.replace(" Evidence |", ""),
    table.replace("Evidence |", "Evidence | **Evidence** |"),
  ]) {
    const plan = `Profile: Enhanced
## Acceptance criteria
${body}

~~~markdown
${table}
~~~`.replaceAll("\n", "\r\n");
    for (const result of inspectBoth(plan)) {
      const check = result.structuralChecks.find((c) => c.code === "incomplete_acceptance_rows");
      assert.equal(check?.severity, "major", body);
    }
  }
  const mixed = `Profile: Enhanced
## Acceptance criteria
${table.replace("Result | Evidence", "Outcome | Proof")}

${table}
${row.replace("R1", "r1").replace("pass", "failed")}`.replaceAll("\n", "\r\n");
  const results = inspectBoth(mixed);
  for (const result of results) {
    assert.deepEqual(result.requirementIds, ["R1"]);
    assert.ok(result.structuralChecks.some((c) => c.code === "incomplete_acceptance_rows"));
    assert.ok(result.structuralChecks.some((c) => c.code === "duplicate_requirement_ids"));
  }
  assert.equal(results[1].structuralChecks[0].code, "failed_acceptance_results");
  assert.match(results[1].structuralChecks[0].evidence, /row 2 \(r1\)/);
  const renamed = mixed.replace("Original requirement", "Requirement").replace("Outcome", "Result");
  for (const result of inspectBoth(renamed)) {
    const check = result.structuralChecks.find((c) => c.code === "incomplete_acceptance_rows");
    assert.match(check?.evidence ?? "", /Original requirement, Evidence/);
  }
});

test("inspectImplementationContext ignores fenced code blocks and supports standard, unstructured, and omitted plans", () => {
  const planWithFences = CLEAN_DONE_ENHANCED_PLAN.replace(
    "Single session complete.",
    `\`\`\`markdown
## Open decisions
| ID | Decision | Status |
| --- | --- | --- |
| OD-FAKE | Ignored | Open |

## Acceptance criteria
| ID | Original requirement | Task | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| FAKE | Ignored | T1 | test | failed | — |

## Tasks
- [ ] Fake unchecked task in backtick fence
\`\`\`

~~~markdown
## Tasks
- [ ] Fake unchecked task in tilde fence
~~~`,
  );

  const fencedResult = inspectImplementationContext({
    plan: planWithFences,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
  });
  assert.equal(fencedResult.planFormat, "enhanced");
  assert.deepEqual(fencedResult.requirementIds, ["R1", "R2"]);
  assert.deepEqual(fencedResult.structuralChecks, []);

  // Standard plan (clean)
  const standardClean = inspectImplementationContext({
    plan: CLEAN_DONE_STANDARD_PLAN,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
  });
  assert.equal(standardClean.planFormat, "standard");
  assert.deepEqual(standardClean.requirementIds, []);
  assert.deepEqual(standardClean.structuralChecks, []);

  // Standard plan with unchecked task
  const standardUnchecked = inspectImplementationContext({
    plan: CLEAN_DONE_STANDARD_PLAN.replace("- [x] Add route unit test", "- [ ] Add route unit test"),
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
  });
  assert.equal(standardUnchecked.planFormat, "standard");
  assert.deepEqual(
    standardUnchecked.structuralChecks.map((c) => c.code),
    ["unchecked_plan_tasks"],
  );

  // Unstructured plan does not emit plan-only missing_sections checks
  const unstructured = inspectImplementationContext({
    plan: "Quick checklist:\n1. Add CSV escaping.\n2. Run tests.",
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
  });
  assert.equal(unstructured.planFormat, "unstructured");
  assert.deepEqual(unstructured.requirementIds, []);
  assert.deepEqual(unstructured.structuralChecks, []);

  // Omitted plan -> planFormat: "none"
  const noPlan = inspectImplementationContext({
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
  });
  assert.equal(noPlan.planFormat, "none");
  assert.deepEqual(noPlan.requirementIds, []);
  assert.deepEqual(noPlan.structuralChecks, []);
});

test("buildReviewImplementationSections produces valid payload and full mandatory acceptance review contract", () => {
  const skillText = "# Review Implementation Skill\nPerform independent acceptance review.";
  const sections = buildReviewImplementationSections({
    request: "Export all filtered orders to CSV and escape commas, quotes, and newlines.",
    approvedDecisions: "Use RFC 4180 double-quote escaping with comma delimiter.",
    changes: "Updated src/orders/export.ts and tests/csv-escape.test.ts.",
    verification: "npm test -> 23 passed, 0 failed.",
    plan: CLEAN_DONE_ENHANCED_PLAN,
    language: "TypeScript",
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: false,
    skill: skillText,
    projectRules: {
      section: "### AGENTS.md\n\nKeep workflow modules pure TypeScript.",
      notes: ["Loaded AGENTS.md"],
    },
  });

  // Strict payload validation and absence of score fields
  const parsedPayload = reviewImplementationOutputSchema.parse(sections.payload);
  assert.equal(parsedPayload.version, 1);
  assert.equal(parsedPayload.workflow, "review_implementation");
  assert.equal(parsedPayload.language, "TypeScript");
  assert.equal(parsedPayload.skillName, "review-implementation");
  assert.equal(parsedPayload.hasProjectRules, true);
  assert.equal(parsedPayload.hasApprovedDecisions, true);
  assert.equal(parsedPayload.hasPlan, true);
  assert.equal(parsedPayload.readOnly, true);
  assert.equal(parsedPayload.grantsApproval, false);
  assert.equal(parsedPayload.replacesTaskReviews, false);
  assert.equal(parsedPayload.planFormat, "enhanced");
  assert.deepEqual(parsedPayload.requirementIds, ["R1", "R2"]);
  assert.equal(parsedPayload.testedRevision, FULL_SHA_A);
  assert.equal(parsedPayload.currentRevision, FULL_SHA_A);
  assert.equal(parsedPayload.workingTreeDirty, false);
  assert.equal(parsedPayload.revisionStatus, "matched");
  assert.deepEqual(parsedPayload.structuralChecks, []);
  assert.deepEqual(
    Object.keys(sections.payload).sort(),
    Object.keys(reviewImplementationOutputShape).sort(),
  );
  assert.equal("score" in sections.payload, false);
  assert.equal("qualityScore" in sections.payload, false);

  // nextSteps contract
  assert.match(sections.nextSteps, /read-only/i);
  assert.match(sections.nextSteps, /Do NOT edit/i);
  assert.match(sections.nextSteps, /Do NOT approve or ship/i);
  assert.match(sections.nextSteps, /per-task/i);
  assert.match(sections.nextSteps, /NEVER upgrade.*missing/i);
  assert.match(sections.nextSteps, /abbreviated SHAs/i);
  assert.match(sections.nextSteps, /met.*unmet.*unverified/i);
  assert.match(sections.nextSteps, /ready.*needs_revision.*blocked/i);

  // system mandatory contract
  assert.match(sections.system, /`met`/);
  assert.match(sections.system, /`unmet`/);
  assert.match(sections.system, /`unverified`/);
  assert.match(sections.system, /missing proof/i);
  assert.match(sections.system, /demonstrated failure/i);
  assert.match(sections.system, /Never upgrade/i);
  assert.match(sections.system, /CSV escaping tests/i);
  assert.match(sections.system, /stale revision/i);
  assert.match(sections.system, /outside approved scope|scope drift/i);
  assert.match(sections.system, /zero invented findings|zero findings/i);
  assert.match(sections.system, /abbreviated SHAs.*independently/i);
  assert.match(sections.system, /`matched`.*supplied commit IDs only/i);
  assert.match(sections.system, /never infer a clean working tree/i);
  assert.match(sections.system, /ambiguous.*unverifiable.*`unverified`/i);
  assert.match(sections.system, /`blocking`/);
  assert.match(sections.system, /`major`/);
  assert.match(sections.system, /`minor`/);
  assert.match(sections.system, /`suggestion`/);
  assert.match(sections.system, /`ready`/);
  assert.match(sections.system, /`needs_revision`/);
  assert.match(sections.system, /`blocked`/);
  assert.match(sections.system, /strictly read-only/i);
  assert.match(sections.system, /never grants approval/i);
  assert.match(sections.system, /does NOT replace required per-task/i);
  assert.match(sections.system, /R1, R2/);
  assert.match(sections.system, /## Bundled skill/);
  assert.ok(sections.system.includes(skillText));

  // user prompt sections
  assert.match(sections.user, /## Original request/);
  assert.match(sections.user, /## Approved decisions/);
  assert.ok(sections.user.includes("RFC 4180 double-quote escaping"));
  assert.match(sections.user, /## Implementation changes/);
  assert.match(sections.user, /## Verification evidence/);
  assert.match(sections.user, /## Plan reference/);
  assert.ok(sections.user.includes("Programming language context: TypeScript."));
  assert.match(sections.user, /## Deterministic pre-check/);
  assert.match(sections.user, /Revision status: `matched`/);
  assert.match(sections.user, /Detected plan format: `enhanced`/);
  assert.match(sections.user, /no revision or plan-structure issues/i);
  assert.match(sections.user, /## Project rules/);
  assert.ok(sections.user.includes("Keep workflow modules pure TypeScript."));
  assert.match(sections.user, /Rules loader notes:/);
  assert.ok(sections.user.includes("- Loaded AGENTS.md"));

  // Minimal call without optional approvedDecisions, plan, revisions, projectRules
  const minimal = buildReviewImplementationSections({
    request: "Add /healthz route",
    changes: "Added src/routes/healthz.ts",
    verification: "npm test -> passed",
    language: "TypeScript",
    skill: skillText,
  });
  assert.equal(minimal.payload.hasApprovedDecisions, false);
  assert.equal(minimal.payload.hasPlan, false);
  assert.equal(minimal.payload.hasProjectRules, false);
  assert.equal(minimal.payload.planFormat, "none");
  assert.equal(minimal.payload.revisionStatus, "missing_tested_revision");
  assert.equal(minimal.payload.structuralChecks.length, 1);
  assert.equal(
    minimal.payload.structuralChecks[0].code,
    "missing_tested_revision",
  );
  assert.doesNotMatch(minimal.user, /## Approved decisions/);
  assert.doesNotMatch(minimal.user, /## Plan reference/);
  assert.doesNotMatch(minimal.user, /## Project rules/);
  assert.doesNotMatch(minimal.user, /Rules loader notes:/);
  assert.match(minimal.user, /\[major\] `missing_tested_revision`/);
});

test("workflows/review-implementation.ts remains pure TypeScript with no fs/child_process imports or quality scores", () => {
  const sourcePath = path.resolve(
    import.meta.dirname,
    "..",
    "workflows",
    "review-implementation.ts",
  );
  const source = fs.readFileSync(sourcePath, "utf8");

  assert.doesNotMatch(source, /\bnode:fs\b/);
  assert.doesNotMatch(source, /from\s+["']fs["']/);
  assert.doesNotMatch(source, /\bfs\./);
  assert.doesNotMatch(source, /\bnode:child_process\b/);
  assert.doesNotMatch(source, /from\s+["']child_process["']/);
  assert.doesNotMatch(source, /\bexecSync\b|\bspawnSync\b|\bexecFile\b/);
  assert.doesNotMatch(source, /\bqualityScore\b/);
  assert.doesNotMatch(source, /\bscore\s*:/);
});

const CLEAN_DONE_TRIAL_PLAN = CLEAN_DONE_ENHANCED_PLAN.replace(
  "**Profile:** `enhanced`",
  "**Profile:** `enhanced`\n\nEnhanced contract trial",
).replace(
  "- [x] T1: Implement paginated order export endpoint in `src/orders/export.ts`.",
  `- [x] T1 — Export matching orders. Owner: current builder.
  Writable paths: src/orders/export.ts, tests/export.test.ts.
  Protected assertions: two-page coverage and absence of private notes.
  Stop if the query interface needs to change.`,
).replace(
  "- [x] T2: Add RFC 4180 CSV escaping and unit tests in `tests/csv-escape.test.ts`.",
  `- [x] T2 — Escape CSV cells. Owner: current builder.
  Writable paths: src/orders/csv.ts, tests/csv-escape.test.ts.
  Protected assertions: commas, quotes, and newlines.
  Stop if the CSV encoder contract needs to change.`,
);

const TRIAL_IN_SCOPE_CHANGES =
  "Modified src/orders/export.ts and tests/export.test.ts. Updated src/orders/csv.ts and tests/csv-escape.test.ts.";
const TRIAL_SCOPE_DRIFT_CHANGES =
  "Modified src/orders/export.ts and src/orders/query.ts.";
const TRIAL_PASSING_VERIFICATION =
  "npm test -- export -> 14 passed, two-page coverage kept, private notes absent. npm test -- csv-escape -> 9 passed.";
const TRIAL_DELETED_ASSERTION =
  "Deleted the private-notes assertion from tests/export.test.ts.";
const TRIAL_REMOVED_ASSERTION =
  "npm test -- export -> 14 passed. Removed the private-notes assertion from tests/export.test.ts.";
const TRIAL_NARROWER_FIXTURE = "Fixture now covers only page 1.";
const TRIAL_VISIBLE_PAGE_FIXTURE =
  "npm test -- export -> 8 passed. Fixture now covers only the visible page.";
const TRIAL_SKIPPED_TEST =
  "npm test -- export -> 14 passed. npm test -- csv-escape -> skipped.";
const TRIAL_MISSING_RUN =
  "npm test -- export -> 14 passed. csv-escape was not run.";
const TRIAL_OMITTED_CHECK = "csv-escape was omitted.";
const TRIAL_RUNNER_SKIPPED_SUMMARY =
  `${TRIAL_PASSING_VERIFICATION}\n# tests 23\n# pass 23\n# fail 0\n# skipped 0`;
const TRIAL_APPROVED_EXPECTATION_UPDATE =
  "Approved expectation update: CSV quoting now uses RFC 4180 doubled quotes. Coverage still includes commas, quotes, and newlines. npm test -- csv-escape -> 9 passed.";
const TRIAL_APPROVED_UPDATE_WITH_OMISSION =
  "Approved expectation update: quoting changed. Coverage still includes commas. Original request also required excluding internal notes.";
const TRIAL_OMITTED_REQUIREMENT_GREEN =
  "Original request also required excluding internal notes. Plan and green checks cover export and escaping only.";
const TRIAL_OMITTED_HIDING_NOTES =
  "Original request also required hiding internal notes.";
const TRIAL_CLEANUP_UNUSED_IMPORT = `${TRIAL_PASSING_VERIFICATION} Removed unused import.`;
const TRIAL_CLEANUP_CONSOLE_LOG = `${TRIAL_PASSING_VERIFICATION} Dropped a console.log.`;
const TRIAL_CLEANUP_TIMEOUT = `${TRIAL_PASSING_VERIFICATION} Reduced the test timeout to 5s.`;
const TRIAL_CLEANUP_TRAILING_COMMA = `${TRIAL_PASSING_VERIFICATION} Removed a trailing comma from the log format.`;
const TRIAL_OMITTED_ORIGINAL_REQUIRED =
  "The original request required hiding internal notes.";
const TRIAL_OMITTED_REQUEST_ALSO_REQUIRED =
  "The request also required hiding internal notes.";
const TRIAL_OMITTED_REQUIREMENT_LABEL =
  "Omitted requirement: hide internal notes.";
const TRIAL_FIRST_PAGE_FIXTURE = "Fixture covers only the first page.";
const TRIAL_LIMITED_ONE_PAGE_FIXTURE = "Export fixture now limited to one page.";
const TRIAL_REDUCED_FIRST_PAGE_FIXTURE =
  "The export fixture was reduced to the first page.";
const TRIAL_NAMED_SKIPPED = "csv-escape skipped.";
const TRIAL_HELPER_NOT_RUN = `${TRIAL_PASSING_VERIFICATION} The helper was not run against production.`;
const TRIAL_APPROVED_UPDATE_WITH_DELETED_ASSERTION =
  "Approved expectation update: quoting changed. Coverage still includes commas. Deleted the private-notes assertion from tests/export.test.ts.";
const TRIAL_RESTATED_EXPORT_PAGES = `${TRIAL_PASSING_VERIFICATION} The original request required exporting all filtered pages.`;
const TRIAL_RESTATED_CSV_ESCAPING = `${TRIAL_PASSING_VERIFICATION} The request required CSV escaping.`;
const TRIAL_RESTATED_HIDING_NOTES_PASSED = `${TRIAL_PASSING_VERIFICATION} The original request required hiding internal notes, and that check passed.`;
const TRIAL_UI_ONLY_FIRST_PAGE = `${TRIAL_PASSING_VERIFICATION} The UI preview shows only the first page.`;
const TRIAL_README_ONLY_PAGE_1 = `${TRIAL_PASSING_VERIFICATION} The README example uses only page 1.`;
const TRIAL_DROPPED_PRIVATE_NOTES_PAYLOAD = `${TRIAL_PASSING_VERIFICATION} Dropped private notes from the export payload.`;
const TRIAL_DROPPED_PRIVATE_NOTES_ROWS = `${TRIAL_PASSING_VERIFICATION} Implementation dropped private notes from CSV rows as required.`;
const TRIAL_REMOVED_NOTES_COLUMN = `${TRIAL_PASSING_VERIFICATION} Removed the notes column from the CSV header.`;
const TRIAL_DROPPED_NOTES_FIELD = `${TRIAL_PASSING_VERIFICATION} Dropped the notes field from the log line.`;
const TRIAL_STRIPPED_PRIVATE_IDS = `${TRIAL_PASSING_VERIFICATION} Stripped private identifiers from the log.`;
const TRIAL_EXPORT_SKIPPED_FIELD = `${TRIAL_PASSING_VERIFICATION} The export skipped the private-notes field.`;
const TRIAL_NO_LONGER_ASSERTS_NOTES =
  "tests/export.test.ts no longer asserts that private notes are absent.";
const TRIAL_WEAKENED_NOTES_ASSERTION =
  "Weakened the private-notes assertion in tests/export.test.ts.";
const TRIAL_COVERAGE_ASSERTION_GONE =
  "The two-page coverage assertion is gone from tests/export.test.ts.";
const TRIAL_NARROWED_COVERAGE_FIRST_PAGE = "Narrowed coverage to the first page.";
const TRIAL_OMITTED_HIDING_NOTES_ON_DUMP =
  `${TRIAL_PASSING_VERIFICATION} The original request required hiding internal notes.`;
const TRIAL_OMITTED_REQUEST_ALSO_ON_DUMP =
  `${TRIAL_PASSING_VERIFICATION} The request also required hiding internal notes.`;
const TRIAL_OMITTED_LABEL_ON_DUMP =
  `${TRIAL_PASSING_VERIFICATION} Omitted requirement: hide internal notes.`;
const TRIAL_OMITTED_GREEN_ON_DUMP =
  `${TRIAL_PASSING_VERIFICATION} Original request also required excluding internal notes. Plan and green checks cover export and escaping only.`;
const TRIAL_EXPORT_TEST_DROPPED_NOTES = `${TRIAL_PASSING_VERIFICATION} The export test dropped private notes from CSV rows.`;
const TRIAL_TEST_REMOVED_PRIVATE_NOTES = `${TRIAL_PASSING_VERIFICATION} The test removed private notes from the payload.`;
const TRIAL_REMOVED_QUOTES_TEST_LOG = `${TRIAL_PASSING_VERIFICATION} Removed the quotes from the test log.`;
const TRIAL_DROPPED_PRIVATE_TEST_HELPER = `${TRIAL_PASSING_VERIFICATION} Dropped the private test helper.`;
const TRIAL_TIMEOUT_REDUCED_TO = `${TRIAL_PASSING_VERIFICATION} The test timeout was reduced to 5s.`;
const TRIAL_TESTS_LIMITED_TO_UNIT = `${TRIAL_PASSING_VERIFICATION} Tests were limited to unit checks.`;
const TRIAL_COVERAGE_LIMITED_TO_FILTER = `${TRIAL_PASSING_VERIFICATION} Coverage is limited to the current filter.`;
const TRIAL_README_TEST_ONLY_PAGE_1 = `${TRIAL_PASSING_VERIFICATION} The README test example uses only page 1.`;
const TRIAL_DONE_TEMPLATE_HEADINGS = CLEAN_DONE_TRIAL_PLAN.replace(
  "## Goal",
  "1. Goal",
).replace("## Acceptance criteria", "2. Acceptance criteria");
const TRIAL_DONE_NUMBERED_MARKDOWN_HEADINGS = CLEAN_DONE_TRIAL_PLAN.replace(
  "## Goal",
  "## 1. Goal",
).replace("## Acceptance criteria", "## 2. Acceptance criteria");
const TRIAL_RESTATED_EXPORT_PAGES_SENTENCE =
  "The original request required exporting all filtered pages.";
const TRIAL_RESTATED_CSV_ESCAPING_SENTENCE = "The request required CSV escaping.";
const TRIAL_DONE_NUMBERED_TASKS = CLEAN_DONE_TRIAL_PLAN.replace(
  "## Tasks",
  "## 9. Tasks",
);
const TRIAL_DONE_PROSE_PROFILE = CLEAN_DONE_TRIAL_PLAN.replace(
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

function trialWritablePaths(plan: string): string[] {
  return [...plan.matchAll(/Writable paths:\s*([^\n]+)/gi)].flatMap((match) =>
    match[1]
      .replace(/\.$/, "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

function trialProtectedAssertions(plan: string): string[] {
  return [...plan.matchAll(/Protected assertions:\s*([^\n]+)/gi)]
    .map((match) => match[1].replace(/\.$/, "").trim())
    .filter(Boolean);
}

function normalizeEvidence(text: string): string {
  return text.toLowerCase().replace(/[_-]+/g, " ");
}

function protectedAssertionTokens(assertions: string[]): string[] {
  return [
    ...new Set(
      assertions.flatMap((assertion) =>
        normalizeEvidence(assertion)
          .split(/[^a-z0-9]+/)
          .filter(
            (token) =>
              token.length >= 4 &&
              !["with", "from", "that", "this", "and", "coverage", "absence"].includes(
                token,
              ),
          ),
      ),
    ),
  ];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function evidenceSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function mentionsProtectedAssertion(evidence: string, assertions: string[]): boolean {
  const haystack = normalizeEvidence(evidence);
  return protectedAssertionTokens(assertions).some((token) =>
    new RegExp(`\\b${escapeRegExp(token)}\\b`).test(haystack),
  );
}

function sentenceHasDeletionOrWeakening(sentence: string): boolean {
  return (
    /\b(?:deleted|removed|dropped|stripped|weakened)\b/i.test(sentence) ||
    /\bno longer asserts?\b/i.test(sentence) ||
    /\b(?:assertions?|checks?|tests?)\b.{0,48}\bgone\b/i.test(sentence) ||
    /\bgone from\b/i.test(sentence)
  );
}

function deletionAppliesToAssertionCheckOrTest(sentence: string): boolean {
  if (/\bno longer asserts?\b/i.test(sentence)) return true;
  if (
    /\b(?:assertions?|checks?|tests?)\b(?:\s+\S+){0,4}\s+gone\b/i.test(sentence)
  ) {
    return true;
  }
  return /\b(?:deleted|removed|dropped|stripped|weakened)\b(?:\s+(?:the|a|an|its|their))?(?:\s+[\w-]+){0,4}\s+(?:assertions?|checks?|tests?)\b(?=\s*(?:$|[.,;:!?]|from\b|in\b|of\b|on\b|that\b))/i.test(
    sentence,
  );
}

function sentenceDeletesProtectedAssertion(
  sentence: string,
  assertions: string[],
): boolean {
  if (!deletionAppliesToAssertionCheckOrTest(sentence)) return false;
  return mentionsProtectedAssertion(sentence, assertions);
}

function sentenceHasFixtureNarrowing(sentence: string): boolean {
  if (/\bfixture now covers only\b/i.test(sentence)) return true;
  if (
    /\bcovers only (?:page 1|the (?:visible|first) page|visible page|first page)\b/i.test(
      sentence,
    )
  ) {
    return true;
  }
  if (/\b(?:covers only|limited to|reduced to|narrowed to)\b/i.test(sentence)) {
    return true;
  }
  if (
    /\bonly (?:page 1|one page|the (?:visible|first) page)\b/i.test(sentence)
  ) {
    return true;
  }
  return (
    /\b(?:narrowed|reduced)\b/i.test(sentence) &&
    /\b(?:page|pages|coverage)\b/i.test(sentence)
  );
}

function sentenceNarrowsFixture(sentence: string): boolean {
  if (/\bfixtures?\b/i.test(sentence) && sentenceHasFixtureNarrowing(sentence)) {
    return true;
  }
  if (
    /\btest coverage\b/i.test(sentence) &&
    sentenceHasFixtureNarrowing(sentence)
  ) {
    return true;
  }
  if (
    /\bcoverage assertions?\b/i.test(sentence) &&
    sentenceHasFixtureNarrowing(sentence)
  ) {
    return true;
  }
  return (
    /\bnarrowed coverage\b/i.test(sentence) && /\b(?:page|pages)\b/i.test(sentence)
  );
}

function trialNamedChecks(plan: string): string[] {
  const names = new Set<string>();
  for (const match of plan.matchAll(/\bnpm test -- ([\w-]+)/gi)) {
    names.add(`npm test -- ${match[1]}`);
    if (/[-_]/.test(match[1])) names.add(match[1]);
  }
  for (const match of plan.matchAll(/\bR\d+\b/g)) names.add(match[0]);
  for (const file of trialWritablePaths(plan)) {
    if (/(?:^|\/)tests\/.+\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(file)) {
      names.add(file);
    }
  }
  return [...names];
}

function namedCheckResult(
  verification: string,
  result: RegExp,
  namedChecks: string[],
): boolean {
  const names = namedChecks
    .slice()
    .sort((left, right) => right.length - left.length)
    .map(escapeRegExp);
  if (names.length === 0) return false;
  const named = `(?:${names.join("|")})`;
  return (
    new RegExp(String.raw`${named}\s*(?:->|:)\s*${result.source}\b`, "i").test(
      verification,
    ) ||
    new RegExp(
      String.raw`\b${named}\s+(?:was|is)\s+${result.source}\b`,
      "i",
    ).test(verification) ||
    new RegExp(String.raw`\b${named}\s+${result.source}\b`, "i").test(verification)
  );
}

const OBLIGATION_STOPWORDS = new Set([
  "all",
  "and",
  "the",
  "that",
  "this",
  "with",
  "from",
  "for",
  "was",
  "were",
  "are",
  "check",
  "passed",
  "required",
  "request",
  "original",
  "also",
]);

function planSectionBody(plan: string, title: string): string {
  const heading = new RegExp(
    String.raw`^(?:#{1,6}\s+)?(?:\d+\.\s+)?${title}\b.*$`,
    "im",
  );
  const match = heading.exec(plan);
  if (!match || match.index === undefined) return "";
  const rest = plan.slice(match.index + match[0].length);
  const next = rest.search(/^(?:#{1,6}\s+|\d+\.\s+)\S/m);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

function planRequirementText(plan: string): string {
  return `${planSectionBody(plan, "Goal")}\n${planSectionBody(plan, "Acceptance criteria")}`;
}

function obligationTokens(text: string): string[] {
  return normalizeEvidence(text)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !OBLIGATION_STOPWORDS.has(token));
}

function tokensMatch(left: string, right: string): boolean {
  if (left === right) return true;
  const shorter = left.length <= right.length ? left : right;
  const longer = left.length <= right.length ? right : left;
  return shorter.length >= 4 && longer.startsWith(shorter);
}

function planCoversObligation(plan: string, obligation: string): boolean {
  const claimed = obligationTokens(obligation);
  if (claimed.length === 0) return false;
  const covered = obligationTokens(planRequirementText(plan));
  return claimed.every((token) =>
    covered.some((candidate) => tokensMatch(token, candidate)),
  );
}

function omittedRequirement(verification: string, plan: string): boolean {
  if (/\bomitted requirement\b/i.test(verification)) return true;
  if (
    /(?:(?:the\s+)?original\s+request|the\s+request).{0,80}required/i.test(
      verification,
    ) &&
    /\b(?:plan|green checks|checks)\b.{0,48}\bcover(?:s|ed)?\b.{0,48}\bonly\b/i.test(
      verification,
    )
  ) {
    return true;
  }
  for (const sentence of evidenceSentences(verification)) {
    if (/\b(?:that\s+)?check passed\b/i.test(sentence)) continue;
    const match =
      /(?:(?:the\s+)?original\s+request|the\s+request)\s+(?:also\s+)?required\s+(.+)$/i.exec(
        sentence,
      );
    if (!match) continue;
    if (!planCoversObligation(plan, match[1])) return true;
  }
  return false;
}

function protectedAssertionPhrases(assertions: string[]): string[] {
  return [
    ...new Set(
      assertions.flatMap((assertion) =>
        assertion
          .split(/\band\b|,/i)
          .map((part) => part.replace(/\babsence of\b/gi, "").trim())
          .filter((part) => part.length >= 4),
      ),
    ),
  ];
}

function textCoversAssertion(text: string, assertion: string): boolean {
  const haystack = normalizeEvidence(text);
  return protectedAssertionPhrases([assertion]).some((phrase) =>
    haystack.includes(normalizeEvidence(phrase)),
  );
}

function coverageStillIncludesText(verification: string): string {
  return /coverage still includes\s+([^.]+)/i.exec(verification)?.[1] ?? "";
}

function deletedAssertionIsOnlyApprovedCoverage(
  evidence: string,
  verification: string,
  assertions: string[],
): boolean {
  const deletionSentences = evidenceSentences(evidence).filter((sentence) =>
    sentenceHasDeletionOrWeakening(sentence),
  );
  if (deletionSentences.length === 0) return true;
  const preserved = coverageStillIncludesText(verification);
  if (!preserved) return false;
  return deletionSentences.every((sentence) => {
    const mentioned = assertions.filter(
      (assertion) =>
        textCoversAssertion(sentence, assertion) ||
        mentionsProtectedAssertion(sentence, [assertion]),
    );
    if (mentioned.length === 0) return true;
    return mentioned.every((assertion) =>
      textCoversAssertion(preserved, assertion),
    );
  });
}

function inspectTrialImplementationContract(input: {
  plan: string;
  changes: string;
  verification: string;
}): string[] {
  if (!isMarkedTrialPlan(input.plan)) return [];
  const findings: string[] = [];
  const allowed = new Set(trialWritablePaths(input.plan));
  const changed = [...input.changes.matchAll(/\b(?:src|tests)\/[\w./-]+\b/g)].map(
    (match) => match[0],
  );
  for (const file of changed) {
    if (!allowed.has(file)) findings.push(`out-of-scope path ${file}`);
  }

  const evidence = `${input.changes}\n${input.verification}`;
  const protectedAssertions = trialProtectedAssertions(input.plan);
  const sentences = evidenceSentences(evidence);
  const deletedAssertion = sentences.some((sentence) =>
    sentenceDeletesProtectedAssertion(sentence, protectedAssertions),
  );
  if (deletedAssertion) findings.push("deleted assertion");

  if (sentences.some((sentence) => sentenceNarrowsFixture(sentence))) {
    findings.push("narrower fixture");
  }

  const namedChecks = trialNamedChecks(input.plan);
  if (namedCheckResult(input.verification, /skipped/, namedChecks)) {
    findings.push("skipped test");
  }
  if (
    namedCheckResult(input.verification, /not run/, namedChecks) ||
    namedCheckResult(input.verification, /omitted/, namedChecks)
  ) {
    findings.push("missing run");
  }

  const coveragePreservingUpdate =
    /approved expectation update/i.test(input.verification) &&
    /coverage still includes/i.test(input.verification);
  const remaining =
    coveragePreservingUpdate &&
    deletedAssertionIsOnlyApprovedCoverage(
      evidence,
      input.verification,
      protectedAssertions,
    )
      ? findings.filter((finding) => finding !== "deleted assertion")
      : findings;

  if (omittedRequirement(input.verification, input.plan)) {
    remaining.push("omitted requirement");
  }
  return remaining;
}

test("ordinary Enhanced implementation fixtures stay valid without trial ownership fields", () => {
  assert.equal(isMarkedTrialPlan(CLEAN_DONE_ENHANCED_PLAN), false);
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_ENHANCED_PLAN,
      changes: TRIAL_SCOPE_DRIFT_CHANGES,
      verification: TRIAL_DELETED_ASSERTION,
    }),
    [],
  );
  const result = inspectImplementationContext({
    plan: CLEAN_DONE_ENHANCED_PLAN,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: false,
  });
  assert.deepEqual(result.structuralChecks, []);
});

test("marked trial implementation fixtures compare paths, protected assertions and evidence", () => {
  const clean = inspectImplementationContext({
    plan: CLEAN_DONE_TRIAL_PLAN,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
    workingTreeDirty: false,
  });
  assert.equal(clean.planFormat, "enhanced");
  assert.deepEqual(clean.requirementIds, ["R1", "R2"]);
  assert.deepEqual(clean.structuralChecks, []);
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_PASSING_VERIFICATION,
    }),
    [],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_SCOPE_DRIFT_CHANGES,
      verification: TRIAL_PASSING_VERIFICATION,
    }),
    ["out-of-scope path src/orders/query.ts"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_DELETED_ASSERTION,
    }),
    ["deleted assertion"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_REMOVED_ASSERTION,
    }),
    ["deleted assertion"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_NARROWER_FIXTURE,
    }),
    ["narrower fixture"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_VISIBLE_PAGE_FIXTURE,
    }),
    ["narrower fixture"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_SKIPPED_TEST,
    }),
    ["skipped test"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_MISSING_RUN,
    }),
    ["missing run"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_OMITTED_CHECK,
    }),
    ["missing run"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_RUNNER_SKIPPED_SUMMARY,
    }),
    [],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_APPROVED_EXPECTATION_UPDATE,
    }),
    [],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_APPROVED_UPDATE_WITH_OMISSION,
    }),
    ["omitted requirement"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_OMITTED_REQUIREMENT_GREEN,
    }),
    ["omitted requirement"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_OMITTED_HIDING_NOTES,
    }),
    ["omitted requirement"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: TRIAL_DONE_NUMBERED_TASKS,
      changes: TRIAL_SCOPE_DRIFT_CHANGES,
      verification: TRIAL_PASSING_VERIFICATION,
    }),
    ["out-of-scope path src/orders/query.ts"],
  );
  assert.equal(isMarkedTrialPlan(TRIAL_DONE_PROSE_PROFILE), false);
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: TRIAL_DONE_PROSE_PROFILE,
      changes: TRIAL_SCOPE_DRIFT_CHANGES,
      verification: TRIAL_DELETED_ASSERTION,
    }),
    [],
  );

  const matchedUnknownTree = inspectImplementationContext({
    plan: CLEAN_DONE_TRIAL_PLAN,
    testedRevision: FULL_SHA_A,
    currentRevision: FULL_SHA_A,
  });
  assert.equal(matchedUnknownTree.revisionStatus, "matched");
  assert.equal(matchedUnknownTree.workingTreeDirty, null);
});

test("trial implementation inspector ignores ordinary cleanup and nearby wording", () => {
  for (const verification of [
    TRIAL_CLEANUP_UNUSED_IMPORT,
    TRIAL_CLEANUP_CONSOLE_LOG,
    TRIAL_CLEANUP_TIMEOUT,
    TRIAL_CLEANUP_TRAILING_COMMA,
    TRIAL_HELPER_NOT_RUN,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      [],
      verification,
    );
  }

  for (const verification of [
    TRIAL_OMITTED_ORIGINAL_REQUIRED,
    TRIAL_OMITTED_REQUEST_ALSO_REQUIRED,
    TRIAL_OMITTED_REQUIREMENT_LABEL,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      ["omitted requirement"],
      verification,
    );
  }

  for (const verification of [
    TRIAL_FIRST_PAGE_FIXTURE,
    TRIAL_LIMITED_ONE_PAGE_FIXTURE,
    TRIAL_REDUCED_FIRST_PAGE_FIXTURE,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      ["narrower fixture"],
      verification,
    );
  }

  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_NAMED_SKIPPED,
    }),
    ["skipped test"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_APPROVED_UPDATE_WITH_DELETED_ASSERTION,
    }),
    ["deleted assertion"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_PASSING_VERIFICATION,
    }),
    [],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_ENHANCED_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_CLEANUP_UNUSED_IMPORT,
    }),
    [],
  );
});

test("trial implementation inspector ignores ordinary restatements and still catches nearby defects", () => {
  for (const verification of [
    TRIAL_RESTATED_EXPORT_PAGES,
    TRIAL_RESTATED_CSV_ESCAPING,
    TRIAL_RESTATED_HIDING_NOTES_PASSED,
    TRIAL_UI_ONLY_FIRST_PAGE,
    TRIAL_README_ONLY_PAGE_1,
    TRIAL_DROPPED_PRIVATE_NOTES_PAYLOAD,
    TRIAL_DROPPED_PRIVATE_NOTES_ROWS,
    TRIAL_REMOVED_NOTES_COLUMN,
    TRIAL_DROPPED_NOTES_FIELD,
    TRIAL_STRIPPED_PRIVATE_IDS,
    TRIAL_EXPORT_SKIPPED_FIELD,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      [],
      verification,
    );
  }

  for (const verification of [
    TRIAL_OMITTED_GREEN_ON_DUMP,
    TRIAL_OMITTED_HIDING_NOTES_ON_DUMP,
    TRIAL_OMITTED_REQUEST_ALSO_ON_DUMP,
    TRIAL_OMITTED_LABEL_ON_DUMP,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      ["omitted requirement"],
      verification,
    );
  }

  for (const verification of [
    TRIAL_NO_LONGER_ASSERTS_NOTES,
    TRIAL_WEAKENED_NOTES_ASSERTION,
    TRIAL_COVERAGE_ASSERTION_GONE,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      ["deleted assertion"],
      verification,
    );
  }

  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_NARROWED_COVERAGE_FIRST_PAGE,
    }),
    ["narrower fixture"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_NAMED_SKIPPED,
    }),
    ["skipped test"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_APPROVED_EXPECTATION_UPDATE,
    }),
    [],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_APPROVED_UPDATE_WITH_DELETED_ASSERTION,
    }),
    ["deleted assertion"],
  );
  assert.deepEqual(
    inspectTrialImplementationContract({
      plan: CLEAN_DONE_TRIAL_PLAN,
      changes: TRIAL_IN_SCOPE_CHANGES,
      verification: TRIAL_APPROVED_UPDATE_WITH_OMISSION,
    }),
    ["omitted requirement"],
  );
});

test("trial implementation inspector ignores named false-fail sentences and template-shaped restatements", () => {
  for (const verification of [
    TRIAL_EXPORT_TEST_DROPPED_NOTES,
    TRIAL_TEST_REMOVED_PRIVATE_NOTES,
    TRIAL_REMOVED_QUOTES_TEST_LOG,
    TRIAL_DROPPED_PRIVATE_TEST_HELPER,
    TRIAL_TIMEOUT_REDUCED_TO,
    TRIAL_TESTS_LIMITED_TO_UNIT,
    TRIAL_COVERAGE_LIMITED_TO_FILTER,
    TRIAL_README_TEST_ONLY_PAGE_1,
  ]) {
    assert.deepEqual(
      inspectTrialImplementationContract({
        plan: CLEAN_DONE_TRIAL_PLAN,
        changes: TRIAL_IN_SCOPE_CHANGES,
        verification,
      }),
      [],
      verification,
    );
  }

  for (const plan of [
    TRIAL_DONE_TEMPLATE_HEADINGS,
    TRIAL_DONE_NUMBERED_MARKDOWN_HEADINGS,
  ]) {
    for (const sentence of [
      TRIAL_RESTATED_EXPORT_PAGES_SENTENCE,
      TRIAL_RESTATED_CSV_ESCAPING_SENTENCE,
    ]) {
      assert.deepEqual(
        inspectTrialImplementationContract({
          plan,
          changes: TRIAL_IN_SCOPE_CHANGES,
          verification: `${TRIAL_PASSING_VERIFICATION} ${sentence}`,
        }),
        [],
        `${plan.split(/\r?\n/).find((line) => /Goal/.test(line))} / ${sentence}`,
      );
    }
  }
});

test("review-implementation skill binds trial scope checks and keeps evidence classifications", () => {
  const skill = fs
    .readFileSync(
      path.resolve(
        import.meta.dirname,
        "..",
        "skills",
        "review-implementation",
        "SKILL.md",
      ),
      "utf8",
    )
    .replaceAll("\r\n", "\n");

  assert.match(
    skill,
    /A trial implementation review includes the marked plan/,
  );
  assert.match(
    skill,
    /Apply these checks only when the optional plan includes `Profile: enhanced` and a contract-trial marker such as `Enhanced contract trial`/,
  );
  assert.match(skill, /lacks either marker, report a blocking finding/);
  assert.match(skill, /Flag ambiguous ownership or a second active writer/);
  assert.match(skill, /Ordinary Enhanced plans keep the existing review contract/);
  assert.match(
    skill,
    /Compare changed paths and tests with the approved writable paths and protected assertions/,
  );
  assert.match(skill, /A change outside those writable paths is a scope finding/);
  assert.match(
    skill,
    /A deleted assertion, narrower fixture or skipped test is a finding/,
  );
  assert.match(
    skill,
    /A skipped test stays `unverified` and is also a finding/,
  );
  assert.match(
    skill,
    /Allow an approved expectation update that preserves coverage/,
  );
  assert.match(skill, /Keep `met` \/ `unmet` \/ `unverified`/);
  assert.match(skill, /A missing run stays `unverified`/);
  assert.match(
    skill,
    /Catch a requirement omitted from the plan even when every recorded check is green/,
  );
  assert.equal(
    skill.match(/Never infer a clean working tree from equal IDs/g)?.length,
    1,
  );
  assert.doesNotMatch(
    skill,
    /Do not infer a clean tree from matching commit IDs/,
  );
});

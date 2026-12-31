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

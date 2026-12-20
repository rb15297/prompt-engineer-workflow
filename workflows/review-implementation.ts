import { z } from "zod";
import {
  cleanRequirementId,
  extractMarkdownTables,
  inspectPlanStructure,
  isBlankOrPlaceholder,
  normalizeHeader,
  PLAN_FORMATS,
  type PlanFormat,
  REVIEW_FINDING_SEVERITIES,
  REVIEW_RECOMMENDATIONS,
  type ReviewFindingSeverity,
  type ReviewRecommendation,
  stripFencedCodeBlocks,
} from "./review-plan.js";

export {
  cleanRequirementId,
  extractMarkdownTables,
  inspectPlanStructure,
  isBlankOrPlaceholder,
  normalizeHeader,
  PLAN_FORMATS,
  type PlanFormat,
  REVIEW_FINDING_SEVERITIES,
  REVIEW_RECOMMENDATIONS,
  type ReviewFindingSeverity,
  type ReviewRecommendation,
  stripFencedCodeBlocks,
};

export const MAX_IMPL_REQUEST_CHARS = 32_000;
export const MAX_IMPL_DECISIONS_CHARS = 32_000;
export const MAX_IMPL_CHANGES_CHARS = 120_000;
export const MAX_IMPL_VERIFICATION_CHARS = 64_000;
export const MAX_IMPL_PLAN_CHARS = 120_000;
export const MAX_IMPL_LANGUAGE_CHARS = 100;
export const MAX_IMPL_REVISION_CHARS = 128;
export const MAX_IMPL_TOTAL_INLINE_CHARS = 240_000;

export const REQUIREMENT_STATUSES = ["met", "unmet", "unverified"] as const;

export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];

export const IMPLEMENTATION_PLAN_FORMATS = [
  "enhanced",
  "standard",
  "unstructured",
  "none",
] as const;

export type ImplementationPlanFormat =
  (typeof IMPLEMENTATION_PLAN_FORMATS)[number];

export const REVISION_STATUSES = [
  "matched",
  "stale",
  "unverified_dirty",
  "missing_tested_revision",
  "unverified_revision",
  "uncompared",
] as const;

export type RevisionStatus = (typeof REVISION_STATUSES)[number];

export const IMPLEMENTATION_CHECK_CODES = [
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
] as const;

export type ImplementationCheckCode =
  (typeof IMPLEMENTATION_CHECK_CODES)[number];

const nonBlank = z.string().regex(/\S/, "Must contain non-whitespace text");

export const requirementEvaluationSchema = z.strictObject({
  requirement: nonBlank,
  status: z.enum(REQUIREMENT_STATUSES),
  evidence: nonBlank,
  requirementId: nonBlank.optional(),
});

export type RequirementEvaluation = z.infer<typeof requirementEvaluationSchema>;

export const implementationFindingSchema = z.strictObject({
  severity: z.enum(REVIEW_FINDING_SEVERITIES),
  requirement: nonBlank,
  section: nonBlank,
  evidence: nonBlank,
  proposedCorrection: nonBlank,
});

export type ImplementationFinding = z.infer<typeof implementationFindingSchema>;

export const implementationCheckSchema = z.strictObject({
  code: z.enum(IMPLEMENTATION_CHECK_CODES),
  severity: z.enum(REVIEW_FINDING_SEVERITIES),
  section: nonBlank,
  evidence: nonBlank,
  proposedCorrection: nonBlank,
});

export type ImplementationCheck = z.infer<typeof implementationCheckSchema>;

export const reviewImplementationOutputShape = {
  version: z.literal(1),
  workflow: z.literal("review_implementation"),
  language: z.string(),
  skillName: z.literal("review-implementation"),
  hasProjectRules: z.boolean(),
  hasApprovedDecisions: z.boolean(),
  hasPlan: z.boolean(),
  readOnly: z.literal(true),
  grantsApproval: z.literal(false),
  replacesTaskReviews: z.literal(false),
  planFormat: z.enum(IMPLEMENTATION_PLAN_FORMATS),
  requirementIds: z.array(z.string()),
  testedRevision: z.string().nullable(),
  currentRevision: z.string().nullable(),
  workingTreeDirty: z.boolean().nullable(),
  revisionStatus: z.enum(REVISION_STATUSES),
  structuralChecks: z.array(implementationCheckSchema),
};

export const reviewImplementationOutputSchema = z.strictObject(
  reviewImplementationOutputShape,
);

export type ReviewImplementationOutput = z.infer<
  typeof reviewImplementationOutputSchema
>;

export function createReviewImplementationInputSchema(
  projectRootSchema: z.ZodType<string>,
  targetPathsSchema: z.ZodType<string[] | undefined>,
) {
  return z
    .strictObject({
      request: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_REQUEST_CHARS,
          `request exceeds the ${MAX_IMPL_REQUEST_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Original coding request to verify the implementation against"),
      changes: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_CHANGES_CHARS,
          `changes exceeds the ${MAX_IMPL_CHANGES_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Implementation diff, changed files, or change summary"),
      verification: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_VERIFICATION_CHARS,
          `verification exceeds the ${MAX_IMPL_VERIFICATION_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Verification commands, test outputs, and observed results"),
      language: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_LANGUAGE_CHARS,
          `language exceeds the ${MAX_IMPL_LANGUAGE_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Programming language context"),
      approved_decisions: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_DECISIONS_CHARS,
          `approved_decisions exceeds the ${MAX_IMPL_DECISIONS_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .optional()
        .describe("Approved clarifications and decisions from the user, if any"),
      plan: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_PLAN_CHARS,
          `plan exceeds the ${MAX_IMPL_PLAN_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .optional()
        .describe("Optional Markdown plan reference (Enhanced, Standard, or unstructured)"),
      tested_revision: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_REVISION_CHARS,
          `tested_revision exceeds the ${MAX_IMPL_REVISION_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .optional()
        .describe("Git commit SHA or revision identifier where verification was run"),
      current_revision: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_IMPL_REVISION_CHARS,
          `current_revision exceeds the ${MAX_IMPL_REVISION_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .optional()
        .describe("Current HEAD commit SHA or revision identifier being reviewed"),
      working_tree_dirty: z
        .boolean()
        .optional()
        .describe("Whether uncommitted changes exist in the working tree"),
      project_root: projectRootSchema.optional(),
      target_paths: targetPathsSchema,
    })
    .superRefine((value, ctx) => {
      if (value.target_paths && !value.project_root) {
        ctx.addIssue({
          code: "custom",
          path: ["target_paths"],
          message: "target_paths requires project_root",
        });
      }

      const totalChars =
        value.request.length +
        value.changes.length +
        value.verification.length +
        (value.approved_decisions?.length ?? 0) +
        (value.plan?.length ?? 0);
      if (totalChars > MAX_IMPL_TOTAL_INLINE_CHARS) {
        ctx.addIssue({
          code: "custom",
          path: ["changes"],
          message: `Combined inline inputs (${totalChars} characters) exceed the ${MAX_IMPL_TOTAL_INLINE_CHARS}-character limit; inline inputs are not silently truncated`,
        });
      }
    });
}

const SEVERITY_RANK: Record<ReviewFindingSeverity, number> = {
  blocking: 0,
  major: 1,
  minor: 2,
  suggestion: 3,
};

const CARRIED_PLAN_CHECK_CODES = new Set<ImplementationCheckCode>([
  "unresolved_open_decisions",
  "duplicate_requirement_ids",
  "incomplete_acceptance_rows",
]);

const SHORT_HEX_SHA_PATTERN = /^[0-9a-f]{1,6}$/i;
const CONCRETE_HEX_SHA_PATTERN = /^[0-9a-f]{7,64}$/i;

const SYMBOLIC_REVISION_LABELS = new Set<string>([
  "head",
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
]);

const FAILURE_RESULT_PATTERN =
  /^(fail|failed|failing|error|errored|broken|blocked)(?:$|[\s:(\-–—.,;])/i;

const UNRECORDED_RESULT_PATTERN =
  /^(not run|pending|unverified|skipped|skip|todo|tbd|in progress)(?:$|[\s:(\-–—.,;])/i;

const TRACKED_PLAN_SECTIONS: Record<string, "Acceptance criteria" | "Tasks"> = {
  "acceptance criteria": "Acceptance criteria",
  tasks: "Tasks",
};

function normalizeOptionalString(value?: string): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function describeUnverifiableRevision(revision: string): string | null {
  const lower = revision.toLowerCase();
  if (SHORT_HEX_SHA_PATTERN.test(lower)) {
    return `"${revision}" is an abbreviated SHA shorter than 7 hex characters`;
  }
  if (
    SYMBOLIC_REVISION_LABELS.has(lower) ||
    /^head[~^]/i.test(lower) ||
    /^@[~^]/i.test(lower) ||
    /^origin\//i.test(lower) ||
    /^refs\/heads\//i.test(lower)
  ) {
    return `"${revision}" is a symbolic, mutable, or unverifiable revision label`;
  }
  return null;
}

function revisionsMatch(tested: string, current: string): boolean {
  const a = tested.toLowerCase();
  const b = current.toLowerCase();
  if (CONCRETE_HEX_SHA_PATTERN.test(a) && CONCRETE_HEX_SHA_PATTERN.test(b)) {
    return a.startsWith(b) || b.startsWith(a);
  }
  return a === b;
}

function normalizeHeading(raw: string): string {
  return raw
    .trim()
    .replace(/\s+#+\s*$/, "")
    .replace(/^\d+[.)]\s+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function cleanMarkdownCell(value: string): string {
  return value.replace(/[*_`]+/g, "").replace(/\s+/g, " ").trim();
}

export type ImplementationContextInput = {
  plan?: string;
  testedRevision?: string;
  currentRevision?: string;
  workingTreeDirty?: boolean;
};

export type ImplementationContextInspection = {
  planFormat: ImplementationPlanFormat;
  requirementIds: string[];
  testedRevision: string | null;
  currentRevision: string | null;
  workingTreeDirty: boolean | null;
  revisionStatus: RevisionStatus;
  structuralChecks: ImplementationCheck[];
};

export function inspectImplementationContext(
  input: ImplementationContextInput,
): ImplementationContextInspection {
  const testedRevision = normalizeOptionalString(input.testedRevision);
  const currentRevision = normalizeOptionalString(input.currentRevision);
  const workingTreeDirty =
    typeof input.workingTreeDirty === "boolean" ? input.workingTreeDirty : null;

  const structuralChecks: ImplementationCheck[] = [];

  const addDirtyTreeCheck = () => {
    structuralChecks.push({
      code: "unverified_dirty_tree",
      severity: "major",
      section: "Verification evidence",
      evidence:
        "Working tree is marked dirty (working_tree_dirty: true), so uncommitted edits may not match the recorded verification evidence.",
      proposedCorrection:
        "Commit or stash uncommitted changes, re-run verification on a clean working tree, or keep affected requirements unverified.",
    });
  };

  let revisionStatus: RevisionStatus;

  if (testedRevision === null) {
    structuralChecks.push({
      code: "missing_tested_revision",
      severity: "major",
      section: "Verification evidence",
      evidence:
        "No tested_revision was provided, so verification currency against the reviewed implementation cannot be established.",
      proposedCorrection:
        "Record the exact commit SHA where verification commands ran (or resolve it read-only), or leave revision-dependent requirements unverified.",
    });
    revisionStatus = "missing_tested_revision";
    if (workingTreeDirty === true) {
      addDirtyTreeCheck();
    }
  } else {
    const testedIssue = describeUnverifiableRevision(testedRevision);
    const currentIssue =
      currentRevision !== null
        ? describeUnverifiableRevision(currentRevision)
        : null;

    if (testedIssue !== null || currentIssue !== null) {
      const reasons: string[] = [];
      if (testedIssue !== null) {
        reasons.push(`tested_revision ${testedIssue}`);
      }
      if (currentIssue !== null) {
        reasons.push(`current_revision ${currentIssue}`);
      }
      structuralChecks.push({
        code: "unverified_tested_revision",
        severity: "major",
        section: "Verification evidence",
        evidence: `Revision identity cannot be verified: ${reasons.join("; ")}. Abbreviated <7-character SHAs and mutable or symbolic refs cannot establish commit identity.`,
        proposedCorrection:
          "Resolve abbreviated or symbolic refs to full commit SHAs read-only where possible; if commit identity remains ambiguous or unverifiable, leave revision-dependent requirements unverified.",
      });
      revisionStatus = "unverified_revision";
      if (workingTreeDirty === true) {
        addDirtyTreeCheck();
      }
    } else if (currentRevision !== null) {
      if (!revisionsMatch(testedRevision, currentRevision)) {
        structuralChecks.push({
          code: "stale_tested_revision",
          severity: "blocking",
          section: "Verification evidence",
          evidence: `Verification ran on tested_revision "${testedRevision}", which does not match current_revision "${currentRevision}".`,
          proposedCorrection:
            "Re-run verification against the current revision and provide updated verification evidence before treating affected requirements as met.",
        });
        revisionStatus = "stale";
        if (workingTreeDirty === true) {
          addDirtyTreeCheck();
        }
      } else if (workingTreeDirty === true) {
        addDirtyTreeCheck();
        revisionStatus = "unverified_dirty";
      } else {
        revisionStatus = "matched";
      }
    } else if (workingTreeDirty === true) {
      addDirtyTreeCheck();
      revisionStatus = "unverified_dirty";
    } else {
      revisionStatus = "uncompared";
    }
  }

  let planFormat: ImplementationPlanFormat = "none";
  let requirementIds: string[] = [];

  if (typeof input.plan === "string" && /\S/.test(input.plan)) {
    const planInspection = inspectPlanStructure(input.plan);
    planFormat = planInspection.planFormat;
    requirementIds = planInspection.requirementIds;

    for (const check of planInspection.structuralChecks) {
      if (CARRIED_PLAN_CHECK_CODES.has(check.code as ImplementationCheckCode)) {
        structuralChecks.push({
          code: check.code as ImplementationCheckCode,
          severity: check.severity,
          section: check.planSection,
          evidence: check.evidence,
          proposedCorrection: check.proposedCorrection,
        });
      }
    }

    const lines = stripFencedCodeBlocks(input.plan);
    const trackedLines: Record<"Acceptance criteria" | "Tasks", string[]> = {
      "Acceptance criteria": [],
      Tasks: [],
    };

    let activeSection: {
      name: "Acceptance criteria" | "Tasks";
      level: number;
    } | null = null;

    for (const line of lines) {
      const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const trackedName = TRACKED_PLAN_SECTIONS[normalizeHeading(headingMatch[2])];
        if (trackedName) {
          activeSection = { name: trackedName, level };
          continue;
        }
        if (activeSection && level <= activeSection.level) {
          activeSection = null;
        } else if (activeSection) {
          trackedLines[activeSection.name].push(line);
        }
        continue;
      }

      if (activeSection) {
        trackedLines[activeSection.name].push(line);
      }
    }

    const acceptanceLines = trackedLines["Acceptance criteria"];
    if (acceptanceLines.length > 0) {
      const tables = extractMarkdownTables(acceptanceLines);
      const failedRows: string[] = [];
      const unrecordedRows: string[] = [];

      for (const table of tables) {
        const normalizedHeaders = table.headers.map(normalizeHeader);
        const idIdx = normalizedHeaders.indexOf("id");
        const reqIdx = normalizedHeaders.indexOf("original requirement");
        const taskIdx = normalizedHeaders.indexOf("task");
        const checkIdx = normalizedHeaders.indexOf("check");
        const resultIdx = normalizedHeaders.indexOf("result");
        const evidenceIdx = normalizedHeaders.indexOf("evidence");

        if (
          idIdx >= 0 &&
          reqIdx >= 0 &&
          taskIdx >= 0 &&
          checkIdx >= 0 &&
          resultIdx >= 0 &&
          evidenceIdx >= 0
        ) {
          table.rows.forEach((row, index) => {
            const rawId = row[idIdx] ?? "";
            const rawResult = row[resultIdx] ?? "";
            const rawEvidence = row[evidenceIdx] ?? "";

            const rowLabel = isBlankOrPlaceholder(rawId)
              ? `row ${index + 1}`
              : `row ${index + 1} (${cleanRequirementId(rawId)})`;

            const cleanedResult = cleanMarkdownCell(rawResult);
            const lowerResult = cleanedResult.toLowerCase();

            if (FAILURE_RESULT_PATTERN.test(lowerResult)) {
              failedRows.push(`${rowLabel} reported "${cleanedResult}"`);
              return;
            }

            const missingResult =
              isBlankOrPlaceholder(rawResult) ||
              UNRECORDED_RESULT_PATTERN.test(lowerResult);
            const missingEvidence = isBlankOrPlaceholder(rawEvidence);

            if (missingResult || missingEvidence) {
              const missingParts: string[] = [];
              if (missingResult) {
                missingParts.push(
                  cleanedResult.length > 0
                    ? `Result="${cleanedResult}"`
                    : "blank Result",
                );
              }
              if (missingEvidence) {
                missingParts.push("missing Evidence");
              }
              unrecordedRows.push(`${rowLabel} (${missingParts.join(", ")})`);
            }
          });
        }
      }

      if (failedRows.length > 0) {
        structuralChecks.push({
          code: "failed_acceptance_results",
          severity: "blocking",
          section: "Acceptance criteria",
          evidence: `Acceptance criteria table records failing result(s): ${failedRows.join("; ")}.`,
          proposedCorrection:
            "Resolve the failing check(s), re-run verification on the current revision, and record passing results with concrete evidence.",
        });
      }

      if (unrecordedRows.length > 0) {
        structuralChecks.push({
          code: "unrecorded_acceptance_results",
          severity: "major",
          section: "Acceptance criteria",
          evidence: `Acceptance criteria row(s) lack a recorded passing result or concrete evidence: ${unrecordedRows.join("; ")}.`,
          proposedCorrection:
            "Run each unrecorded acceptance check on the current revision and record concrete evidence; missing proof must remain unverified and never be upgraded to pass.",
        });
      }
    }

    const tasksLines = trackedLines.Tasks;
    if (tasksLines.length > 0) {
      const uncheckedTasks: string[] = [];
      for (const line of tasksLines) {
        const match = /^\s*[-*]\s+\[ \]\s*(.*)$/.exec(line);
        if (match) {
          const summary = match[1].trim() || "(untitled task)";
          uncheckedTasks.push(summary);
        }
      }

      if (uncheckedTasks.length > 0) {
        const shown = uncheckedTasks.slice(0, 5).join("; ");
        const suffix =
          uncheckedTasks.length > 5
            ? `; and ${uncheckedTasks.length - 5} more`
            : "";
        structuralChecks.push({
          code: "unchecked_plan_tasks",
          severity: "major",
          section: "Tasks",
          evidence: `Tasks section contains ${uncheckedTasks.length} unchecked task(s): ${shown}${suffix}.`,
          proposedCorrection:
            "Complete any unfinished tasks or verify and update the plan task checklist before treating implementation as complete.",
        });
      }
    }
  }

  structuralChecks.sort((a, b) => {
    const severityDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (severityDiff !== 0) return severityDiff;
    return (
      IMPLEMENTATION_CHECK_CODES.indexOf(a.code) -
      IMPLEMENTATION_CHECK_CODES.indexOf(b.code)
    );
  });

  return {
    planFormat,
    requirementIds,
    testedRevision,
    currentRevision,
    workingTreeDirty,
    revisionStatus,
    structuralChecks,
  };
}

export type ReviewImplementationSectionsArgs = {
  request: string;
  changes: string;
  verification: string;
  language: string;
  approvedDecisions?: string;
  plan?: string;
  testedRevision?: string;
  currentRevision?: string;
  workingTreeDirty?: boolean;
  skill: string;
  projectRules?: { section: string; notes: string[] };
};

export type ReviewImplementationSectionsResult = {
  nextSteps: string;
  system: string;
  user: string;
  payload: ReviewImplementationOutput;
};

export function buildReviewImplementationSections(
  args: ReviewImplementationSectionsArgs,
): ReviewImplementationSectionsResult {
  const inspection = inspectImplementationContext({
    plan: args.plan,
    testedRevision: args.testedRevision,
    currentRevision: args.currentRevision,
    workingTreeDirty: args.workingTreeDirty,
  });

  const hasApprovedDecisions =
    typeof args.approvedDecisions === "string" &&
    /\S/.test(args.approvedDecisions);
  const hasPlan = typeof args.plan === "string" && /\S/.test(args.plan);
  const hasProjectRules =
    typeof args.projectRules?.section === "string" &&
    args.projectRules.section.trim().length > 0;

  const payload = reviewImplementationOutputSchema.parse({
    version: 1,
    workflow: "review_implementation",
    language: args.language,
    skillName: "review-implementation",
    hasProjectRules,
    hasApprovedDecisions,
    hasPlan,
    readOnly: true,
    grantsApproval: false,
    replacesTaskReviews: false,
    planFormat: inspection.planFormat,
    requirementIds: inspection.requirementIds,
    testedRevision: inspection.testedRevision,
    currentRevision: inspection.currentRevision,
    workingTreeDirty: inspection.workingTreeDirty,
    revisionStatus: inspection.revisionStatus,
    structuralChecks: inspection.structuralChecks,
  });

  const nextSteps = `Perform a strictly read-only independent implementation acceptance review against the original request${hasApprovedDecisions ? " and approved decisions" : ""}.
Do NOT edit or create repository files, do NOT approve or ship work, do NOT replace required per-task spec-compliance or code-quality reviews, and NEVER upgrade a missing or unrun check to pass.
Resolve abbreviated SHAs to full commit SHAs read-only where possible, and keep any ambiguous or unverifiable revision identity \`unverified\`.
Output a per-requirement \`met\`/\`unmet\`/\`unverified\` assessment, impact-ordered findings (\`blocking\`, \`major\`, \`minor\`, \`suggestion\`), and one overall recommendation (\`ready\`, \`needs_revision\`, or \`blocked\`).
Then stop and return control to the user.`;

  const system = `You are an independent, read-only implementation acceptance reviewer. Follow the bundled review-implementation skill and every requirement below.

## Mandatory review contract

1. Authoritative comparison against the original request:
   - Compare the original request (and approved decisions, when provided) authoritatively against the implementation changes and verification evidence at the stated tested revision.
   - When the optional plan includes Enhanced requirement IDs (${inspection.requirementIds.length > 0 ? inspection.requirementIds.join(", ") : "none detected"}), reuse those requirement IDs in your evaluation and findings while still catching requirements from the original request or approved decisions that were omitted from the plan.

2. Per-requirement classification (\`met\` | \`unmet\` | \`unverified\`):
   - Evaluate every distinct requirement from the original request and approved decisions with concrete supporting evidence:
     - \`met\`: implemented as requested and backed by current, passing verification evidence.
     - \`unmet\`: contradicted by the implementation changes or a demonstrated test/verification failure.
     - \`unverified\`: missing proof (no test, unrun check, stale revision, dirty working tree, or unverifiable revision identity).
   - Explicitly distinguish **missing proof (\`unverified\`)** from a **demonstrated failure (\`unmet\`)**.
   - Never upgrade a missing, unrun, skipped, or stale check to \`met\` or pass.

3. Revision currency & SHA resolution:
   - Resolve abbreviated SHAs to full SHAs read-only where possible (for example, via read-only git inspection in the workspace).
   - Any ambiguous (<7-character hex) or unverifiable/symbolic revision identity must remain \`unverified\`.
   - Flag verification run against a stale revision (\`tested_revision\` != \`current_revision\`) or an unverified dirty working tree (\`working_tree_dirty: true\`).

4. Gap detection & calibration:
   - **Missing tests for stated requirements**: flag untested requirements as gaps (for example, missing CSV escaping tests when CSV export or CSV escaping is requested).
   - **Stale verification**: flag verification evidence collected on a revision older than the current implementation.
   - **Changes outside approved scope**: flag unrequested edits, unrelated refactors, or scope drift outside the original request and approved decisions.
   - **Zero invented findings**: when the implementation, scope, and current verification evidence are complete with no real defects, return \`ready\` with zero findings. Do not manufacture nitpicks or synthetic defects to look thorough.

5. Standardized output format (reusing Slice 4 severities & recommendations):
   - Provide a per-requirement assessment (\`met\`, \`unmet\`, or \`unverified\` with supporting evidence and optional \`requirementId\`).
   - Order all findings by impact: \`blocking\`, \`major\`, \`minor\`, \`suggestion\`.
   - Every finding must include:
     - **Severity** (\`blocking\` | \`major\` | \`minor\` | \`suggestion\`)
     - **Affected requirement**
     - **Section** (e.g., \`Implementation changes\`, \`Verification evidence\`, \`Acceptance criteria\`, \`Scope\`)
     - **Supporting evidence**
     - **Proposed correction**
   - Conclude with one overall recommendation: \`ready\`, \`needs_revision\`, or \`blocked\`.

6. Strict read-only, non-approval, and non-substitution boundaries:
   - This review is strictly read-only. Never edit repository files, never modify plans, and never ship or approve work.
   - A favorable (\`ready\`) recommendation never grants approval to merge or ship; final approval belongs solely to the user.
   - This end-of-implementation acceptance review does NOT replace required per-task spec-compliance or code-quality reviews.

## Bundled skill

${args.skill}`;

  const preCheckLines: string[] = [
    `## Deterministic pre-check`,
    ``,
    `- Tested revision: ${inspection.testedRevision !== null ? `\`${inspection.testedRevision}\`` : "not provided"}`,
    `- Current revision: ${inspection.currentRevision !== null ? `\`${inspection.currentRevision}\`` : "not provided"}`,
    `- Working tree dirty: ${inspection.workingTreeDirty !== null ? `\`${String(inspection.workingTreeDirty)}\`` : "not reported"}`,
    `- Revision status: \`${inspection.revisionStatus}\``,
    `- Detected plan format: \`${inspection.planFormat}\``,
    `- Extracted Enhanced requirement IDs: ${inspection.requirementIds.length > 0 ? inspection.requirementIds.map((id) => `\`${id}\``).join(", ") : "none"}`,
  ];

  if (inspection.structuralChecks.length > 0) {
    preCheckLines.push(
      `- Deterministic pre-check findings (${inspection.structuralChecks.length}):`,
    );
    for (const check of inspection.structuralChecks) {
      preCheckLines.push(
        `  - [${check.severity}] \`${check.code}\` (${check.section}): ${check.evidence} Proposed correction: ${check.proposedCorrection}`,
      );
    }
    preCheckLines.push(
      ``,
      `Incorporate these deterministic findings and still perform a full independent semantic acceptance review of the implementation changes and verification evidence against the original request.`,
    );
  } else {
    preCheckLines.push(
      `- Deterministic pre-checks found no revision or plan-structure issues. Full independent semantic acceptance review of the implementation changes and verification evidence against the original request is still required.`,
    );
  }

  let user = `## Original request

${args.request}`;

  if (hasApprovedDecisions) {
    user += `\n\n## Approved decisions

${args.approvedDecisions}`;
  }

  user += `\n\n## Implementation changes

${args.changes}

## Verification evidence

${args.verification}`;

  if (hasPlan) {
    user += `\n\n## Plan reference

${args.plan}`;
  }

  user += `\n\nProgramming language context: ${args.language}.

${preCheckLines.join("\n")}`;

  if (hasProjectRules && args.projectRules) {
    user += `\n\n## Project rules

Verify the implementation against these project rules:

${args.projectRules.section}`;
  }

  if (args.projectRules && args.projectRules.notes.length > 0) {
    user += `\n\nRules loader notes:\n${args.projectRules.notes
      .map((note) => `- ${note}`)
      .join("\n")}`;
  }

  return {
    nextSteps,
    system,
    user,
    payload,
  };
}

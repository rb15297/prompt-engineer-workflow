import { z } from "zod";

export const MAX_REVIEW_REQUEST_CHARS = 32_000;
export const MAX_REVIEW_PLAN_CHARS = 120_000;
export const MAX_REVIEW_CLARIFICATIONS_CHARS = 32_000;
export const MAX_REVIEW_LANGUAGE_CHARS = 100;
export const MAX_REVIEW_TOTAL_INLINE_CHARS = 160_000;

export const REVIEW_FINDING_SEVERITIES = [
  "blocking",
  "major",
  "minor",
  "suggestion",
] as const;

export const REVIEW_RECOMMENDATIONS = [
  "ready",
  "needs_revision",
  "blocked",
] as const;

export const PLAN_FORMATS = [
  "enhanced",
  "standard",
  "unstructured",
] as const;

export const STRUCTURAL_CHECK_CODES = [
  "missing_sections",
  "section_order",
  "unresolved_open_decisions",
  "duplicate_requirement_ids",
  "incomplete_acceptance_rows",
  "missing_task_checkboxes",
] as const;

export type ReviewFindingSeverity = (typeof REVIEW_FINDING_SEVERITIES)[number];
export type ReviewRecommendation = (typeof REVIEW_RECOMMENDATIONS)[number];
export type PlanFormat = (typeof PLAN_FORMATS)[number];
export type StructuralCheckCode = (typeof STRUCTURAL_CHECK_CODES)[number];

const nonBlank = z.string().regex(/\S/, "Must contain non-whitespace text");

export const reviewFindingSchema = z.strictObject({
  severity: z.enum(REVIEW_FINDING_SEVERITIES),
  requirement: nonBlank,
  planSection: nonBlank,
  evidence: nonBlank,
  proposedCorrection: nonBlank,
});

export type ReviewFinding = z.infer<typeof reviewFindingSchema>;

export const structuralCheckSchema = z.strictObject({
  code: z.enum(STRUCTURAL_CHECK_CODES),
  severity: z.enum(REVIEW_FINDING_SEVERITIES),
  planSection: z.string().regex(/\S/, "Must contain non-whitespace text"),
  evidence: z.string().regex(/\S/, "Must contain non-whitespace text"),
  proposedCorrection: z.string().regex(/\S/, "Must contain non-whitespace text"),
});

export type StructuralCheck = z.infer<typeof structuralCheckSchema>;

export const reviewPlanOutputShape = {
  version: z.literal(1),
  workflow: z.literal("review_plan"),
  language: z.string(),
  skillName: z.literal("review-plan"),
  hasProjectRules: z.boolean(),
  hasClarifications: z.boolean(),
  readOnly: z.literal(true),
  grantsGate2Approval: z.literal(false),
  planFormat: z.enum(PLAN_FORMATS),
  requirementIds: z.array(z.string()),
  structuralChecks: z.array(structuralCheckSchema),
};

export const reviewPlanOutputSchema = z.strictObject(reviewPlanOutputShape);

export type ReviewPlanOutput = z.infer<typeof reviewPlanOutputSchema>;

export function createReviewPlanInputSchema(
  projectRootSchema: z.ZodType<string>,
  targetPathsSchema: z.ZodType<string[] | undefined>,
) {
  return z
    .strictObject({
      request: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_REVIEW_REQUEST_CHARS,
          `request exceeds the ${MAX_REVIEW_REQUEST_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Original coding request to verify the plan against"),
      plan: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_REVIEW_PLAN_CHARS,
          `plan exceeds the ${MAX_REVIEW_PLAN_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Full Markdown plan text to review"),
      language: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_REVIEW_LANGUAGE_CHARS,
          `language exceeds the ${MAX_REVIEW_LANGUAGE_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .describe("Programming language context"),
      clarifications: z
        .string()
        .regex(/\S/, "Must contain non-whitespace text")
        .max(
          MAX_REVIEW_CLARIFICATIONS_CHARS,
          `clarifications exceeds the ${MAX_REVIEW_CLARIFICATIONS_CHARS}-character limit; inline inputs are not silently truncated`,
        )
        .optional()
        .describe("Approved clarifications from the user, if any"),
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
        value.plan.length +
        (value.clarifications?.length ?? 0);
      if (totalChars > MAX_REVIEW_TOTAL_INLINE_CHARS) {
        ctx.addIssue({
          code: "custom",
          path: ["plan"],
          message: `Combined inline inputs (${totalChars} characters) exceed the ${MAX_REVIEW_TOTAL_INLINE_CHARS}-character limit; inline inputs are not silently truncated`,
        });
      }
    });
}

type CanonicalSectionSpec = {
  readonly name: string;
  readonly aliases: readonly string[];
  readonly core: boolean;
};

const CANONICAL_SECTIONS: readonly CanonicalSectionSpec[] = [
  { name: "Goal", aliases: ["goal"], core: true },
  { name: "Acceptance criteria", aliases: ["acceptance criteria"], core: true },
  { name: "Research context", aliases: ["research context"], core: false },
  { name: "Architecture", aliases: ["architecture"], core: false },
  { name: "Decisions", aliases: ["decisions", "decisions table"], core: false },
  {
    name: "Open decisions",
    aliases: ["open decisions", "open decisions table"],
    core: true,
  },
  { name: "Scope boundary", aliases: ["scope boundary"], core: false },
  { name: "Out of scope", aliases: ["out of scope"], core: false },
  { name: "Tasks", aliases: ["tasks"], core: true },
  { name: "Agent handoff", aliases: ["agent handoff"], core: false },
];

const SEVERITY_RANK: Record<ReviewFindingSeverity, number> = {
  blocking: 0,
  major: 1,
  minor: 2,
  suggestion: 3,
};

export type MarkdownTable = {
  headers: string[];
  rows: string[][];
};

type ParsedSection = {
  canonicalIndex: number;
  name: string;
  level: number;
  lines: string[];
};

export type PlanStructureInspection = {
  planFormat: PlanFormat;
  requirementIds: string[];
  structuralChecks: StructuralCheck[];
};

export function stripFencedCodeBlocks(markdown: string): string[] {
  const rawLines = markdown.split(/\r?\n/);
  const result: string[] = [];
  let activeFence: { char: "`" | "~"; length: number } | null = null;

  for (const line of rawLines) {
    if (activeFence === null) {
      const backtickMatch = /^[ \t]*(`{3,})([^`]*)$/.exec(line);
      if (backtickMatch) {
        activeFence = { char: "`", length: backtickMatch[1].length };
        result.push("");
        continue;
      }
      const tildeMatch = /^[ \t]*(~{3,})(.*)$/.exec(line);
      if (tildeMatch) {
        activeFence = { char: "~", length: tildeMatch[1].length };
        result.push("");
        continue;
      }
      result.push(line);
    } else {
      const closePattern = new RegExp(
        `^[ \\t]*${activeFence.char}{${activeFence.length},}[ \\t]*$`,
      );
      if (closePattern.test(line)) {
        activeFence = null;
      }
      result.push("");
    }
  }

  return result;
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

function matchCanonicalSection(headingText: string): number {
  const normalized = normalizeHeading(headingText);
  return CANONICAL_SECTIONS.findIndex((section) =>
    section.aliases.includes(normalized),
  );
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const cells: string[] = [];
  let current = "";

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "\\" && i + 1 < trimmed.length && trimmed[i + 1] === "|") {
      current += "|";
      i++;
    } else if (ch === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());

  if (trimmed.startsWith("|")) {
    cells.shift();
  }
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) {
    cells.pop();
  }

  return cells;
}

function isSeparatorRow(line: string): boolean {
  if (!line.includes("|")) return false;
  const cells = splitTableRow(line);
  return cells.length >= 2 && cells.every((cell) => /^:?-+:?$/.test(cell));
}

export function extractMarkdownTables(lines: string[]): MarkdownTable[] {
  const tables: MarkdownTable[] = [];
  let i = 0;

  while (i < lines.length) {
    const headerLine = lines[i];
    const separatorLine = lines[i + 1];
    if (
      headerLine &&
      separatorLine &&
      headerLine.includes("|") &&
      isSeparatorRow(separatorLine)
    ) {
      const headers = splitTableRow(headerLine);
      if (headers.length >= 2) {
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length) {
          const rowLine = lines[i];
          if (!rowLine.trim() || !rowLine.includes("|") || /^#{1,6}\s+/.test(rowLine)) {
            break;
          }
          if (!isSeparatorRow(rowLine)) {
            rows.push(splitTableRow(rowLine));
          }
          i++;
        }
        tables.push({ headers, rows });
        continue;
      }
    }
    i++;
  }

  return tables;
}

export function normalizeHeader(header: string): string {
  return header
    .trim()
    .replace(/^[*_`]+|[*_`]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isBlankOrPlaceholder(value: string): boolean {
  const normalized = value
    .trim()
    .replace(/^[*_`]+|[*_`]+$/g, "")
    .trim()
    .toLowerCase();
  return (
    normalized.length === 0 ||
    /^[-–—]+$/.test(normalized) ||
    normalized === "tbd" ||
    normalized === "todo" ||
    normalized === "n/a" ||
    normalized === "none" ||
    normalized === "(none)" ||
    /^\?+$/.test(normalized)
  );
}

function isEmptyOrNoneCell(value: string): boolean {
  const normalized = value
    .trim()
    .replace(/^[*_`]+|[*_`]+$/g, "")
    .trim()
    .toLowerCase();
  return (
    normalized.length === 0 ||
    /^[-–—]+$/.test(normalized) ||
    normalized === "none" ||
    normalized === "(none)" ||
    normalized === "n/a" ||
    normalized === "na" ||
    normalized === "none." ||
    normalized === "no open decisions" ||
    normalized === "no open decisions."
  );
}

function isResolvedCellValue(value: string, allowBooleanYes: boolean): boolean {
  const normalized = normalizeHeader(value);
  if (/^(resolved|closed|decided|approved|done)[*_`]*(?:$|[\s:(\-–—.,;])/.test(normalized)) {
    return true;
  }
  if (allowBooleanYes && (normalized === "yes" || normalized === "true")) {
    return true;
  }
  return false;
}

function isResolvedBulletItem(item: string): boolean {
  const trimmed = item.trim();
  return (
    /^(?:resolved|closed|decided|approved|done)(?:\s*[:–—]|\s+-\s+|$)/i.test(
      trimmed,
    ) ||
    /(?:\((?:resolved|closed|decided|approved|done)\)|\[(?:resolved|closed|decided|approved|done)\]|(?:status|resolution)\s*:\s*(?:resolved|closed|decided|approved|done)\b|(?:—|–|\s-\s)\s*(?:resolved|closed|decided|approved|done)\.?$)/i.test(
      trimmed,
    )
  );
}

export function cleanRequirementId(value: string): string {
  return value.trim().replace(/^`([^`]+)`$/, "$1").trim();
}

function hasEnhancedProfileMetadata(lines: string[]): boolean {
  const pattern =
    /^[ \t]*(?:[-*][ \t]+)?\*{0,2}Profile\*{0,2}[ \t]*:[ \t]*\*{0,2}[ \t]*`?enhanced`?\*{0,2}(?=$|[\s.,;)|])/i;
  return lines.some((line) => pattern.test(line));
}

const ACCEPTANCE_HEADERS = [
  "ID", "Original requirement", "Task", "Check", "Result", "Evidence",
] as const;

type AcceptanceRow = {
  rowLabel: string;
  rawResult: string;
  rawEvidence: string;
};

export function inspectPlanStructure(plan: string): PlanStructureInspection {
  return inspectReviewPlan(plan).structure;
}

/** Shared inspection for the two reviewers. Only structure belongs in the public plan result. */
export function inspectReviewPlan(plan: string): {
  structure: PlanStructureInspection;
  acceptanceRows: AcceptanceRow[];
  taskLines: string[];
} {
  const lines = stripFencedCodeBlocks(plan);

  const sections: ParsedSection[] = [];
  const active: ParsedSection[] = [];

  for (const line of lines) {
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      // A subsection never ends its parent, even if its title is also canonical.
      while (active.length && active[active.length - 1].level >= level) active.pop();
      for (const section of active) section.lines.push(line);
      const canonicalIndex = matchCanonicalSection(headingMatch[2]);
      if (canonicalIndex >= 0 && !active.some(s => s.canonicalIndex === canonicalIndex)) {
        const section = {
          canonicalIndex,
          name: CANONICAL_SECTIONS[canonicalIndex].name,
          level,
          lines: [],
        };
        sections.push(section);
        active.push(section);
      }
      continue;
    }

    for (const section of active) section.lines.push(line);
  }

  const sectionLinesByName = new Map<string, string[]>();
  const firstSeenOrder: { canonicalIndex: number; name: string }[] = [];
  const seenCanonicalIndices = new Set<number>();

  for (const section of sections) {
    const existing = sectionLinesByName.get(section.name) ?? [];
    existing.push(...section.lines);
    sectionLinesByName.set(section.name, existing);

    if (!seenCanonicalIndices.has(section.canonicalIndex)) {
      seenCanonicalIndices.add(section.canonicalIndex);
      firstSeenOrder.push({
        canonicalIndex: section.canonicalIndex,
        name: section.name,
      });
    }
  }

  const structuralChecks: StructuralCheck[] = [];
  const requirementIds: string[] = [];
  const acceptanceRows: AcceptanceRow[] = [];
  const researchLines = sectionLinesByName.get("Research context") ?? [];
  const hasBaseline = extractMarkdownTables(researchLines).some(({ headers }) => {
    const names = headers.map(normalizeHeader);
    return ["revision", "command", "outcome"].every((name) => names.includes(name));
  });
  let isEnhanced = hasBaseline || hasEnhancedProfileMetadata(lines);

  const acceptanceLines = sectionLinesByName.get("Acceptance criteria") ?? [];
  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  const seenDuplicateIds = new Set<string>();
  const acceptanceProblems: string[] = [];

  for (const table of extractMarkdownTables(acceptanceLines)) {
    const headers = table.headers.map(normalizeHeader);
    const indices = ACCEPTANCE_HEADERS.map((name) => headers.indexOf(name.toLowerCase()));
    const missing = ACCEPTANCE_HEADERS.filter((_, i) => indices[i] < 0);
    // Recognize damaged requirement tables even beside a valid one. Nonstandard
    // headings can trigger a warning, but never establish column meanings.
    // Classify by headings, never by ID spelling. A command reference can
    // legitimately share a requirement's ID without being an acceptance row.
    const fullWidth = headers.length >= ACCEPTANCE_HEADERS.length;
    const hasOutcome = headers.some(name => ["result", "outcome", "status"].includes(name));
    const hasEvidence = headers.some(name => ["evidence", "proof"].includes(name));
    const tracksRequirements = headers.some(name => /\brequirements?\b/.test(name)) ||
      (headers.includes("id") && headers.includes("task")) ||
      (fullWidth && (missing.length <= 3 || (hasOutcome && hasEvidence)));
    if (missing.length > 2 && !tracksRequirements) continue;
    if (missing.length === 0) isEnhanced = true;
    const duplicates = ACCEPTANCE_HEADERS.filter(
      (name, i) => headers.lastIndexOf(name.toLowerCase()) !== indices[i],
    );
    if (missing.length) {
      acceptanceProblems.push(`missing column(s): ${missing.join(", ")}`);
    }
    if (duplicates.length) {
      acceptanceProblems.push(`duplicate column(s): ${duplicates.join(", ")}`);
    }
    if (missing.length || duplicates.length) continue;
    if (!table.rows.length) acceptanceProblems.push("table has no requirement rows");

    const [idIdx, reqIdx, taskIdx, checkIdx, resultIdx, evidenceIdx] = indices;
    table.rows.forEach((row, index) => {
      const rawId = row[idIdx] ?? "";
      const id = isBlankOrPlaceholder(rawId) ? "" : cleanRequirementId(rawId);
      const rowLabel = `row ${index + 1}${id ? ` (${id})` : ""}`;
      acceptanceRows.push({
        rowLabel,
        rawResult: row[resultIdx] ?? "",
        rawEvidence: row[evidenceIdx] ?? "",
      });

      const missingFields: string[] = [];
      if (!id) {
        missingFields.push("ID");
      } else {
        const key = id.toLowerCase();
        if (!seenIds.has(key)) {
          seenIds.add(key);
          requirementIds.push(id);
        } else if (!seenDuplicateIds.has(key)) {
          seenDuplicateIds.add(key);
          duplicateIds.push(id);
        }
      }

      if (isBlankOrPlaceholder(row[reqIdx] ?? "")) missingFields.push("Original requirement");
      if (isBlankOrPlaceholder(row[taskIdx] ?? "")) missingFields.push("Task");
      if (isBlankOrPlaceholder(row[checkIdx] ?? "")) missingFields.push("Check");
      if (missingFields.length > 0) {
        acceptanceProblems.push(`${rowLabel} missing ${missingFields.join(", ")}`);
      }
    });
  }

  if (duplicateIds.length > 0) {
    structuralChecks.push({
      code: "duplicate_requirement_ids",
      severity: "major",
      planSection: "Acceptance criteria",
      evidence: `Duplicate requirement ID(s) in Acceptance criteria table: ${duplicateIds.join(", ")}.`,
      proposedCorrection:
        "Assign a unique, stable ID to each row in the Acceptance criteria table.",
    });
  }

  if (isEnhanced && acceptanceRows.length === 0 && !acceptanceProblems.length) {
    acceptanceProblems.push("missing Enhanced Acceptance criteria table");
  }
  if (isEnhanced && acceptanceProblems.length > 0) {
    structuralChecks.push({
      code: "incomplete_acceptance_rows",
      severity: "major",
      planSection: "Acceptance criteria",
      evidence: `Incomplete Acceptance criteria: ${acceptanceProblems.join("; ")}.`,
      proposedCorrection:
        `Include a nonempty table with each column exactly once (${ACCEPTANCE_HEADERS.join(", ")}). Populate ID, Original requirement, Task, and Check on every row (Result may remain "not run" and Evidence "—" before Phase 3).`,
    });
  }

  // Open decisions inspection (tables and non-empty bullet items)
  const openDecisionLines = sectionLinesByName.get("Open decisions");
  if (openDecisionLines) {
    const unresolvedEvidence: string[] = [];
    const tables = extractMarkdownTables(openDecisionLines);

    for (const table of tables) {
      const columns = table.headers.map((header, idx) => ({ header: normalizeHeader(header), idx }));
      const explicit = columns.filter(({ header }) => /\b(status|state)\b/.test(header));
      const resolutions = columns.filter(({ header }) => /\b(resolution|resolved)\b/.test(header));

      for (const row of table.rows) {
        if (row.every(isEmptyOrNoneCell)) {
          continue;
        }

        const isResolved = explicit.length > 0
          ? explicit.every(({ idx }) => isResolvedCellValue(row[idx] ?? "", false))
          : resolutions.length > 0
            ? resolutions.some(({ header, idx }) =>
                isResolvedCellValue(row[idx] ?? "", header === "resolved"),
              )
            : row.some((cell) => /^(resolved|closed|decided|approved|done)$/.test(normalizeHeader(cell)));

        if (!isResolved) {
          unresolvedEvidence.push(`| ${row.join(" | ")} |`);
        }
      }
    }

    // Also inspect bullet list items outside tables
    for (const line of openDecisionLines) {
      if (line.includes("|")) continue;
      const bulletMatch = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
      if (!bulletMatch) continue;
      const itemText = bulletMatch[1].trim();
      if (/^\[[xX]\]\s+/.test(itemText)) continue;
      const cleanedItem = itemText.replace(/^\[ \]\s+/, "").trim();
      if (isEmptyOrNoneCell(cleanedItem)) continue;
      if (isResolvedBulletItem(cleanedItem)) continue;
      unresolvedEvidence.push(cleanedItem);
    }

    if (unresolvedEvidence.length > 0) {
      structuralChecks.push({
        code: "unresolved_open_decisions",
        severity: "blocking",
        planSection: "Open decisions",
        evidence: `Unresolved Open decisions item(s): ${unresolvedEvidence.join("; ")}.`,
        proposedCorrection:
          "Resolve every open decision with the user and record each resolution before requesting Gate 2 approval.",
      });
    }
  }

  // Tasks section checkbox inspection
  const taskLines = sectionLinesByName.get("Tasks");
  if (taskLines) {
    const hasCheckbox = taskLines.some((line) => /^\s*[-*]\s+\[[ xX]\]/.test(line));
    if (!hasCheckbox) {
      structuralChecks.push({
        code: "missing_task_checkboxes",
        severity: "major",
        planSection: "Tasks",
        evidence:
          "Tasks section contains no Markdown checkbox items (- [ ] or - [x]).",
        proposedCorrection:
          "Convert implementation tasks in the Tasks section into Markdown checkbox items (- [ ] ...).",
      });
    }
  }

  // Plan format classification & section completeness/order checks
  const planFormat: PlanFormat = isEnhanced
    ? "enhanced"
    : seenCanonicalIndices.size >= 3
      ? "standard"
      : "unstructured";

  if (planFormat === "unstructured") {
    structuralChecks.push({
      code: "missing_sections",
      severity: "minor",
      planSection: "Plan structure",
      evidence: `Plan does not follow canonical Phase 2 headings (matched ${seenCanonicalIndices.size} of ${CANONICAL_SECTIONS.length} canonical sections).`,
      proposedCorrection:
        "Review the plan directly against the original request, or organize it using the 10 canonical Phase 2 headings if a standard/enhanced RPBW plan is expected.",
    });
  } else {
    const missingSections = CANONICAL_SECTIONS.filter(
      (_, index) => !seenCanonicalIndices.has(index),
    );
    if (missingSections.length > 0) {
      const missingCore = missingSections.some((section) => section.core);
      const missingNames = missingSections.map((section) => section.name);
      structuralChecks.push({
        code: "missing_sections",
        severity: missingCore ? "major" : "minor",
        planSection: "Plan structure",
        evidence: `Missing canonical Phase 2 section(s): ${missingNames.join(", ")}.`,
        proposedCorrection: `Add the missing canonical Phase 2 section(s): ${missingNames.join(", ")}.`,
      });
    }

    const outOfOrderDetails: string[] = [];
    let maxIndex = -1;
    let maxName = "";
    for (const entry of firstSeenOrder) {
      if (entry.canonicalIndex < maxIndex) {
        outOfOrderDetails.push(`"${entry.name}" appears after "${maxName}"`);
      } else {
        maxIndex = entry.canonicalIndex;
        maxName = entry.name;
      }
    }

    if (outOfOrderDetails.length > 0) {
      structuralChecks.push({
        code: "section_order",
        severity: "minor",
        planSection: "Plan structure",
        evidence: `Canonical Phase 2 section(s) appear out of order: ${outOfOrderDetails.join("; ")}.`,
        proposedCorrection:
          "Reorder sections to match canonical Phase 2 order: Goal, Acceptance criteria, Research context, Architecture, Decisions, Open decisions, Scope boundary, Out of scope, Tasks, Agent handoff.",
      });
    }
  }

  structuralChecks.sort((a, b) => {
    const severityDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (severityDiff !== 0) return severityDiff;
    return (
      STRUCTURAL_CHECK_CODES.indexOf(a.code) -
      STRUCTURAL_CHECK_CODES.indexOf(b.code)
    );
  });

  return {
    structure: { planFormat, requirementIds, structuralChecks },
    acceptanceRows,
    taskLines: taskLines ?? [],
  };
}

export type ReviewPlanSectionsArgs = {
  request: string;
  plan: string;
  language: string;
  clarifications?: string;
  skill: string;
  projectRules?: { section: string; notes: string[] };
};

export type ReviewPlanSectionsResult = {
  nextSteps: string;
  system: string;
  user: string;
  payload: ReviewPlanOutput;
};

export function buildReviewPlanSections(
  args: ReviewPlanSectionsArgs,
): ReviewPlanSectionsResult {
  const inspection = inspectPlanStructure(args.plan);
  const hasClarifications =
    typeof args.clarifications === "string" && /\S/.test(args.clarifications);
  const hasProjectRules =
    typeof args.projectRules?.section === "string" &&
    args.projectRules.section.trim().length > 0;

  const payload = reviewPlanOutputSchema.parse({
    version: 1,
    workflow: "review_plan",
    language: args.language,
    skillName: "review-plan",
    hasProjectRules,
    hasClarifications,
    readOnly: true,
    grantsGate2Approval: false,
    planFormat: inspection.planFormat,
    requirementIds: inspection.requirementIds,
    structuralChecks: inspection.structuralChecks,
  });

  const nextSteps = `Perform a strictly read-only independent review of the plan against the original request${hasClarifications ? " and approved clarifications" : ""}.
Do NOT edit the plan, do NOT edit or create repository files, do NOT start implementation, and do NOT grant Gate 2 approval.
Output impact-ordered findings (blocking, major, minor, suggestion) using the standardized finding schema and one overall recommendation (ready, needs_revision, or blocked).
Then stop and return control to the user; Gate 2 approval remains solely with the user even when the recommendation is ready.`;

  const system = `You are an independent, read-only plan reviewer. Follow the bundled review-plan skill and every requirement below.

## Mandatory review contract

1. Evaluate the plan independently across all six dimensions:
   - **Completeness**: Every requirement, edge case, and approved clarification from the original request is accounted for.
   - **Correctness**: Proposed architecture, file targets, snippets, types, and behavior are technically sound and aligned with project rules.
   - **Scope**: No unintended expansion, silent reduction, or requirement drift.
   - **Verification**: Commands, checks, and acceptance criteria genuinely prove every obligation.
   - **Dependencies**: Task ordering, library APIs, migrations, and cross-file prerequisites are coherent and verified.
   - **Decisions**: Material tradeoffs are explicitly decided and no unresolved Open decisions remain before Gate 2.

2. Authority of the original request:
   - The original request (and approved clarifications, when provided) remains authoritative even when the plan defines its own Acceptance criteria section.
   - When the plan includes Enhanced requirement IDs (${inspection.requirementIds.length > 0 ? inspection.requirementIds.join(", ") : "none detected in this plan"}), reuse those IDs in findings that map to them, while still catching obligations omitted from the plan's Acceptance criteria table.

3. Standardized output format:
   - Order all findings by impact: \`blocking\`, \`major\`, \`minor\`, \`suggestion\`.
   - Every finding must include:
     - **Severity** (\`blocking\` | \`major\` | \`minor\` | \`suggestion\`)
     - **Affected requirement**
     - **Plan section**
     - **Supporting evidence**
     - **Proposed correction**
   - Conclude with one overall recommendation: \`ready\`, \`needs_revision\`, or \`blocked\`.

4. Calibration:
   - Concrete mismatch example: if the original request asks to export all filtered pages and the plan exports only the visible page, report a \`blocking\` scope mismatch citing the request and the plan section.
   - Zero invented findings: if the plan is complete and has no real defects, report \`ready\` with zero findings. Do not manufacture nitpicks or synthetic defects to look thorough.

5. Strict read-only and Gate 2 boundary:
   - This review is read-only. Never modify the plan, never edit repository files, and never begin implementation.
   - A favorable (\`ready\`) recommendation never grants Gate 2 approval; the user must still explicitly approve Gate 2.

## Bundled skill

${args.skill}`;

  const structuralSummaryLines: string[] = [
    `## Deterministic structural pre-check`,
    ``,
    `- Detected plan format: \`${inspection.planFormat}\``,
    `- Extracted Enhanced requirement IDs: ${inspection.requirementIds.length > 0 ? inspection.requirementIds.map((id) => `\`${id}\``).join(", ") : "none"}`,
  ];

  if (inspection.structuralChecks.length > 0) {
    structuralSummaryLines.push(
      `- Deterministic structural findings (${inspection.structuralChecks.length}):`,
    );
    for (const check of inspection.structuralChecks) {
      structuralSummaryLines.push(
        `  - [${check.severity}] \`${check.code}\` (${check.planSection}): ${check.evidence} Proposed correction: ${check.proposedCorrection}`,
      );
    }
    structuralSummaryLines.push(
      ``,
      `Incorporate these deterministic structural findings and still perform a full independent semantic review across all six dimensions against the original request.`,
    );
  } else {
    structuralSummaryLines.push(
      `- Deterministic structural checks found no structural issues. Full independent semantic review across all six dimensions against the original request is still required.`,
    );
  }

  let user = `## Original request

${args.request}`;

  if (hasClarifications) {
    user += `\n\n## Approved clarifications

${args.clarifications}`;
  }

  user += `\n\n## Plan under review

${args.plan}

Programming language context: ${args.language}.

${structuralSummaryLines.join("\n")}`;

  if (hasProjectRules && args.projectRules) {
    user += `\n\n## Project rules

Verify the plan against these project rules:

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

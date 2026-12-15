export const APPROVAL_RULE = `Stop and wait for a new user message containing only yes or go (ignore case and surrounding whitespace). Approval applies to the current gate only. The original request, earlier approvals and silence do not count.`;

export interface WorkflowProfile {
  introduction: string;
  phases: string;
  requirements: string;
}

export const gateInstructions = `Part A: Write the rewritten prompt with Phase 1, Phase 2, Phase 3, and Goal sections.
Part B: After the prompt, ask exactly "Gate 0: Reply yes or go to begin read-only research."
Do not start any phase yet. Gate 0 authorizes Phase 1 only.
At Gates 0, 1 and 2: ${APPROVAL_RULE}`;

export const commonGuidance = `## Context7

When Context7 is available, call resolve-library-id and then query-docs. Batch by library and use no more than 3 Context7 calls per batch. Phase 2 verifies library guidance before embedding snippets; Phase 3 follows those verified snippets. If Context7 is unavailable, document the gap in Open Decisions before Gate 2.

## Memory rules

Durable memory belongs in docs/plans, docs/pr, and docs/handoffs (resume only). Keep the parent context lean. Make no edits in Phase 1. Do not skip Phase 2 or the Phase 3 reviews.`;

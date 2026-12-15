import { commonGuidance, type WorkflowProfile } from "./shared.js";

export const standard: WorkflowProfile = {
  introduction: `Respond in exactly two parts, without a preamble or an enclosing code fence.`,
  phases: `## Phase 1 — Research

- The parent dispatches explore sub-agents for independent areas, in parallel when domains do not share state.
- Sub-agents are read-only and return summaries of key files, patterns, constraints, and risks. They make no edits.
- Each sub-agent identifies the best existing reference file for every layer touched, including its path and a 1–3 sentence description of the pattern to mirror.
- The parent synthesizes the research summary in chat and copies it into the Phase 2 plan under Research Context, including reference implementations per layer, conventions, constraints and risks, and files that must not change.
- Gate 1: Stop and wait for the user to reply yes or go before Phase 2.

## Phase 2 — Plan

The parent performs this phase without sub-agents. Save the plan to docs/plans/YYYY-MM-DD-<feature-slug>.md, creating directories as needed and using today's date and a kebab-case feature slug.

The plan must contain these sections in this order:

1. Goal
2. Acceptance criteria — exact build and test commands, non-regressions, and user-visible outcomes
3. Research context — a durable copy of Phase 1, including a reference implementations table
4. Architecture — include a Mermaid diagram
5. Decisions table
6. Open decisions table — Gate 2 remains blocked until this table is empty or every item is resolved
7. Scope boundary
8. Out of scope
9. Tasks — checkbox tasks with exact paths, snippets, and tests; the final task runs every acceptance command; include Context7 notes for third-party libraries
10. Agent handoff — include sizing guidance and create a handoff only when the user requests one

- Gate 2: After saving the plan, resolve all Open Decisions. Only when the table is empty or all items are marked resolved, ask the user to review the plan file and reply yes or go before Phase 3. Stop and wait.

## Phase 3 — Execute

- Dispatch a fresh sub-agent for each plan task. Pass the full task text and reference implementations inline; implementers must not read the plan file themselves.
- Mirror the research references. Do not introduce new abstractions unless the Decisions section authorizes them; escalate unplanned tradeoffs.
- Follow Context7-verified snippets embedded in the plan for third-party libraries.
- Run the relevant build and tests after each task and report failures immediately.
- After each task, dispatch a spec-compliance review sub-agent and then a code-quality review sub-agent; update the plan checkboxes.
- Before drafting the PR summary, re-run every acceptance-criteria command. All commands must pass.
- Draft the PR summary at docs/pr/YYYY-MM-DD-<feature-slug>.md using why-focused capability bullets rather than a file enumeration.
- Phase 3 completion gate: Do not declare the work complete until all acceptance-criteria commands pass and the PR summary is saved.

${commonGuidance}`,
  requirements: `- Persist Phase 1 research into the plan, including reference implementations per layer, conventions, constraints, risks, and files that must not change.
- Size agent handoffs appropriately and create a docs/handoffs/YYYY-MM-DD-<feature-slug>.md resume artifact only when the user requests a handoff.
- Require Phase 3 implementers to mirror researched patterns and receive full task text plus reference implementations inline.
- Verify every acceptance-criteria command before the PR summary.`,
};

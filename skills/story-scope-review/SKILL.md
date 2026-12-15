---
name: story-scope-review
description: Read-only preflight that assesses whether a user story should be split into smaller agent-sized slices before plan-build work.
---

# Story Scope Review

Use this skill before plan-build when a story's size or boundaries are unclear. The result is a sizing recommendation, not a design or implementation plan.

## When to use

Use it for stories that appear to span multiple user outcomes, layers, integrations, migrations, or independently releasable changes. It is especially useful when the work may be too large for one agent-sized plan-build cycle.

Do not use it for:

- brainstorming or design exploration;
- a full implementation or detailed implementation plan;
- a clearly bounded task that is already ready for plan-build;
- splitting work only by technical layer.

## Project rules

For `story_scope_review` and any later Enhanced plan-build call, include optional `target_paths` only if the complete set of affected files is already known for that scope. Use a nonempty list of project-relative file paths. Omit it when uncertain to load all rules within the size limits. Supported `.mdc` globs can exclude a rule only if they miss every target. Root files, always-applied rules and uncertain matches stay in scope.

## Workflow

1. **Capture the story.** Preserve the user's goal, constraints, acceptance criteria, and explicit exclusions. Identify missing information as a sizing signal; do not invent requirements.
2. **Scan shallowly and read-only.** Inspect only enough of the repository to understand likely boundaries and existing conventions. Use at most one read-only explore sub-agent. Do not edit files, run implementation work, or produce a detailed architecture.
3. **Apply sizing heuristics.** Recommend **keep whole** when the story has one coherent user outcome, a small dependency surface, one verification path, and no useful independently releasable seam. Recommend **split** when it combines distinct outcomes, crosses several loosely coupled systems, contains risky migration or integration work, has materially different verification paths, or cannot fit a focused plan and review cycle.
4. **Propose thin vertical slices.** Each slice must deliver an observable outcome through the necessary layers and be independently testable. Order slices by dependency and risk. Do not propose horizontal slices such as “database,” “backend,” and “frontend” unless one is independently valuable to the user.
5. **Save and stop.** Write the assessment to `docs/stories/YYYY-MM-DD-<story-slug>.md`, using today's date and a concise kebab-case slug. Present the recommendation and wait for the user to choose a slice or keep the story whole. Do not start plan-build or implementation.

## Assessment format

```markdown
# Story Scope Review: <story title>

## Story as stated
<faithful summary of the request, constraints, and acceptance criteria>

## Recommendation
<Keep whole | Split> — <brief rationale>

## Sizing signals
- <evidence from the story or shallow repository scan>

## Proposed slices
| Order | Slice | User-visible outcome | Scope boundary | Verification |
|---|---|---|---|---|
| 1 | <slice name> | <observable value> | <included boundary> | <how it is proven> |

## Deferred items
- <work intentionally left for later slices or outside this story>

## Suggested next step
<ask the user to select one slice or approve keeping the story whole>
```

If the recommendation is **keep whole**, the Proposed slices section may contain one row representing the complete story. Keep uncertain requirements visible rather than silently resolving them.

## Handoff to plan-build

After the user chooses:

- **Keep whole:** pass the original story text to `rpbw` or `rewrite_plan_build_workflow`.
- **Choose a slice:** pass only that slice's complete text—outcome, boundary, constraints, dependencies, and verification—to `rpbw` or `rewrite_plan_build_workflow`. Do not append the other slices as current scope.
- Preserve the requested profile. Use `profile: "standard"` for `RPBW` or an unspecified profile and `profile: "enhanced"` for `RPBW+`. Standard proceeds to the rewrite. Enhanced asks a focused question and waits only if the request leaves a material product choice that only the user can resolve. Repository facts wait for approved research.
- Neither scope selection nor a clarification reply (even `yes` or `go`) approves a phase. When the request is sufficiently specified, show the rewritten workflow and Gate 0, then wait for a fresh `yes` or `go` at each gate. Gate 0 approves research only, Gate 1 approves planning only, and Gate 2 approves execution only after all open decisions are resolved.

Examples:

- **Split:** “Use slice 1: users can create and verify an account; exclude profile editing and organization membership. RPBW this slice.” The remaining slices stay deferred in the story assessment.
- **Keep whole:** “Keep the notification-preference story whole. RPBW the original story with the constraints captured in this assessment.”

Integration flow:

`story-scope-review` → user selects a slice or keeps the story whole → `rpbw` / `rewrite_plan_build_workflow` receives only the selected scope → user confirms each gate.

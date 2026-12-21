---
name: rpbw
description: Use when a message starts with plain RPBW for Standard or the literal "RPBW-AUTO:" for opt-in profile selection. RPBW+ belongs to rpbw-plus.
---

# RPBW

`RPBW` is the chat shorthand for the local MCP tool `rpbw`, an alias of `rewrite_plan_build_workflow`. It packages a task as a three-phase Research → Plan → Execute workflow with explicit approval gates.

## Recognize the invocation

Match the shortcut at the start of the message. Check the distinct forms before plain `RPBW`.

- Defer the literal `RPBW-RESUME:` to `rpbw-handoff`. A plain `RPBW Resume …` still selects Standard.
- Defer the literal `RPBW-REVIEW-PLAN:` to `review-plan`. A plain `RPBW Review …` still selects Standard.
- Defer the literal `RPBW-REVIEW-IMPL:` to `review-implementation`. A plain `RPBW Review …` still selects Standard.
- Defer the literal `RPBW-DEBUG:` to `debug-workflow`. Plain `RPBW Debug …` still selects Standard.
- Only the literal `RPBW-AUTO:` opts in. `RPBW-AUTO: Change only the heading from Help to Support.` requests Auto.
- Defer `RPBW+` to `rpbw-plus`. `RPBW+: Change only the heading from Help to Support.` stays Enhanced.
- Plain `RPBW` followed by whitespace, a colon or the end of the message always uses Standard, even for migrations. For `RPBW AUTO is the label to replace.` keep `AUTO is the label to replace.` as the prompt.

Remove only the shortcut and separator. Preserve the remaining text, including later lines. If `RPBW` or `RPBW-AUTO:` has no task beyond whitespace, ask for a task without calling a tool.

## Call the local tool

For Auto, check that the tool's advertised `profile` enum includes `"auto"`. If absent or rejected, stop and request a server upgrade or an explicit choice of a supported profile. Never silently retry with another profile or omit the field.

Call `rpbw` or `rewrite_plan_build_workflow` with the following arguments.

- `profile`: `"standard"` for plain RPBW or `"auto"` for the opt-in.
- `prompt` holds the extracted task text.
- `language` is the affected area's implementation language or the repository's primary language, using available context.
- `project_root` is the absolute workspace path.
- Omit `target_paths` for plain RPBW. For Auto, include it only when all affected files, including new ones, are already known without research. Use a nonempty list of project-relative paths. Otherwise omit it. Only Enhanced filters rules by target.

## Resolve Auto before research

The server uses a narrow local English grammar. It can select Standard for the heading edit above or Enhanced for `Migrate two services.` Other wording, mixed requests or vague tasks like `Improve invoice export.` may need a choice. The server retains no state.

If unresolved, ask only “Which profile should I use, Standard for bounded edits or Enhanced for extra verification?” and wait. This clarification-only v3 response has `hasProjectRules: false`. Do not rewrite, split the task, research, plan, implement or offer Gate 0. A reply of `yes` or `go` leaves the choice pending.

On an explicit choice or override before Gate 0 approval, discard the old pack. Reissue the same tool call with the original `prompt`, `language`, `project_root` and complete `target_paths` if supplied. Change only `profile` to `"standard"` or `"enhanced"` to regenerate instructions and project rules. Keep clarifications separately in chat and incorporate them into the new rewrite. Require fresh Gate 0 approval.

## Continue with gates

Follow the resolved pack in full. Standard goes straight to the rewrite. For Enhanced, follow `rpbw-plus` from “Continue with gates” onward, including baseline checks, evidence, recovery and independent final review. Only for Enhanced, if a material product choice requires the user’s input, ask one focused question and wait before rewriting. Leave repository facts for approved research.

1. Present the rewrite without a preamble. For Auto, including after reissue, use **Part A** to show the final profile, explain the reason (or that the user chose it) and offer to switch to the other profile before research.
2. In Part B ask exactly “Gate 0: Reply yes or go to begin read-only research.” Then stop.
3. In Phase 1, perform read-only research and stop at **Gate 1**.
4. After approval, write the Phase 2 plan. Resolve every Open Decision before offering **Gate 2**.
5. Start Phase 3 only after the user explicitly approves Gate 2.

Approval applies to the current gate only. Wait for a new message containing only `yes` or `go`, ignoring case and surrounding whitespace. An invocation, earlier approval or silence never counts. Selection, clarification and override never approve a gate or start a phase, even with `yes` or `go`.

## Agent handoff

Record only the final profile (`standard` or `enhanced`) in the plan and any explicitly requested handoff. Resume without reclassification. If unresolved, keep the choice pending with its question and no approval. Changing profile after approval requires a fresh workflow and approvals.

The plan uses passive sizing and creates no file for a handoff by default. Save one only when the user explicitly requests a handoff.

If the user asks to hand work to a new agent or fresh chat, use `rpbw-handoff` for the active outgoing or incoming workflow.

## When not to use

- To resume from a handoff: use `rpbw-handoff`.
- To run a read-only review of an existing plan before Gate 2: use `review-plan` (`RPBW-REVIEW-PLAN:`).
- To run a read-only acceptance review of completed implementation work: use `review-implementation` (`RPBW-REVIEW-IMPL:`).
- To diagnose a defect read-only, use `debug-workflow` (`RPBW-DEBUG:`).
- To size or split a large or ambiguous story: use `story-scope-review` first.
- To improve a prompt without a research-plan-execute workflow: use the simple rewrite tool.
- To implement directly when the user did not invoke or request plan-build.

Example:

```text
RPBW:
Add CSV export to the existing report page. Preserve active filters,
stream large exports, and cover authorization and cancellation.
```

This calls `rpbw` with the task after the first line, the inferred project language, and the absolute workspace path, then presents the rewrite and Gate 0.

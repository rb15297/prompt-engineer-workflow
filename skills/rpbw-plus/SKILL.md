---
name: rpbw-plus
description: Use when the user explicitly invokes RPBW+ to turn a bounded task into a gated research-plan-build workflow.
---

# RPBW+

`RPBW+` is the chat shorthand for the local MCP tool `rpbw`, an alias of `rewrite_plan_build_workflow`. It packages a task as a three-phase Research → Plan → Execute workflow with explicit approval gates.

## Recognize the invocation

Match the literal plus sign. Plain `RPBW` belongs to the Standard skill. If Enhanced is unavailable, stop and request a server upgrade instead of silently switching profiles.

- If the user sends only `RPBW+` (ignoring surrounding whitespace), ask what they want to plan-build. Do not call the tool yet.
- If the user sends `RPBW+ <task>`, `RPBW+: <task>`, or puts task text on lines after `RPBW+`, treat all text after the shorthand as the prompt.
- Preserve the task's requirements and boundaries. Remove only the shorthand and separator; do not silently broaden the scope.

## Call the local tool

Call the MCP tool `rpbw` with:

- `profile`: `"enhanced"`;
- `prompt`: the extracted task text;
- `language`: the primary implementation language inferred from the repository and task;
- `project_root`: the absolute path of the current workspace.

Include optional `target_paths` only when the request already identifies **all** affected files. Use a nonempty list of project-relative file paths, including new files. Omit it when uncertain to load all rules within the size limits. Do not research files before Gate 0 to fill this field. The loader skips only `.mdc` rules whose supported globs miss every target. Root files, always-applied rules and uncertain matches stay in scope.

Ordinary `RPBW+` stays Enhanced: still call `rpbw` with `profile`: `"enhanced"` and no `contract_mode` flag. On an explicit trial request, call `listTools()`, confirm the advertised plan-build schema includes `contract_mode`, then send `contract_mode`: `true` with `profile`: `"enhanced"`. If the field is absent, the call is rejected or the returned instructions lack the trial marker, explain the upgrade and let the user choose ordinary Enhanced. Never silently downgrade an active trial. Do not send the flag with Standard, Auto, or an omitted profile.

For a mixed-language repository, infer the language from the affected area; when the task does not identify an area, use the repository's primary implementation language. The tool is a local prompt packager and does not call an external LLM.

## Continue with gates

After the tool returns, follow its instructions. If the request leaves a material product choice that only the user can make and you cannot infer the answer, ask one focused question and wait. Save repository facts for approved Phase 1 research. A clarification reply, even `yes` or `go`, never approves a gate.

1. As soon as the request is sufficiently specified, present the rewritten prompt with any clarification incorporated.
2. Present **Gate 0** and stop. Do not begin Phase 1 until the user replies with an explicit `yes` or `go`.
3. In Phase 1, run only feasible read-only baseline checks. Report the baseline in chat. Defer checks that write files and mark every unrun check `not run` with the reason. Stop at **Gate 1**.
4. After approval, write the Phase 2 plan. Resolve every Open Decision before offering **Gate 2**.
5. Start Phase 3 only after the user explicitly approves Gate 2. Run deferred baseline checks as soon as authorized, before implementation edits, and update the baseline.

Approval applies to the current gate only. Wait for a new message containing only `yes` or `go`, ignoring case and surrounding whitespace. The initial `RPBW+` invocation, earlier approval, silence, or a general expression of interest cannot approve later gates.

## Evidence in the plan

For a requested trial, save `Profile: enhanced` and `Enhanced contract trial` on separate lines above Goal. Verify both in the dated plan before offering Gate 2. Keep them through evidence updates and handoffs.

Keep the ten plan sections in order. Use two existing sections for evidence.

- **Research context** records the baseline as `Revision | Command | Outcome | Existing failure or reason deferred`.
- **Acceptance criteria** uses `ID | Original requirement | Task | Check | Result | Evidence`. Preserve the original text alongside approved clarifications and split compound requests into one row per independently verifiable obligation. Give each row a stable ID, task and check. Mark pending results `not run` and update results and evidence after each check. Checked tasks alone do not prove completion.

## Phase 3 verification

For trial tasks, confirm that the assigned builder is the sole writer for the task and its paths before each edit, including retries and resumed work. Stop before editing and escalate to the user if ownership is missing or ambiguous or a second writer is active. The parent alone updates workflow documents. Reviewers are read-only.

Run the relevant build and tests after each task, followed by spec-compliance and then code-quality reviews. Check off only tasks that pass all three steps.

- Report any failure immediately and pause dependent work. Compare it with the baseline to distinguish a new regression, an existing issue or an environment blocker. Never weaken tests or hide or excuse existing failures.
- Escalate scope changes and unplanned tradeoffs immediately. Repair only within approved scope and rerun affected checks and reviews. Resume only with fresh passing evidence. After two unsuccessful attempts on the same failure, stop and give the user both attempts, outputs and impact.
- Before drafting the PR summary, rerun every acceptance command. Once all pass, have a fresh independent reviewer compare the original request and approved decisions with the diff, check results and every Acceptance criteria row. Look for requirements omitted from the plan. After fixes, repeat affected checks and reviews, all acceptance commands and the independent review.
- Block the summary and completion for omissions, unresolved findings or missing or stale evidence. Save the PR summary before declaring completion.

## Agent handoff

Record `enhanced` in the plan and any explicitly requested handoff. Resume with the same profile.

Use **Agent handoff** for passive sizing only. Suggest boundaries after task checks and reviews. Create no file by default.

Use `rpbw-handoff` to save a checkpoint only when the user explicitly requests a handoff. If there is no plan, record the original request and pending gate. Include the branch, SHA, working changes, approved gates, plan revision, completed tasks, pending checks and reviews, evidence with its revision, blockers and exact next action.

When asked to resume, follow `rpbw-handoff`. Reconcile repository state, plan checkboxes, evidence and approvals. Report material discrepancies before editing. Routine checkbox and evidence updates keep verified approvals intact. For changed scope, a new tradeoff or uncertain approval, stop and seek fresh approval at the affected gate. Unresolved Open Decisions still block Gate 2 and Phase 3.

## When not to use

- To resume from a handoff: use `rpbw-handoff`.
- To size or split a large or ambiguous story: use `story-scope-review` first.
- To improve a prompt without a research-plan-execute workflow: use the simple rewrite tool.
- To implement directly when the user did not invoke or request plan-build.

Example:

```text
RPBW+:
Add CSV export to the existing report page. Preserve active filters,
stream large exports, and cover authorization and cancellation.
```

This calls `rpbw` with the task after the first line, the inferred project language, and the absolute workspace path, then presents the rewrite and Gate 0.

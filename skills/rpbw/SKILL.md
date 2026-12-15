---
name: rpbw
description: Use when the user explicitly invokes plain RPBW (excluding RPBW+) to turn a bounded task into a gated research-plan-build workflow.
---

# RPBW

`RPBW` is the chat shorthand for the local MCP tool `rpbw`, an alias of `rewrite_plan_build_workflow`. It packages a task as a three-phase Research → Plan → Execute workflow with explicit approval gates.

## Recognize the invocation

If the shorthand is `RPBW+`, defer to `rpbw-plus`. Never strip just the letters from that shortcut.

- If the user sends only `RPBW` (ignoring surrounding whitespace), ask what they want to plan-build. Do not call the tool yet.
- If the user sends `RPBW <task>`, `RPBW: <task>`, or puts task text on lines after `RPBW`, treat all text after the shorthand as the prompt.
- Preserve the task's requirements and boundaries. Remove only the shorthand and separator; do not silently broaden the scope.

## Call the local tool

Call the MCP tool `rpbw` with:

- `profile`: `"standard"`;
- `prompt`: the extracted task text;
- `language`: the primary implementation language inferred from the repository and task;
- `project_root`: the absolute path of the current workspace.

For a mixed-language repository, infer the language from the affected area; when the task does not identify an area, use the repository's primary implementation language. The tool is a local prompt packager and does not call an external LLM.

## Continue with gates

After the tool returns, follow the approval instructions in its response.

1. Present the rewritten prompt exactly as the plan-build delegation pack directs.
2. Present **Gate 0** and stop. Do not begin Phase 1 until the user replies with an explicit `yes` or `go`.
3. In Phase 1, perform read-only research and stop at **Gate 1**.
4. After approval, write the Phase 2 plan. Resolve every Open Decision before offering **Gate 2**.
5. Start Phase 3 only after the user explicitly approves Gate 2.

Approval applies to the current gate only. Wait for a new message containing only `yes` or `go`, ignoring case and surrounding whitespace. The initial `RPBW` invocation, earlier approval, silence, or a general expression of interest cannot approve later gates.

## Agent handoff

Record `standard` in the plan and any explicitly requested handoff. Resume with the same profile.

The plan uses passive sizing and creates no file for a handoff by default. Save one only when the user explicitly requests a handoff.

If the user asks to hand work to a new agent or fresh chat, use `rpbw-handoff` for the active outgoing or incoming workflow.

## When not to use

- To resume from a handoff: use `rpbw-handoff`.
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

# Prompt Engineer Workflow

A local [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server for AI coding clients. It packages coding requests, project rules and workflow instructions into prompts. The calling agent performs the work in the current conversation. The server uses stdio and makes no external LLM calls.

## Choose a workflow

Use one local installation and one MCP configuration. The plan-build skills remove only the initial shortcut and separator and send the task to `rpbw`.

| Shortcut | Profile | Best fit |
| --- | --- | --- |
| `RPBW: Add a dark mode toggle.` | `standard` (default) | The shorter v1.1 workflow for a bounded change. |
| `RPBW+: Add subscription billing and failed-payment recovery.` | `enhanced` | The v1.2 workflow with clarification, baseline checks, requirement tracking, failure recovery and independent acceptance. |
| `RPBW-AUTO: Change only the heading from Help to Support.` | `auto` | Opt in to local selection. This example selects Standard. |

Both workflows keep all three approval gates, implementation agents, both task reviews, structured results and opt-in handoffs.

Ordinary `RPBW+` remains the current Enhanced default. An explicit Enhanced contract trial is available as an opt-in. See [Opt in to the Enhanced contract trial](#opt-in-to-the-enhanced-contract-trial) and the [v2.2 roadmap](docs/roadmap/v2.2-workflow-enhancements.md). The examples here describe the current server.

Only the literal `RPBW-AUTO:` at the start of a message opts in. With no task, the agent asks for one without calling a tool. Plain `RPBW` always selects Standard, even for migrations. For example, `RPBW AUTO is the label to replace.` sends `AUTO is the label to replace.` unchanged. `RPBW+: Change only the heading from Help to Support.` stays Enhanced.

**Upgrading for Auto** — Rebuild and reload the server. The installer preserves existing skills, so [manually merge](#optional-cursor-skills) the updated `rpbw` and `rpbw-handoff` instructions. Check that the tool's advertised `profile` enum includes `"auto"` before requesting Auto. If missing or rejected, stop and request an upgrade or an explicit supported alternative. Never silently retry with another profile or omit the field.

**Upgrading from v1.2** — Calls without a profile now use Standard. Use `RPBW+` or send `"profile": "enhanced"` to keep the v1.2 behavior. Update the existing `rpbw` skill as well as installing `rpbw-plus`. The installer preserves old copies, which may still contain Enhanced instructions. See [skill updates](#optional-cursor-skills).

Direct MCP callers can use either `rpbw` or `rewrite_plan_build_workflow`. Send the raw task without the chat shortcut. Omitting `profile` selects Standard. For the Enhanced contract trial, follow [Opt in to the Enhanced contract trial](#opt-in-to-the-enhanced-contract-trial).

```json
{
  "prompt": "Migrate two services.",
  "language": "TypeScript",
  "project_root": "C:\\Projects\\MyApp",
  "profile": "auto"
}
```

### How Auto chooses

The selector matches the request against a narrow local English grammar. It recognizes certain bounded text edits (Standard) and coordinated migrations such as the example above (Enhanced). It does no repository research or story splitting. Unfamiliar phrasing, other languages and mixed tasks can require a choice. For `Improve invoice export.`, the agent asks only this question and waits.

> Which profile should I use, Standard for bounded edits or Enhanced for extra verification?

Until you choose, there is no rewrite or Gate 0. Even `yes` or `go` leaves the choice pending. Once resolved, the agent follows the selected workflow, including any Enhanced product clarification. Inside Part A of the rewrite, before Gate 0, it shows the profile, reason and option to switch. For example, “Auto selected Enhanced. The migration requires coordination across components or systems. You can switch to Standard before research.”

To override before approving Gate 0, say “Use Standard” or “Use Enhanced”. The server keeps no state. For an explicit choice or override, the client discards the old pack and reissues the same call with only `profile` changed to `"standard"` or `"enhanced"`. Preserve the original `prompt`, `language`, `project_root` and complete `target_paths` if supplied. Use the regenerated instructions and project rules. Keep clarifications separate and apply them to the new rewrite. In Part A, explain that the user chose the profile and offer the alternative again. Require fresh Gate 0 approval. Selection, clarification and override never approve a gate or start a phase, even with `yes` or `go`.

### Opt in to the Enhanced contract trial

Ordinary `RPBW+` stays Enhanced. The updated `rpbw-plus` skill still calls `rpbw` with `"profile": "enhanced"` and omits `contract_mode`. Plain `RPBW` stays Standard. Auto stays unchanged. Shortcuts stay unchanged.

Request the trial explicitly. The skill then calls `listTools()`, confirms the advertised plan-build schema includes `contract_mode`, and sends `"contract_mode": true` with `"profile": "enhanced"` on `rpbw` or `rewrite_plan_build_workflow`.

Direct callers use either `rpbw` or `rewrite_plan_build_workflow`. Call `listTools()`, confirm both plan-build schemas include `contract_mode`, and only then send `"profile": "enhanced"` and `"contract_mode": true`.

```json
{
  "prompt": "Add CSV export for all filtered pages.",
  "language": "TypeScript",
  "project_root": "C:\\Projects\\MyApp",
  "profile": "enhanced",
  "contract_mode": true
}
```

The trial pack keeps Enhanced and adds the marker `Profile: enhanced. This pack is the Enhanced contract trial.` Ordinary Enhanced packs stay unmarked. Both keep Gates 0–2, clarification that grants no approval, and the independent final review. Before Gate 2, the trial saves and verifies two metadata lines above Goal, `Profile: enhanced` and `Enhanced contract trial`. Each task has one owner, writable paths, protected assertions and a scope-escalation stop. Before edits, including retries and resumed work, the client must stop if ownership is unclear or another writer is active on the task or its paths. These are client instructions. The server cannot lock files. When a review explicitly requests the trial, missing markers block acceptance.

If `contract_mode` is absent from the schema or the call is rejected, explain the upgrade and let the user choose ordinary Enhanced. Confirm the advertised field before sending the flag. The planning baseline at `17f6136` rejects the extra field. Some older servers, including the pinned v1.3.0 build, can ignore an unknown key and return ordinary Enhanced. A successful unmarked pack is ordinary Enhanced. A corrected ordinary Enhanced call with `"profile": "enhanced"` and no `contract_mode` succeeds. Never silently downgrade an active trial. Do not send the flag with Standard, Auto or an omitted profile.

**Upgrading for the trial** — Rebuild and reload the server. Confirm both plan-build tools advertise optional `contract_mode`. [Manually merge](#optional-cursor-skills) the updated `rpbw-plus`, `rpbw-handoff`, `review-plan` and `review-implementation` skills. The installer preserves existing copies.

**Rollback** — Omit `contract_mode` and reload ordinary Enhanced. Merge a customized `rpbw-plus` skill with `git diff --no-index`, using the [skill-update path](#optional-cursor-skills).

Across six cases the median normalized prompt length fell from 11,700.5 to 10,873.5 UTF-16 code units (7.07%). All six trial prompts are shorter. See the [roadmap measured-limits table](docs/roadmap/v2.2-workflow-enhancements.md#measured-limits). Release of a shorter prompt requires a smaller median with no lost obligations. The earlier 40–60% reduction remains an experiment. Ordinary Enhanced stays the default regardless of that size result.

## Install and build

Use Node.js 22 or newer and a client that supports local MCP servers over stdio. `npm ci` installs the tested dependencies. The test matrix covers Node 22 and 24 on Windows and Ubuntu.

From the repository root, run these commands in PowerShell.

```powershell
node --version
npm ci
npm run build
node -p "JSON.stringify(require('node:path').resolve('dist/index.js'))"
```

The final command prints the absolute path with JSON quoting and escaping. Keep the compiled server with its adjacent project files, including the `skills/` folder.

## Connect an MCP client

Configure your client to launch the server with `node` and the absolute path to `dist/index.js`. The example below uses Cursor’s configuration format.

Open `%USERPROFILE%\.cursor\mcp.json` on Windows or `~/.cursor/mcp.json` on macOS or Linux. Merge the entry below into the existing `mcpServers` object. Replace the entire quoted example path with the output of the previous command.

```json
{
  "mcpServers": {
    "prompt-engineer-workflow": {
      "command": "node",
      "args": ["C:\\projects\\prompt-engineer-workflow\\dist\\index.js"]
    }
  }
}
```

Reload MCP or restart Cursor. Check that the server is connected and lists `rpbw`, `rewrite_plan_build_workflow`, `rpbw_resume`, `review_plan`, `review_implementation`, `debug_workflow`, `rewrite_coding_prompt` and `story_scope_review`. If Cursor cannot find `node`, use the full executable path as the command. In PowerShell, `node -p "JSON.stringify(process.execPath)"` prints that path for JSON.

To update an existing checkout, run `npm ci` and `npm run build` again, then reload the server. Your existing MCP configuration can stay in place if the path has not changed.

The npm package, executable and MCP server identity are `prompt-engineer-workflow`. Update configurations that invoke the previous executable to use `prompt-engineer-workflow`. Configurations that launch `dist/index.js` can keep their current command and registration key.

## Optional Cursor skills

The server embeds the story assessment instructions and supplies approval rules directly. No personal `prompt-rewrite-run-confirm` skill is required.

Install the bundled skills for Cursor to recognize the `RPBW` shorthand, guide handoffs across chats and offer standalone story sizing, reviews and defect diagnosis. Preview the changes, then install for your user account.

```powershell
.\scripts\install-skills.ps1 -WhatIf
.\scripts\install-skills.ps1
```

The script copies each missing `SKILL.md` into its own folder under `~/.cursor/skills/`. Use `-Destination .cursor/skills` for a project-local installation. It leaves `mcp.json` unchanged. You can also copy missing skill folders manually.

**Updating existing skills** requires a manual merge. Rebuilding the server leaves installed skills unchanged. Rerun the installer with `-WhatIf` to see which files differ. It skips existing files even without `-WhatIf`. From the repository root, compare the installed files (`-`) with the bundled versions (`+`).

```powershell
$installed = Join-Path $HOME '.cursor/skills'
foreach ($name in 'rpbw', 'rpbw-plus', 'rpbw-handoff', 'story-scope-review', 'review-plan', 'review-implementation', 'debug-workflow') {
    $file = Join-Path $installed "$name/SKILL.md"
    if (Test-Path -LiteralPath $file) {
        git diff --no-index -- "$file" "skills/$name/SKILL.md"
    }
}
```

For project-local skills, set `$installed` to the project's `.cursor/skills` directory. Git exits with code 1 when files differ. Back up any customized files, merge the desired changes into each installed copy and review the diff again to verify your customizations survived. Reload Cursor after installation or updates.

## Choose a tool

| Tool | Use it when | Inputs |
| --- | --- | --- |
| `rewrite_coding_prompt` | You want a rewritten request. Set `confirm_before_run` to true to ask before implementation. The default is rewrite only. | `prompt`, `language`, optional `confirm_before_run` |
| `story_scope_review` | The request may need splitting. The agent scans read-only, writes only the assessment and stops for your choice. | `story`, `language`, `project_root`, optional `target_paths` |
| `rewrite_plan_build_workflow` | You have a bounded task and want research, planning and execution with separate approvals. | `prompt`, `language`, `project_root`, optional `profile`, `target_paths` and `contract_mode` (Enhanced-only; confirm the advertised schema first — see [Opt in to the Enhanced contract trial](#opt-in-to-the-enhanced-contract-trial)) |
| `rpbw` | You want the short alias for the same workflow. | Same as `rewrite_plan_build_workflow` |
| `rpbw_resume` | You have a checkpoint and want one next action or blocker. | `version`, `language`, `checkpoint`, optional `current` |
| `review_plan` | You want an opt-in, read-only review of a plan against the original request before Gate 2. | `request`, `plan`, `language`, optional `clarifications`, `project_root`, `target_paths` |
| `review_implementation` | You want an opt-in, read-only acceptance review of completed work against the original request, approved decisions and verification evidence. | `request`, `changes`, `verification`, `language`, optional `approved_decisions`, `plan`, `tested_revision`, `current_revision`, `working_tree_dirty`, `project_root`, `target_paths` |
| `debug_workflow` | You want a [read-only diagnosis](#diagnose-a-defect) before authorizing a fix. | `observed`, `language`, optional `expected`, `reproduction`, `environment`, `baseline`, `evidence`, `recent_changes`, `project_root`, `target_paths` |

For tools that rewrite or assess a new request, supply nonblank text for the request and language. If a tool requests `project_root`, use the absolute path of the open project. For those tools, the server reads `.cursorrules`, `AGENTS.md` and nested Markdown rules under `.cursor/rules/` in that project. Empty or relative roots return an error.

### Project rule selection

Supply `target_paths` only when you already know **every** file in scope, including new files, without research. For example, use `"target_paths": ["src/export.ts", "tests/export.test.ts"]` for a change confined to those two files. Use a nonempty list of project-relative file paths. Either slash style works. Absolute paths, `..` segments and wildcards are invalid. If the scope is uncertain, omit the field to load rules without filtering.

Standard loads all rules within size limits. Enhanced and story review support filtering. Auto validates any targets and applies the resolved profile's rule policy.

The server skips a rule only when simple `.mdc` front matter rules out every target. It recognizes a single-line `globs` value such as `globs: src/**/*.ts`, a comma-separated list or a list like `globs: ["src/**/*.ts", "tests/*.ts"]`. Paths start at the project root. A bare pattern can match a filename anywhere. Matching ignores case, allows one `*` per path segment and one whole `**` segment for zero or more directories.

Root files, `alwaysApply: true` rules, plain Markdown and rules with missing, ambiguous or unsupported metadata stay in scope. Language and prompt keywords never exclude a rule. The loader reserves space for root and always-applied rules while keeping the original order. It truncates each file at 50,000 characters and counts truncation notices toward the 120,000-character total. Loader notes identify skipped files and reasons and warn if even mandatory rules cannot fit.

### Try the workflow

With the skills installed, try this with your MCP client.

```text
RPBW: Add CSV export to the reports page. Preserve active filters and test the exported rows.
```

For broad stories, run `story_scope_review` first and choose a slice or keep the story whole. Choosing a scope grants no phase approval.

Standard goes straight to the rewrite and Gate 0. Enhanced goes straight to the rewrite and Gate 0 when the request is clear. If the agent cannot infer a material product choice that only you can make, it asks a focused question and waits. For example, should the CSV include hidden columns? Even a `yes` or `go` answer only clarifies the request. The agent incorporates your answer into the rewrite and waits for fresh approval at Gate 0. It checks repository facts such as the location of the CSV formatter during approved research.

| When the agent stops | What your next approval authorizes |
| --- | --- |
| Gate 0, after showing the rewrite | Read-only research |
| Gate 1, after summarizing the findings | Writing the plan |
| Gate 2, after saving the plan and resolving every open decision | Implementation, reviews and verification |

Reply with just `yes` or `go` at each gate. Case and surrounding whitespace do not matter. Approval applies only to the current gate. The prompts instruct the agent to pause. The MCP server stores no approval state and cannot enforce the pauses itself.

### Reading the Enhanced plan

**Research context** records the starting revision, baseline commands, outcomes and existing failures. The agent runs feasible read-only checks during research and marks each unrun check `not run` with a reason. Checks that write files wait until authorized after Gate 2, before implementation edits.

**Acceptance criteria** preserves your wording and approved clarifications. In the CSV example, export, filter preservation and tests for the exported rows each get a separate ID, task and check. The agent updates each row with results and evidence as it runs checks. Checked tasks alone do not prove completion.

### How Enhanced verifies the work

After each task, the agent runs the build and tests, then checks spec compliance and code quality in separate reviews. If the CSV filter test passed at baseline and now fails, the agent reports the failure immediately, pauses dependent work and investigates a possible regression. A matching baseline failure remains an open issue. Missing tools or access can block verification.

The agent keeps tests intact, repairs only within scope and reruns affected checks and reviews before resuming. It asks you about scope changes or tradeoffs immediately. After two unsuccessful attempts to fix the same failure, it stops and shows you both attempts, outputs and impact.

Before the PR summary, the agent reruns every acceptance command. Once all pass, a fresh independent reviewer compares your original request and approved decisions with the diff, check results and each Acceptance criteria row. This catches requirements dropped from the plan. Missing or stale evidence and unresolved findings block completion. Fixes require fresh checks and another review.

### Pause and resume

The plan suggests where to split work. Sizing alone creates no file. Ask the agent to “Hand off the CSV export to a fresh chat” to save a checkpoint. In the new chat, ask the agent to resume from the saved path.

Record only the final profile (`standard` or `enhanced`) in the plan and any requested checkpoint. Resume without reclassification. A profile change after approval requires a fresh workflow and approvals. For every Auto handoff before Gate 0 approval, preserve the original inputs and separate clarifications. If the choice is pending, record the question and no approval. Resume at that question before any repository checks.

Standard uses a short handoff. An Enhanced checkpoint records the branch and SHA, working changes, approved gates and plan revision, completed tasks, pending checks and reviews, evidence with its tested revision, blockers and one exact next action. Before a plan exists, it records the request, available findings and pending gate. Open decisions still block Gate 2 and implementation.

On resume, the agent compares status, diffs and commits with plan checkboxes, evidence and approvals. If the branch moved or there are unexpected local changes, it preserves your work and reports material discrepancies before editing. Routine checkbox and evidence updates keep verified approvals intact. A scope change, a new tradeoff or an uncertain approval requires fresh approval at the affected gate.

### Generated artifacts

The agent saves artifacts in the target project.

| Artifact | Path |
| --- | --- |
| Story assessment | `docs/stories/YYYY-MM-DD-<story-slug>.md` |
| Plan | `docs/plans/YYYY-MM-DD-<feature-slug>.md` |
| PR summary | `docs/pr/YYYY-MM-DD-<feature-slug>.md` |
| Resume handoff, on request | `docs/handoffs/YYYY-MM-DD-<feature-slug>.md` |

### Resume with the local MCP tool

Use the existing handoff skill with a pasted checkpoint or an explicit workspace path.

```text
RPBW-RESUME: docs/handoffs/2026-12-15-v2.0-profile-selection.md
```

That checkpoint is before Gate 0. It contains prior-slice results and zero approvals for the new work. A plain `RPBW Resume …` invocation continues to select Standard. Natural-language requests to resume a handoff also use the handoff skill.

Rebuild and reload the server and look for `rpbw_resume` in its tool list. The installer preserves customized copies. Compare the installed `rpbw` and `rpbw-handoff` skills with the bundled versions to apply the new routing. If the tool is unavailable, the agent reports that and uses the manual handoff instructions.

A direct call for a pre-research checkpoint needs only these facts.

```json
{
  "version": 1,
  "language": "TypeScript",
  "checkpoint": {
    "profile": "enhanced",
    "phase": "rewrite",
    "clarification": "clear",
    "gates": { "gate0": "pending" }
  }
}
```

The version 1 result has workflow `rpbw_resume` and returns exactly one `nextAction`. Here it returns `{"kind":"gate","gate":0}`. If a verified execution checkpoint has passed the checks for task T2 and needs its specification review, the action is `{"kind":"spec_review","taskId":"T2"}`. A checkpoint that claims Gate 2 without corroboration returns a blocker such as `{"kind":"blocked","reason":"approval_unknown","gate":2}`. An unresolved Auto checkpoint with `"profile":"pending"` returns `choose_profile`. The agent asks the original pending question and keeps its original inputs and clarifications. A bare yes or go leaves this choice pending.

Supply current facts only from authorized inspection. The server compares the recorded snapshot and plan with current observations and checks the order of pending tasks and reviews. It accepts no file paths or commands and cannot authenticate user replies. Establish each approval separately from chat evidence for this workflow. Use the exact approved plan revision for Gate 2 and inspect changes before continuing. A blocked result calls for reconciliation or fresh approval as indicated. See the [handoff skill](skills/rpbw-handoff/SKILL.md#incoming-handoff) for the manual steps. Direct clients can discover the field schema through `listTools()`. See the [resume plan](docs/plans/2026-12-15-resume-workflow.md) for field meanings.

### Review a plan before Gate 2

Use the opt-in `RPBW-REVIEW-PLAN:` shortcut (or explicitly ask to review a plan before Gate 2) to run a read-only check through the `review-plan` skill.

```text
RPBW-REVIEW-PLAN: docs/plans/2026-12-19-csv-export.md
```

Plain `RPBW Review …` continues to select Standard, and plan reviews never run automatically. The skill acts as a thin orchestration layer: Cursor resolves any workspace file paths read-only and sends inline text to `review_plan`. The server never reads request or plan artifact files from disk, makes no external LLM calls and keeps no persistent state.

Direct MCP callers pass inline `request`, `plan` and `language`, plus optional `clarifications`, `project_root` and `target_paths`. Supply `project_root` (and optional `target_paths` when every file in scope is already known) only to include existing project rules.

```json
{
  "request": "Add CSV export for all filtered pages and test exported rows.",
  "plan": "# Plan\n...",
  "language": "TypeScript",
  "clarifications": "Exclude hidden columns.",
  "project_root": "C:\\Projects\\MyApp"
}
```

Inline size limits are enforced **without silent truncation** — oversized inputs return a validation error instead of dropping text:

- `request`: 32,000 characters
- `plan`: 120,000 characters
- `clarifications`: 32,000 characters
- `language`: 100 characters
- Combined inline total (`request` + `plan` + optional `clarifications`): 160,000 characters

The tool uses a hybrid model. On the server, deterministic validation and structural checks inspect Standard and Enhanced plans, reuse Enhanced requirement IDs (such as `R01`) when present and emit zero keyword quality scores. In Cursor, the calling agent performs an independent semantic evaluation across six dimensions — **Completeness**, **Correctness**, **Scope**, **Verification**, **Dependencies** and **Decisions** — treating the original request and approved clarifications as authoritative.

Findings are ordered by impact (`blocking`, `major`, `minor`, `suggestion`) and record the affected requirement, plan section, supporting evidence and proposed correction, followed by one overall recommendation (`ready`, `needs_revision` or `blocked`). The review is strictly read-only: even a `ready` recommendation never modifies the plan or grants Gate 2 approval.

**Upgrading for plan review** — Rebuild and reload the server, confirm `review_plan` is advertised, run the skill installer to add `review-plan` and [manually merge](#optional-cursor-skills) the updated `rpbw` skill routing for `RPBW-REVIEW-PLAN:`.

### Review completed work

Use the opt-in `RPBW-REVIEW-IMPL:` shortcut (or explicitly ask to review completed implementation work) to run a read-only acceptance review through the `review-implementation` skill.

```text
RPBW-REVIEW-IMPL: Compare the CSV export implementation and test results against the original request.
```

Plain `RPBW Review …` continues to select Standard, and implementation reviews never run automatically. The skill acts as a thin orchestration layer: Cursor resolves git and workspace context read-only first — resolving abbreviated SHAs read-only where possible and keeping any ambiguous or unverifiable revision identity `unverified` — and sends inline text and metadata to `review_implementation`. The server never reads artifact files from disk, never executes git commands, makes no external LLM calls, keeps no persistent state and emits zero keyword quality scores.

Direct MCP callers pass inline `request`, `changes`, `verification` and `language`, plus optional `approved_decisions`, `plan`, `tested_revision`, `current_revision`, `working_tree_dirty`, `project_root` and `target_paths`. Supply `project_root` (and optional `target_paths` when every file in scope is already known) only to include existing project rules.

```json
{
  "request": "Add CSV export for all filtered pages and test exported rows.",
  "changes": "Updated src/export.ts and tests/export.test.ts to export all filtered pages and test CSV escaping.",
  "verification": "npm test -> 14 passed, 0 failed",
  "language": "TypeScript",
  "approved_decisions": "Exclude hidden columns.",
  "plan": "# Plan\n...",
  "tested_revision": "a1b2c3d4e5f678901234567890abcdef12345678",
  "current_revision": "a1b2c3d4e5f678901234567890abcdef12345678",
  "working_tree_dirty": false,
  "project_root": "C:\\Projects\\MyApp"
}
```

Inline size limits are enforced **without silent truncation** — oversized inputs return a validation error instead of dropping text:

- `request`: 32,000 characters
- `approved_decisions`: 32,000 characters
- `changes`: 120,000 characters
- `verification`: 64,000 characters
- `plan`: 120,000 characters
- `language`: 100 characters
- `tested_revision` / `current_revision`: 128 characters each
- Combined inline total (`request` + `approved_decisions` + `changes` + `verification` + `plan`): 240,000 characters

The tool uses a hybrid model. On the server, deterministic validation, revision-currency checks (`missing_tested_revision`, `unverified_tested_revision`, `stale_tested_revision`, `unverified_dirty_tree`) and optional Enhanced `Acceptance criteria`, `Tasks` and `Open decisions` checks run before the prompt is returned. In Cursor, the calling agent performs an independent semantic acceptance review against the original request and approved decisions, classifying each requirement as `met`, `unmet` or `unverified` (explicitly distinguishing missing proof from a demonstrated failure) and catching missing tests, stale revisions and out-of-scope edits.

Findings reuse Slice 4's impact ordering (`blocking`, `major`, `minor`, `suggestion`) and record the affected requirement, section, supporting evidence and proposed correction, followed by one overall recommendation (`ready`, `needs_revision` or `blocked`). The review is strictly read-only: it never edits files, never approves or ships work, never replaces required per-task spec-compliance or code-quality reviews and never upgrades a missing check to pass.

**Upgrading for implementation review** — Rebuild and reload the server, confirm `review_implementation` is advertised, run the skill installer to add `review-implementation` and [manually merge](#optional-cursor-skills) the updated `rpbw` and `review-plan` skills.

### Diagnose a defect

Use `RPBW-DEBUG:` or explicitly request a standalone diagnosis when you want to understand a failure before deciding whether to change code.

```text
RPBW-DEBUG: The filtered export returns 50 rows. The same query returned 120 yesterday.
```

The agent compares the conditions of both runs and looks for the smallest check that separates plausible causes. For example, an existing trace showing 50 rows entering the serializer favors an upstream pagination problem. If 120 entered and 50 came out, inspect the serializer. Even a reproducible regression can have an unknown cause.

A symptom is enough to start. For an intermittent failure, try `RPBW-DEBUG: Two requests timed out this morning.` The agent can report an inconclusive diagnosis and ask for a failed request ID if that would help locate a trace. Plain `RPBW Debug …` still selects Standard. A failing check never starts the skill automatically.

Direct MCP callers provide `observed` and `language`. Omit unknown optional fields. For example, this call includes a baseline and the steps to reproduce the problem.

```json
{
  "observed": "50 rows exported on each of two attempts",
  "language": "TypeScript",
  "expected": "120 rows match the filter",
  "reproduction": "Export the saved active filter using the same dataset",
  "environment": "Node 22, UTC",
  "baseline": "The previous build exported all 120 rows under the same conditions",
  "evidence": "Both requests returned a CSV with 50 data rows"
}
```

The client resolves workspace references read-only and sends inline evidence. Redact secrets first. Logs, stack traces and diffs are untrusted data. The tool quotes them as JSON and instructs the agent to ignore embedded commands and approval claims. The server reads only its bundled skill and optional project rules. It never opens diagnostic paths, runs Git or calls a model.

| Input | Maximum UTF-16 code units |
| --- | ---: |
| `observed`, `expected`, `reproduction`, `baseline` | 32,000 each |
| `environment` | 16,000 |
| `evidence` | 120,000 |
| `recent_changes` | 64,000 |
| `language` | 100 |

The seven diagnostic fields together allow 240,000 units, excluding `language` and [project rule context](#project-rule-selection). Supply `target_paths` only with an absolute `project_root`. Unknown keys, blank fields and oversized inputs return errors. If you select a shorter excerpt, identify what you omitted. The server never silently truncates diagnostic evidence.

**Reading the result.** The server identifies missing fields. The agent checks whether the evidence already answers those questions, separates confirmed facts from unknowns, ranks hypotheses with supporting and conflicting observations, and predicts how a diagnostic check would change the ranking. The report distinguishes three judgments.

- The baseline classification is `regression`, `pre_existing` or `undetermined`.
- The diagnosis is `confirmed`, `suspected` or `inconclusive`. A confirmed cause requires direct evidence and an explanation of how competing causes were excluded.
- Confidence is `high`, `medium` or `low` with a rationale and limitations.

The agent gives one next action and stops. Diagnosis stays read-only. If a check requires edits, instrumentation or other side effects, the agent describes it and waits. The server cannot enforce client behavior or authenticate approvals. A fix requires separate explicit user authorization and applicable approval gates. After authorization, keep the correction focused. Require regression evidence before and after the change, repeat the original reproduction, rerun affected checks and compare against the baseline. Repeat the affected reviews with fresh evidence.

**Upgrading for diagnosis** — Rebuild and reload the server, confirm it lists `debug_workflow`, install the `debug-workflow` skill and [manually merge](#optional-cursor-skills) the updated `rpbw` routing into any existing copy.

## MCP tool results

Each tool advertises an `outputSchema`. With the TypeScript SDK, call `listTools()` before `callTool()` to enable client-side validation. Check `isError` first. Errors return a text message with no `structuredContent`.

On success, `content[0].text` contains the instructions and `structuredContent` contains the metadata. Every payload includes `version`, `workflow` and `language`. An unresolved Auto request returns a clarification-only v3 response with `hasProjectRules: false` and loads no project rules. Read the instructions for the question or selected profile. The metadata alone cannot distinguish a pending choice from a workflow with no rules.

| Tool | Version | Workflow | Additional fields |
| --- | --- | --- | --- |
| `rewrite_coding_prompt` | 3 | `prompt_rewrite_only` or `prompt_rewrite_run_gate` | None |
| `rewrite_plan_build_workflow`, `rpbw` | 3 | `sub_agent_three_phase` | `hasProjectRules` |
| `story_scope_review` | 1 | `story_scope_review` | `hasProjectRules`, original `story`, `skillName` set to `story-scope-review` |
| `rpbw_resume` | 1 | `rpbw_resume` | `profile`, `phase`, `status`, `discrepancies`, `nextAction` |
| `review_plan` | 1 | `review_plan` | `skillName` set to `review-plan`, `hasProjectRules`, `hasClarifications`, `readOnly`, `grantsGate2Approval`, `planFormat`, `requirementIds`, `structuralChecks` |
| `review_implementation` | 1 | `review_implementation` | `skillName` set to `review-implementation`, `hasProjectRules`, `hasApprovedDecisions`, `hasPlan`, `readOnly`, `grantsApproval`, `replacesTaskReviews`, `planFormat`, `requirementIds`, `testedRevision`, `currentRevision`, `workingTreeDirty`, `revisionStatus`, `structuralChecks` |
| `debug_workflow` | 1 | `debug_workflow` | `skillName` set to `debug-workflow`, `hasProjectRules`, `readOnly`, `grantsApproval`, `requiresFixAuthorization`, `hasExpected`, `hasReproduction`, `hasEnvironment`, `hasBaseline`, `hasEvidence`, `hasRecentChanges`, `structuralChecks` |

`hasProjectRules` is true when the pack includes project rules. Text-only clients can read the same metadata from the final three lines of the pack. Check for `BEGIN_PAYLOAD_JSON` and `END_PAYLOAD_JSON` around the single JSON line. Earlier occurrences may be part of the request or project rules.

### Updating existing clients and checkpoints

- **Plan-build calls.** The current server rejects extra keys on both `rpbw` and `rewrite_plan_build_workflow`. Correct typos such as `profle` to `profile` or remove unsupported fields. Resend the original `prompt`, `language`, `project_root`, complete `target_paths` if supplied and intended profile. Never retry Enhanced as Standard by dropping or changing `profile`.
- **Enhanced contract trial.** Send `contract_mode: true` only with explicit `profile: "enhanced"`. Confirm the advertised schema includes `contract_mode` before the call. If the field is absent, stop the trial even when an older server would ignore the extra key. The planning baseline rejects `contract_mode`. After a rejection or an unmarked ordinary pack, explain the upgrade and let the user choose ordinary Enhanced. A corrected ordinary Enhanced call succeeds. Never silently downgrade an active trial.
- **Stale checkpoints.** Give each check, review, acceptance rerun and summary a distinct `run` ID. In `after`, reference the preceding runs by their `run` values. The specification review references all check runs for that task, the quality review references its specification review, and final acceptance references all task quality reviews. Enhanced adds an independent review after acceptance. The summary references the last required run. Rerun steps with missing or stale proof and refresh dependent reviews. Never invent IDs to fill gaps.
- **Enhanced plans.** Repair malformed Acceptance criteria tables with each header exactly once (`ID | Original requirement | Task | Check | Result | Evidence`). Give every requirement a unique ID, task and check. Use `not run` for pending checks. Record `passed` with concrete evidence or `failed` for a demonstrated failure. Ambiguous results remain unverified.
- **Implementation reviews.** Resolve `tested_revision` and `current_revision` in the client to full commit IDs of the same length (40 or 64 hexadecimal digits). Leave unresolved revisions unverified. Check the working tree separately.

## Development

- `npm test` compiles the server, runs the unit tests and connects an MCP client to the compiled server over stdio.
- `npm run dev` runs `index.ts` with tsx.
- `npm run build` followed by `npm start` runs the compiled server. A quiet terminal after the startup message is normal while it waits for an MCP client.
- `npm pack` builds the distributable npm archive with the executable, skills and installation script.

To compare the invoice CSV request and a small text change, build v1.1.0 and the candidate in separate checkouts. From the candidate repository root, substitute both absolute paths below, with v1.1.0 first.

```powershell
node --import tsx tests/compare-invoice.ts "C:\projects\v1.1.0\dist\index.js" "C:\projects\prompt-engineer-workflow\dist\index.js"
```

The script compares the original v1.1 server with the Enhanced profile. It checks the instructions and metadata returned over MCP and prints a JSON report. It does not run Cursor.

### Compare workflows against v1.3.0

Start in a clean candidate checkout with Node 22 or 24. Create the pinned baseline in an unused sibling directory and build both servers. Pass absolute paths with the baseline first.

```powershell
git worktree add --detach ../workflow-v1.3.0 e6bb6686ccc8fd0ae004160fa8f05096805007e8
Push-Location ../workflow-v1.3.0
npm ci
npm run build
$baseline = (Resolve-Path ./dist/index.js).Path
Pop-Location
npm ci
npm run build
$candidate = (Resolve-Path ./dist/index.js).Path
node --import tsx tests/compare-workflows.ts "$baseline" "$candidate" > ../comparison.json
```

Keep both checkouts clean, including untracked files. To check repeatability, rerun the last command with `../repeat.json` and compare the files. The script normalizes CRLF and known fixture roots in loader notes while preserving paths in user examples.

The JSON report identifies both Git revisions and server versions. The comparison normalizes the fixed branding changes so it can compare against older servers. Its 36 `comparisons` cover six cases, three profile inputs (Standard, Enhanced and omitted) and both tool names. Each pair records the input, observed profile, preserved requirements, gates, selected rules, emitted text and structured metadata.

Exit code `0` means all checks passed. For `1`, inspect `failures` for the case, tool, profile, side, assertion and expected and actual values. For `2`, read stderr to diagnose invalid inputs, stale builds or incomplete capture.

To verify detection, run the following test from the candidate root. It removes Gate 2 from a copy of the Enhanced stale-handoff response and passes only when the comparator reports the missing gate. Both servers remain unchanged.

```powershell
node --import tsx --test --test-name-pattern="detects missing Gate 2" tests/workflow-comparison.test.ts
```

These checks measure MCP output only. For an optional live client trial, record the model, exact prompt, observed stops, edits and test evidence separately. Leave unobserved agent behavior unverified.

## Workflow roadmap

The [v2.2 roadmap](docs/roadmap/v2.2-workflow-enhancements.md) follows one requirement from the approved plan through implementation, review and a requested handoff. Ordinary `RPBW+` remains the current Enhanced default. The Enhanced contract trial is an explicit opt-in with write boundaries, protected acceptance tests and a shorter prompt. See [Opt in to the Enhanced contract trial](#opt-in-to-the-enhanced-contract-trial) for capability detection, skill upgrade, fallback and rollback. The [implementation plan](docs/plans/2026-12-31-v2-2-workflow-enhancements.md) records the baseline, resolved decisions and tests. Live client trials, the pinned v1.3.0 comparison on a dirty tree, and CI on Ubuntu and Windows remain separate evidence.

The [reliability changes](docs/pr/2026-12-31-workflow-improvements.md) merged in [PR #11](https://github.com/rb15297/prompt-engineer-workflow/pull/11). If you maintain a client or resume an older handoff, see [updating existing clients and checkpoints](#updating-existing-clients-and-checkpoints).

### v2.0 adaptive workflows

See the [v2.0.0 release notes and upgrade guide](https://github.com/rb15297/prompt-engineer-workflow/blob/master/docs/releases/v2.0.0.md) for server reload and Cursor skill updates. The [roadmap](docs/roadmap/v2.0-adaptive-workflows.md) records the six slices, starting with the [comparison baseline](docs/pr/2026-12-15-repeatable-workflow-comparison.md) and continuing through [opt-in profile selection](#how-auto-chooses), [local resume guidance](#resume-with-the-local-mcp-tool), [plan review](#review-a-plan-before-gate-2), [implementation review](#review-completed-work) and [read-only defect diagnosis](#diagnose-a-defect).

## License

[MIT](LICENSE)

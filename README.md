# Cursor Prompt Engineer Local

A local [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server that packages raw coding requests into structured delegation prompts for Cursor. It is a prompt packager, not an AI client: it calls no external LLM APIs, and Cursor's chat model executes the returned prompts in-thread.

## Requirements

- Node.js 18 or newer
- Cursor with MCP support

## Install and build

```powershell
npm install
npm run build
```

The compiled MCP server is written to `dist/index.js`.

## Connect it to Cursor

Add the server to `%USERPROFILE%\.cursor\mcp.json`. JSON paths on Windows require escaped backslashes:

```json
{
  "mcpServers": {
    "cursor-prompt-engineer-local": {
      "command": "node",
      "args": [
        "C:\\Users\\rossb\\source\\repos\\prompt-engineer-workflow\\dist\\index.js"
      ]
    }
  }
}
```

Preserve any other entries already in `mcpServers`. Restart Cursor (or reload MCP), then confirm that `cursor-prompt-engineer-local` is connected and exposes the four tools below.

## Tools

| Tool | Purpose |
| --- | --- |
| `story_scope_review` | Performs a read-only preflight to decide whether a story should be split into smaller vertical slices. |
| `rewrite_coding_prompt` | Rewrites a raw coding request into a clear, actionable prompt without adding a multi-phase workflow. |
| `rewrite_plan_build_workflow` | Produces a Research → Plan → Execute workflow with project-rule context and human approval gates. |
| `rpbw` | Short alias for `rewrite_plan_build_workflow`. |

## Recommended workflow

1. Run `story_scope_review` before planning. Split oversized stories into focused vertical slices when recommended.
2. Run `rewrite_plan_build_workflow` (or `rpbw`) for the accepted story.
3. Review the returned prompt and clear Gate 0 with `yes` or `go`.
4. Follow the generated Research → Plan → Execute phases. Each phase includes explicit gates; execution begins only after the plan is approved and all open decisions are resolved.

For a direct rewrite without the three-phase workflow, use `rewrite_coding_prompt`.

## Generated artifact paths

The plan-build workflow directs Cursor to save durable artifacts under the target project:

- Plan: `docs/plans/YYYY-MM-DD-<feature-slug>.md`
- PR summary: `docs/pr/YYYY-MM-DD-<feature-slug>.md`
- Optional resume handoff, only when requested: `docs/handoffs/YYYY-MM-DD-<feature-slug>.md`

## Companion skill

Generated prompts refer to the Cursor skill `prompt-rewrite-run-confirm` for confirmation-gate handling. That companion skill is not bundled with this repository; install or provide it separately in the Cursor environment where the generated prompt runs.

## Development

Run the TypeScript entry point directly with `tsx`:

```powershell
npm run dev
```

Build and run the compiled server:

```powershell
npm run build
npm start
```

The MCP server communicates over stdio, so normal startup waits for an MCP client connection.

## License

[MIT](LICENSE)

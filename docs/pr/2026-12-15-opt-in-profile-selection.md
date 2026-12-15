# Opt-in workflow selection

15 December 2026 · v2.0 slice 2 · [Plan and evidence](../plans/2026-12-15-opt-in-profile-selection.md)

## What changes for users

- Ask for help choosing a workflow with `RPBW-AUTO:` in chat or `"profile": "auto"` on either `rpbw` or `rewrite_plan_build_workflow`. Plain `RPBW` and omitted profiles still select Standard. `RPBW+` still selects Enhanced. Explicit choices take precedence.
- See the recommendation, reason and override option in the rewrite before Gate 0. A bounded heading edit can select Standard. A coordinated API and worker migration can select Enhanced.
- Keep control when the task is unclear. The selector recognizes a narrow set of English instructions. Unrecognized or mixed requests prompt one choice question before the rewrite. A choice, clarification or override grants no approval.
- Switch before research by asking for the other profile. The client reissues the original request with that profile, regenerates instructions and rules, and presents a fresh Gate 0. Requested handoffs retain the final profile or an unresolved question.

The server remains local and stateless. The existing v3 metadata is unchanged. Clients should read the returned instructions to distinguish a pending question from a resolved workflow with no project rules.

## Upgrade and compatibility

Rebuild the local server and reload the MCP connection. The installer preserves existing skills. Compare installed copies of `rpbw` and `rpbw-handoff` with the bundled instructions and incorporate the changes. Check the advertised profile enum for `auto`. The development build retains version 1.3.0. Older servers reject Auto.

## Verification

The tested candidate is `b5f0ea858229b1f3903a2e5a1dfd6ccca256a55d` on `codex/v2.0-opt-in-profile-selection`, based on `73aeab7`. The plan and this summary are documentation-only records following verification.

| Check | Outcome |
| --- | --- |
| Clean install, build and tests on Debian 13 x86_64 | Node 22.24.0 and 24.22.3 each passed 70/70, with no skips. |
| Node 24 focused checks | 59/59 existing and integration checks, 5/5 selector checks and strict no-emit TypeScript checks passed. |
| Pinned v1.3.0 comparison at `e6bb668` | All 36 pairs matched on both runs. Reports were byte-identical. Every comparison record matched the pre-change baseline. |
| Historical v1.1.0 at `d622157` | Both invoice and control cases passed. |
| Missing Gate 2 negative test | Detected the intended regression. |
| Package previews | Both contained all 16 baseline paths plus the selector and its source map. No new dependencies. |
| Reviews | All four tasks passed specification and code-quality reviews in order. Independent acceptance found no omissions or unresolved findings. |

## Remaining release evidence

The checks cover emitted MCP instructions and bundled skill text. Live Cursor behavior, the Ubuntu and Windows CI matrix and the Windows installer remain unverified for this candidate. npm repeated the baseline warning about install-script coverage for `esbuild@0.28.1`. Dependency remediation stays separate.

No push, pull request, merge, publication or release was performed.

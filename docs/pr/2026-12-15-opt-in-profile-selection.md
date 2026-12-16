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

## Security follow-up

The current code candidate is [773804c](https://github.com/rb15297/prompt-engineer-workflow/commit/773804c1f307bae432b5d1d86c7eb44984798db1). A separate security request followed the original slice review. The fixes update the MCP SDK to 1.32.2, Zod to 4.6.7 and affected transitive packages. File reads now verify the expected regular file before reading, and skill names must identify one bundled directory. The selector and comparison tests use simpler pattern matching.

| Check on the security candidate | Result |
| --- | --- |
| npm audit, including development dependencies | 10 affected packages before the fixes (2 critical, 4 high, 4 moderate). Both installed tree and lockfile reported zero afterward. |
| Build and tests on Debian 13 x86_64 | Node 22.24.0 and 24.22.3 each passed **72/72**, with no skips. Strict TypeScript checks passed. |
| Public contracts | All four advertised MCP tool definitions matched the pre-upgrade build, including the input schemas. |
| Workflow compatibility | Both v1.1 cases passed. The v1.3 comparison matched 36/36 pairs, with identical records to the original slice. |
| Package preview | All 18 expected paths, including the installer and four bundled skills. |

The source scan produced no remaining regex errors. Review of 58 dynamic file access and indexed lookup warnings found no additional actionable issues. The secret scan flagged a pinned revision and two expected test fingerprints. See the [verification record](../plans/2026-12-15-opt-in-profile-selection.md#security-follow-up) for commands and scope.

## Original slice acceptance

The original implementation at `b5f0ea858229b1f3903a2e5a1dfd6ccca256a55d` was based on `73aeab7`. The results below describe that revision, before security remediation.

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

Use the [branch CI runs](https://github.com/rb15297/prompt-engineer-workflow/actions/workflows/ci.yml?query=branch%3Acodex%2Fv2.0-opt-in-profile-selection) for the Ubuntu and Windows results on Node 22 and 24. Match the run to the exact pushed commit and confirm the Windows installer steps. These checks cover emitted MCP instructions and bundled skill text. Live Cursor behavior remains unverified.

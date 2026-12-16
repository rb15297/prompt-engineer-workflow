# Resume from an RPBW handoff

16 December 2026 · v2.0 slice 3 · RPBW+ Enhanced

[Plan and verification record](../plans/2026-12-15-resume-workflow.md) · [Roadmap](../roadmap/v2.0-adaptive-workflows.md) · [Resume instructions](../../skills/rpbw-handoff/SKILL.md)

A fresh chat can use `RPBW-RESUME:` or ask to resume an existing handoff. The caller verifies repository state and corroborates approvals from the original conversation. The local `rpbw_resume` tool compares those facts with the checkpoint and returns one next action or one blocker.

- Keep Standard or Enhanced as recorded. An unresolved Auto selection preserves its question, inputs and clarifications.
- Reconcile the branch, commit, uncommitted work and approved plan before continuing. A missing or conflicting approval stops work at the affected gate.
- Resume the first authorized task, check or review. A new check or review run invalidates dependent evidence even if the repository snapshot stays the same. Recorded failures require fresh passing evidence, and the two-attempt stop persists on resume.
- Resolve requested Markdown files in the calling chat. The tool receives bounded structured facts, performs no filesystem or Git operations, and stores no approvals.

## Verification

| Check | Result |
| --- | --- |
| Untouched master `37e27ac` | 72/72 on Linux Node 22 and 24. All four Ubuntu and Windows jobs passed on the merge commit. Windows skipped the expected Unix symlink test and passed both installer checks. |
| Candidate `e37e820` | 88/88 on each Linux runtime. Strict TypeScript and compiled stdio checks passed. |
| Historical comparison | Both v1.1 invoice cases passed. The v1.3 comparison matched 36/36 pairs twice with byte-identical reports and the same records as the untouched baseline. The negative control caught the missing Gate 2. |
| Compatibility | The four existing MCP definitions and both workflow fingerprints matched the baseline. The package includes 20 expected files. The server version is 1.3.0. |
| Security | Installed-tree and lockfile audits reported zero known vulnerabilities. The two equivalent regex edits cleared three pre-existing diagnostics. The source scan had zero errors. The secret scan returned the historical commit pin and two expected test fingerprints. |
| Reviews | Each task passed specification-compliance then code-quality review. The independent reviewer checked the original request, decisions, diff, checks and requirement register. |

The first independent review found that recorded failures and missing clarification could be overlooked. The corrected revision blocks both cases and passed a fresh independent review after the full verification rerun.

## Outstanding evidence

Automated results cover the local MCP server and bundled skill instructions. Live Cursor behavior and candidate Ubuntu and Windows CI remain unverified. The work is on the local `codex/v2.0-resume-workflow` branch. Slice 4 remains deferred.

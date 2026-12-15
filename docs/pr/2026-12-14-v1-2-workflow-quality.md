# v1.2.0 · Verify the original request before declaring completion

[Implementation plan](../plans/2026-12-14-v1-2-workflow-quality.md) · [Original handoff](../handoffs/2026-12-14-v1.2-workflow-quality.md) · [Reviewed code](https://github.com/rb15297/prompt-engineer-workflow/commit/e01c549707f27efe76b4c69a2a34e90c42bc61c2)

## Why this change

A passing suite can still miss a requirement dropped during planning. RPBW now asks the final reviewer to start with the user's request, check each obligation against the changes and evidence, and stop if anything is missing or stale.

- **Clarify product choices before the rewrite.** A complete request goes directly to the rewrite. A material choice only the user can resolve prompts a focused question. Repository facts wait for approved research. Even a clarification of “yes” leaves Gate 0 pending.
- **Make failures diagnosable.** Record the starting revision, feasible read-only checks, existing failures and reasons for unrun checks. Run deferred checks when authorized before edits. On failure, pause dependent work, classify the problem and repeat affected checks and reviews. Escalate new tradeoffs immediately or the same failure after two unsuccessful repairs.
- **Trace and review the work.** Keep the ten plan sections and both task reviews. Give each obligation an ID, original wording, task, check, result and evidence. A fresh independent reviewer checks the whole request before the summary.
- **Resume with current evidence.** A requested handoff captures the branch, SHA, local changes, plan revision, approvals, pending reviews and next action. Reconcile drift before editing. Progress updates preserve approval for the same scope.
- **Keep relevant project rules.** The two RPBW names and story review accept optional `target_paths` when the complete scope is known. Unsupported or uncertain metadata stays in scope. Root and mandatory rules get priority within the existing limits. Omissions and incomplete mandatory rules are reported.
- **Support clients that consume metadata directly.** All four tools advertise `outputSchema`. Each successful result includes `structuredContent` equal to the JSON trailer in the single text block. Payload versions remain 3 for rewrites and RPBW and 1 for story review. Errors carry no success metadata.

The server stays local and stateless over stdio. The host model follows the instructions. The server makes no external LLM calls and stores no approvals. Rebuild with the lockfile and compare customized skills before updating them using the [upgrade guidance](../../README.md#optional-cursor-skills).

## Invoice export comparison

The [comparison runner](../../tests/compare-invoice.ts) exercised the compiled v1.1.0 merge (`d622157`) and v1.2.0 (`e01c549`) over stdio using the verbatim [request and control](../../tests/invoice-cases.ts) and one absolute [fixture directory](../../tests/fixtures/invoice-project/AGENTS.md). Simple rewrites used no project root. The numbers below count characters in the returned text on Linux.

| Check | v1.1.0 | v1.2.0 |
| --- | --- | --- |
| Invoice RPBW text | 6,756 | 11,710 |
| Fully specified heading-change control | 6,713 | 11,667 |
| Simple invoice rewrite, default and confirmation off | 1,421 | Identical |
| Simple invoice rewrite, confirmation on | 1,686 | Identical |
| Simple control rewrite, off and on | 1,378 and 1,643 | Identical |
| Both RPBW names | Equal responses | Equal responses, including structured metadata |
| Project rules and five approval lines | Existing-query rule and fresh gate approvals | Identical |
| Machine-readable result | JSON trailer | Same trailer plus matching structured data |

The extra 4,954 characters in each RPBW response carry workflow guidance. The control exercises the instruction to rewrite directly when the request is complete. For the original request, exported columns could require a product choice. Locating the existing query belongs in approved research.

The harness separately verifies that the original request survives and that instructions outside the echoed request require one evidence row per obligation. All eight obligations survived in both versions. Only the candidate explicitly requires that mapping.

| Obligation | Evidence a future invoice implementation would need |
| --- | --- |
| Filtered rows across pages | A multi-page filtered result contains every match and excludes nonmatches. |
| Current order | Export order matches the active sort. |
| Internal notes | Exported fields and values omit the notes. |
| Commas | A field containing a comma round-trips intact. |
| Quotes | Embedded double quotes are escaped correctly. |
| Line breaks | Multiline values remain in one field. |
| Empty result | Users receive a useful no-matches message. |
| Tests | Relevant automated checks run and their results are recorded. |

**Failed-check scenario.** A quoted-field test passed at baseline and later reported an undoubled quote. Both versions direct immediate reporting and escalation of unplanned tradeoffs. The candidate also calls for pausing dependent work, classifying the regression, repairing within scope, repeating checks and reviews, and escalating after two unsuccessful attempts.

**Evidence boundary.** The comparison checks emitted MCP instructions and responses. No invoice application was built. No live Cursor session was available to observe questions, pauses, repairs or reviews. The scenario describes a failed check and does not introduce a broken application test.

## Verification

- Both starting checkouts passed 22/22 tests on Linux. A writable npm cache resolved the initial environment error. npm reported a nonblocking esbuild installation warning.
- The clean 1.2.0 code commit passed `npm ci`, `npm run build`, `npm test` (51/51), `npm pack --dry-run` (nine expected files), strict TypeScript checks including tests and `git diff --check`. The committed range starts at `04c48f5` to preserve the original handoff.
- The independent acceptance reviewer checked R1–R8, C1–C3 and D1–D9 against the source diff, reviews and test evidence. A separate replay reproduced the comparison report byte for byte.
- See the [branch CI runs](https://github.com/rb15297/prompt-engineer-workflow/actions/workflows/ci.yml?query=branch%3Acodex%2Fv1.2-workflow-quality) and the delivery report for the exact pushed SHA and Windows and Ubuntu results on Node 22 and 24.

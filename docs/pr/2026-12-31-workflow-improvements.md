# Workflow reliability improvements

**Local candidate** on `codex/workflow-reliability` · 31 December 2026

The [approved improvement plan](../plans/2026-12-31-workflow-improvements.md) prioritizes trustworthy verification over adding more workflow options. This change implements the first reliability slice. The package version remains 2.0.0.

## What changes for users

- **Resume requests fresh proof when a run is reused.** The former check → review → quality sequence could also count as final verification. A repeated run now sends the client back to the affected step. Conflicting profile observations block execution.
- **Both reviewers see the same plan.** They flag missing, empty and malformed Enhanced acceptance tables, including a damaged second table beside a valid one. They retain unfinished tasks under nested headings and distinguish formatted resolved decisions from open ones.
- **Failure and missing evidence have different consequences.** A positive failure count blocks acceptance. A zero-failure count alone leaves the requirement unverified. A passing result needs supporting evidence.
- **Revision matching uses full commit IDs.** Equal branch names and abbreviated IDs stay unverified. The client must establish the tested revision and inspect local changes independently.
- **Misspelled options produce an error on both plan-build aliases.** Correcting `profle` to `profile` retains Enhanced. A genuinely omitted profile still selects Standard. All eight tools, the three approval gates and the valid v3 plan-build response remain available.

## Updating clients

Build with `npm ci` and `npm run build`, reload the MCP server and merge the updated handoff and implementation-review skills into customized installations. Remove undocumented extra arguments from plan-build calls. Record unique run IDs and prerequisite links, rerun steps with stale proof and provide resolved commit IDs. See the [migration guidance](../../README.md#updating-existing-clients-and-checkpoints).

## Verification

The base was `c9e56f843f3308d3acfcc2165e1fdea4fb01a9a2`. The tested candidate was `f82204b3de61dfaba23cfa64044365b7152e00a1`, clean before and after the six acceptance commands on Linux with Node 24.22.3.

| Check | Result |
| --- | --- |
| Type check and build | Both passed |
| Focused tests | 52 passed |
| Protocol and compatibility tests | 83 passed |
| Full suite, including the above groups | 166 passed, 0 failed, 0 skipped. The baseline had 148 passing tests. |
| Whitespace and protected paths | Passed |
| Compiled MCP checks | Both aliases recovered from invalid calls. Reused evidence stopped at acceptance. Both reviewers preserved 18 valid release IDs and warned on the malformed second table. Mixed-result and zero-count cases behaved as expected. |
| Independent acceptance | Passed after correcting the secondary table and failure wording findings. No unresolved findings in scope. |

## Limits and next steps

The server checks supplied facts. The client still verifies approvals, Git provenance and the substance of evidence. Use the documented table headings and result labels. Unfamiliar prose can require human review.

The local runs used working stdio subprocess permissions. Live Cursor behavior and remote CI for this candidate remain unverified. Token and latency reductions are proposed measurements for later work. No remote push, pull request, tag or package publication was performed.

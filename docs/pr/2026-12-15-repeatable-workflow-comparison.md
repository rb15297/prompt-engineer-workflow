# Repeatable workflow comparison

15 December 2026 · v2.0 slice 1 · Enhanced RPBW+

[Tested candidate](https://github.com/rb15297/prompt-engineer-workflow/commit/e48bddba28de8a7edfea0348ceee091f16206c27) · [CI](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49549036634) · [Plan and evidence](../plans/2026-12-15-repeatable-workflow-comparison.md)

## What changed

- Maintainers can compare a clean candidate with a pinned v1.3.0 server before changing workflow behavior. The command checks both revisions and their compiled JavaScript, then sends both servers identical prompts and project rules over stdio.
- The report identifies the case, tool, profile, side and assertion when a requirement changes. Independent expectations catch a missing obligation even if the two servers agree. Repeated runs preserve meaningful whitespace and normalize checkout-specific paths and line endings.
- The v1.1 invoice comparison still works. Production prompts, profiles, approval behavior, public schemas, dependencies and package contents remain unchanged.

## Results

The tested branch was `codex/v2.0-repeatable-workflow-comparison` at `e48bddba28de8a7edfea0348ceee091f16206c27`, based on `8eee462f3cb799e840c293cf89fc6d65b1098d1c`. The pinned baseline was `e6bb6686ccc8fd0ae004160fa8f05096805007e8`. Both servers reported 1.3.0.

**All 36 pairs matched.** Six scenarios covered a small edit, ambiguous export, fully specified request, failed check, stale handoff and multi-system change. Each ran through both tool names with Standard, Enhanced and an omitted profile. The two reports were byte-identical at 738,838 bytes each. SHA-256 was `9010a752cf8fda5889cf9c273cb0105907feb1d74629a0f818411ab83b447095`.

**The negative test detected the intended regression.** Removing Gate 2 from a copy of the Enhanced stale-handoff response produced status 1 and the expected `candidate / stale-handoff / rpbw / enhanced / gates.gate2` finding. The original response stayed intact.

| Verification | Outcome |
| --- | --- |
| Clean `npm ci`, `npm run build`, `npm test`, `npm pack --dry-run`, `git diff --check` | Linux, Node 24.22.3. Baseline 54/54, candidate 59/59. Both package previews contained 16 expected files. |
| Focused tests and strict TypeScript check | 15/15 passed. The new test and CLI entry points passed strict no-emit checking. |
| `node --import tsx tests/compare-invoice.ts "$V11" "$ENTRY"` | Both requests passed against v1.1.0 at `d62215778e01f49292eb4d779dbd2f017820e8f8`. |
| `node --import tsx tests/compare-workflows.ts "$V13" "$ENTRY"` | Two successful runs. Reversed and duplicate checkouts each returned status 2. |
| `node --import tsx --test --test-name-pattern="detects missing Gate 2" tests/workflow-comparison.test.ts` | One selected test passed. |
| Ubuntu on Node 22 and 24 | 59 passed on each runner. |
| Windows on Node 22 and 24 | 58 passed on each runner. The Unix symlink test was skipped as expected. Both installer checks passed. |

Use absolute paths to the three compiled entries for `V11`, `V13` and `ENTRY`. The [README](../../README.md#compare-workflows-against-v130) gives setup instructions.

The [first CI run](https://github.com/rb15297/prompt-engineer-workflow/actions/runs/49548353913) exposed a Windows checkout check that rejected a valid fixture before verifying its revision. The CLI now asks Git whether it is at the worktree root and uses platform-aware path comparisons. The original revision assertion remains, with added coverage for nested entries and Windows drive-letter case. The clean local rerun and all four CI jobs passed after this correction.

All five tasks passed specification and code-quality reviews in order. The independent final review found no omissions or stale evidence. The final plan update and this summary are documentation-only records created after CI.

## Limits and deferred work

The cross-revision commands ran in Linux Bash. The PowerShell setup was reviewed. CI ran the single-checkout suite and the Windows installer checks. Cursor behavior was unobserved. The results measure emitted MCP instructions only.

CI still reports 10 pre-existing dependency findings, including 2 critical, 4 high and 4 moderate. Dependency remediation remains separate. Automatic profile selection, resume, plan and implementation review tools, and defect diagnosis remain deferred. No pull request, merge, publication or release was performed.

# Prune, measure and reshape

Run only the active [Carlos Mode](../SKILL.md) phase after the prerequisite approvals. Return to its stop with the evidence.

## Pruning

Use [bad-test-terminator](../../bad-test-terminator/SKILL.md) in prune-only mode with [bad-test patterns](baseline-and-patterns.md#bad-test-patterns). The Carlos scope overrides any suggestion to delete production helpers.

- Verify that breaking the covered behavior fails the test. Delete tests of removed code, vacuous checks, mock mirrors and orphaned files outside runner globs. Combine clones into table tests.
- Preserve every role, tenant, money, audit and security test. Harden weak ones.
- Log exposed bugs for separate fixes. Run the suite and check the diff for zero application changes.

## Profiling and parity

Take the slowest quality loop from Phase 0. Use the user's target or, absent one, at least a 70% speed-up or an explicit RAM or latency ceiling. Apply [Explain the Number](../../principle-explain-the-number/SKILL.md) before and after each change. Profile, fix the cause and remeasure until the target holds or evidence shows the physical limit.

If a third-party tool or service still dominates after tuning, propose a rebuild or port **before writing code**. Name the measured quantity, numeric goal and differential oracle (run old and new tools on identical inputs and diff outputs). Wait for approval. Require parity for any replacement. Move to another bottleneck only when directed.

## Reshape

Repeat [Phase 0 measurements](baseline-and-patterns.md#phase-0-measurement-commands) and record the full comparison in the ledger. Scope and run the structural work the proven checks now support. Keep human review for security-sensitive changes.

- Survey refactors with [improve-codebase-architecture](../../design-principles/references/improve-codebase-architecture/guide.md), applying [Redesign From First Principles](../../design-principles/SKILL.md) and [Subtract Before You Add](../../design-principles/SKILL.md).
- Replace live contracts with [deprecate-and-migrate](../../design-principles/references/deprecate-and-migrate/guide.md).
- For multi-unit rewrites or ports use [figure-it-out](../../ship-this/references/figure-it-out/guide.md) with [show-me-your-work](../../ship-this/references/show-me-your-work/guide.md).

Record this routine in the ledger.

- For each QA or review miss, add a check that same week and prove a planted violation fails.
- Weekly, run `learn-from-sessions` on that week and prevent repeated mistakes with checks.
- Monthly, repeat the baseline and set a target for the next slowest loop.
- Consider a lint rule, type or script before each new skill or rule doc.
- Maintain `verify-<app>` via `verification-skill` on each app change.

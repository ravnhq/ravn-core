# Find and prevent recurring failures

Run only the active [Carlos Mode](../SKILL.md) phase. Return to its approval stop with the evidence.

## Evidence

Use [learn-from-sessions](../../learn-from-sessions/SKILL.md) on the last six months of sessions across every available coding agent and PR review comments, or all available history if shorter. Account for every source. Count human corrections, QA rejections and observed friction. Exclude agents' self-assessments.

Rank root causes by hours lost, citing session or PR locators and labeling estimates. Audit every Git, agent and CI hook. Give each a keep or delete verdict backed by runs, real mistakes blocked and time cost. Wait until Phase 2 for approval and removal.

## Cold setup

1. List every skill, rule doc and hook unsupported by Phase 1 evidence. Wait for explicit user approval before deleting any of them.
2. Run [agent-readiness](../../agent-readiness/SKILL.md) against a clean clone of `HEAD`. Fix the observed failures with the developer's approval. Prove a fresh agent can set up and test without help, an inverted line of covered logic fails the tests, and tests pass offline after setup. Verify the final edits too, since a clone excludes uncommitted changes.
3. Have a fresh context or agent that never saw the deleted prose rewrite surviving `AGENTS.md` and `CLAUDE.md` with [writing-for-agents](../../writing-for-agents/SKILL.md). Keep essential pointers and gotchas. Fix or remove bad examples in code, including test titles and fixtures.

## QA flows

Build project commands for fast sign-in, realistic seed data and finding usable records. Wrap them in `verify-<app>` via [verification-skill](../../verification-skill/SKILL.md) (`create` if missing, otherwise `maintain`).

Run evals with inexpensive subagents on Phase 1's QA failures. Read the transcripts and improve commands, fixtures or data where agents waste turns. Require scores and traces showing reliable completion of the main flows and sign-in in a few calls.

## Enforcement

Address every approved Phase 1 cause with the [prevention ladder](../../learn-from-sessions/references/correct/references/prevention-ladder.md). Also run [correct](../../learn-from-sessions/references/correct/guide.md) on recurring mistakes still reproducible from at least two independent incidents in recent commits, reverts or reviews.

Carlos Mode requires full cleanup even when a narrower fix could block only new violations. Promote all warnings to errors. Clear all existing violations. Test each custom lint rule and tooling check and verify every repeated mistake has a tested check. Diagnostics must name the fix.

Require zero warnings and a measured pre-commit run under five seconds without moving checks to push or CI. List enforced gates in `AGENTS.md`, including PR description format if gated.

## Negative controls

Open a draft PR with a deliberate violation per gate. Observe each gate fail in CI. If an earlier failure masks another gate, isolate its control. Repair blind spots and repeat until every control fails for the expected reason. Close the draft without merging. Confirm the clean change passes.

Plant a failure in each critical flow (auth, tenancy, money, audit, security) and prove the real test catches it. Restore the valid case. Reproduce every review finding, fix confirmed issues and answer false alarms with runtime evidence.

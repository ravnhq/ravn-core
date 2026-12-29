---
name: principle-test-the-contract
description: >-
  Required before investigating failing tests ("get the tests green") or
  adding, editing or deleting tests. Let the spec decide what changes.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Test the Contract

"Behavior, not implementation" is adapted from pstack `principle-test-behavior-not-implementation`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

## The spec decides

Find the behavior promised by the spec, request, issue, docs, exposed types or schemas. If unwritten, state the behavior and edge cases you test in your report.

- When a valid assertion fails, check the fixture, harness and reproducibility. Fix production code when it violates the promise. If the test contradicts the spec, cite both lines. Correct the test openly when the spec is clear and ask when ambiguous. Stay read-only for diagnosis alone.
- During implementation, edit or delete existing tests only for a changed contract or a conflict with the spec. For an explicit [pruning request](../bad-test-terminator/references/prune.md), preserve every unique behavior check.
- Preserve assertion strength. Report each change and any departure from the spec with its reason.

## Behavior, not implementation

Drive the public interface with concrete inputs. Derive expected values from the spec, never from running the code under test. Check what callers and external systems observe, including return values, error types, readable state, effects and invariants.

For each test, ask whether it would catch a wrong result or a skipped or duplicated effect, yet survive a change to private helpers or internal call order. Flag failures of either check. Apply the spec rule above before rewriting or deleting.

## Keep the check out of reach

- Settle tests before implementation and hold them fixed. Later edits require a reported spec decision.
- Keep tests outside an implementer's delegated write scope per [Build the Lever](../ship-this/references/principle-build-the-lever/guide.md). Inspect their test diff before reading their summary.
- Honor base-branch CI, protected test paths and required reviews. Report missing protections as [Agent Readiness](../agent-readiness/SKILL.md) findings.
- Disclose every test, fixture, spec and CI change per [Prove It Works](../principle-prove-it-works/SKILL.md).

## Bound the loop

Never force a pass with retries, sleeps, skips, special-cased inputs or weaker assertions. For flakes, control the cause (time, order, randomness, network or concurrency) with [Fix Root Causes](../principle-fix-root-causes/SKILL.md).

A round is one change rerun against the same failing check.

- After **two** failed rounds on one premise, apply [Attack the Premise](../principle-fix-root-causes/references/principle-attack-the-premise/guide.md).
- After **three** failed rounds on the same check, **stop and bring in a person**, even if the premise changed. Report the check, each attempt, its evidence and what would unblock it.

## Choose the strongest check

Use the strongest check the repo can run. Add others for risks it misses.

1. **End-to-end** through the real surface (`verify-<app>` or [Prove It Works](../principle-prove-it-works/SKILL.md)).
2. **Property** tests for invariants such as round trips, ordering and idempotency.
3. **Differential** tests for migrations or rewrites using identical inputs on old and new code.
4. **Example** tests with expected values from the spec.

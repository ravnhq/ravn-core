# Failing Test First

Adapted from pstack `tdd`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

## Choose the check

Apply [Test the Contract](../principle-test-the-contract/SKILL.md). Prefer the narrowest existing test for the path, adding one when cheap.

If a durable test would need heavy setup, broad mocks, slow infrastructure, production-only state, fragile timing or unrelated fixtures, use a repro command, targeted script, browser recipe, log assertion or snapshot comparison. Confirm the expected output before updating a snapshot.

## Run it red

1. Derive the expected result from the intended behavior.
2. Before production edits, run the check. If it passes or fails for the wrong reason, correct it until the bug causes the failure.
3. Rerun the same check after the fix. Require a pass.

## Guardrails

For a flake, control nondeterminism where possible and name the signal. For a class of failures, land the focused check before sibling coverage.

Report the check with red and green evidence. If you cannot show the original failure, explain why and name the alternative check.

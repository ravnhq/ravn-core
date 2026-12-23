# Sequence work into verifiable units

Adapted from pstack `principle-sequence-verifiable-units`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

**Execution.** Start from a checked, clean base. Rebase local work onto current trunk before edits only when authorized and compatible with the planned base. During planning, describe the sequence without changing Git state.

Make one change and run its check before the next, even in scripted sweeps or migrations. Stop on unexpected failures. Use [Prove It Works](../principle-prove-it-works/SKILL.md) and [script repeatable checks](../principle-prove-it-works/SKILL.md#script-the-check-when-you-can).

**Delivery.** Order commits and PRs so a reviewer can replay the evidence. For bugs, commit the failing test first. For an unchanged test or command, commit a replayable recipe with inputs, command and expected result instead. Confirm failure on that commit and a pass on the next, which contains the fix. Otherwise keep each unit green, e.g. subtraction before reshape or baseline before treatment.

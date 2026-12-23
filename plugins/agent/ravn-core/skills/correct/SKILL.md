---
name: correct
description: Fix recurring bugs backed by at least two independent incidents in Git history or PR reviews.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Correct

Adapted from [pstack correct](https://github.com/cursor/plugins/blob/e5136d82418d2db3165ea1050d17577cd618cc05/pstack/skills/correct/SKILL.md), MIT License, copyright 2026 Lauren Tan.

For a session retro with proposals for approval, use [learn-from-sessions](../learn-from-sessions/SKILL.md).

## Find recurring mistakes in git history

Group recent commits, reverts, PR reviews and workaround comments by root cause. Read the agent instructions. Require two independent incidents of the same failure and confirm it can still happen. A review comment and its fix count once. If none qualify, report what you checked and stop.

## Fix the most frequent classes in scope

Read the [Prevention Ladder](references/prevention-ladder.md). Fix each qualifying class at the first level that works. Keep fixes independently reviewable and honor repo commit rules.

## Prove and report

Follow [Prove the fix](references/prevention-ladder.md#prove-the-fix) in scratch state for every class. Update any enforcement table in the agent instructions and remove rules made redundant by construction.

Report each class, incident references, chosen mechanism, why earlier levels did not fit, and observed proof.

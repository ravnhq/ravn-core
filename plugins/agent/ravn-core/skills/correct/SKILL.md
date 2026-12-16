---
name: correct
description: >-
  Harden the current repository against recurring bugs from git history
  (commits, reverts, PR reviews, workaround comments) by shipping architecture,
  type, check, or test fixes directly. Requires at least two independent
  incidents. For a retro on coding-agent sessions with approval-gated proposals,
  use learn-from-sessions.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Correct

Adapted from [pstack correct](https://github.com/cursor/plugins/blob/e5136d82418d2db3165ea1050d17577cd618cc05/pstack/skills/correct/SKILL.md), MIT License, copyright 2026 Lauren Tan.

For a retro on coding-agent session transcripts with approval-gated proposals, use [learn-from-sessions](../learn-from-sessions/SKILL.md).

## Find recurring mistakes in git history

Read recent commits, reverts, PR review comments, agent instructions, and comments that document workarounds. Group distinct incidents by root cause. Count a class only when at least two independent incidents show the same failure (a review comment and the commit that fixes it describe one incident). Check that the mistake can still happen in current code. If no class qualifies, report what you checked and stop.

## Fix the most frequent classes in scope

Read [Prevention Ladder](references/prevention-ladder.md) and fix each qualifying class at the first level that works (architecture, types, lint or CI check, behavior test, instructions last). Keep fixes for distinct classes reviewable on their own and honor the repository's commit rules.

## Prove and report

Follow [Prove the fix](references/prevention-ladder.md#prove-the-fix) in scratch state for every class you fixed. If the agent instructions track an enforcement table, update the affected rows and remove prose for mistakes now impossible by construction.

Report each class with its incident references, the mechanism chosen, why earlier levels did not fit, and the observed proof.

---
name: correct
description: >-
  Fix recurring mistakes in the current repository by changing architecture,
  types, checks, or tests. Use repository history and reviews to find failures
  that happened at least twice. For a retro on coding-agent sessions, use
  learn-from-sessions.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Correct

Adapted from [pstack correct](https://github.com/cursor/plugins/blob/e5136d82418d2db3165ea1050d17577cd618cc05/pstack/skills/correct/SKILL.md), MIT License, copyright 2026 Lauren Tan.

## Find recurring mistakes

Read recent commits, reverts, review comments, agent instructions, and comments that document workarounds. Group distinct incidents by root cause. Count a class only when at least two incidents show the same failure. A review comment and the commit that fixes it describe one incident. Check that the mistake can still happen in the current code. If no class qualifies, report what you checked and stop.

## Fix the most frequent classes in scope

Choose the first level that prevents or catches the mistake:

1. **Architecture.** Give state one owner, hide internals, or provide one supported API so the nearest example is safe to copy.
2. **Types.** Represent valid states directly so invalid combinations cannot compile.
3. **Lint or CI.** Detect the violation and name the supported replacement in the diagnostic. When existing violations exceed the requested scope, block new ones and report the remaining debt.
4. **Behavior test.** Exercise the contract that broke and check an observable result.
5. **Instructions.** Write a narrow rule for judgment that the earlier levels cannot encode.

Strengthen existing mechanisms first. Keep exceptions specific to the violation and require human approval, a reason, and an expiry.

## Prove the fix

Apply [prove-it-works](../principle-prove-it-works/SKILL.md). Recreate a past failure in scratch state, show the new mechanism catches or prevents it, and verify the supported case passes. Use the same check locally and in CI when the repository has both. Keep fixes for distinct classes reviewable on their own and honor the repository's commit rules.

If the agent instructions track an enforcement table, update the affected rows. Remove guidance when the mistake is impossible by construction. Report each class with its incident references, the mechanism chosen, why earlier levels did not fit, and the observed proof.

---
name: bug-fix
description: Reproduce a reported bug, find its cause with runtime evidence, and ship the smallest fix as a PR whose history shows the failure before the fix.
disable-model-invocation: true
license: See LICENSE.txt
---

# Bug Fix

Adapted from the pstack Bug fix and forensics playbooks and `tdd` skill, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Apply [Fix Root Causes](../principle-fix-root-causes/SKILL.md) throughout. Revert edits motivated by a refuted hypothesis.

Work on a new branch, never the default branch. If the working tree has changes you did not make, leave them untouched: do the work in a new worktree beside the repository (`git worktree add ../<repo>-<branch> -b <branch>`) and tell the user where it is.

When the user wants only the cause, or hands you a profile, heap snapshot, or trace to read, follow [Forensics](references/forensics.md) in place of the steps below.

## Step 1. Reproduce it yourself

Drive the bug on the surface where it was reported: the UI, CLI, or service, through the project's `verify-<app>` skill when it has one, and otherwise with the tools the repo already uses to run it. If it has no guide, offer [verification-skill create](../verification-skill/SKILL.md) in your reply; run it only when asked. For library code, a script or test that calls the public interface is the surface.

If the bug will not reproduce directly, synthesize the trigger, tighten the conditions, or add instrumentation until it fires. Ask the user to reproduce only after you have driven the surface as far as it goes, and name the specific thing it cannot reach.

Done when you hold a repro that is _red_: a command or recipe that shows the wrong behavior every time you run it. Keep its output verbatim.

## Step 2. Binary-search the cause

List candidate hypotheses. Seed them with a trace of the affected subsystem, and with [Why](../why/SKILL.md) when the bug looks like a regression or the code looks deliberate. Each pass, pick the check that rules out the most remaining hypotheses, run it, and eliminate. When program state is unclear, add logging or instrumentation and read it as the code runs. For a spin, leak, hang, or captured trace, use [Forensics](references/forensics.md). For large logs or traces, read [Guard the Context Window](../ship-this/references/guard-the-context-window.md) before collecting them.

When two or more fixes that share one premise have failed, use [Attack the Premise](../principle-attack-the-premise/SKILL.md) before you try another.

Done when one mechanism survives and you have runtime evidence for it: a log line, a value read at the faulty step, or a reverted change that makes the bug disappear. A plausible reading of the source is not evidence.

## Step 3. Lock the failure in a test

Choose and run the red check per [Failing Test First](FAILING-TEST-FIRST.md).

## Step 4. Fix it

Make the smallest change at the root cause. If the fix crosses a module boundary or changes an interface, use [Codebase Design](../codebase-design/SKILL.md) to place it. Grep for the same faulty pattern elsewhere and fix each instance the evidence covers. Remove the instrumentation you added in Step 2 unless it belongs in the product.

## Step 5. Verify on the same surface

Re-run the Step 1 repro on the same surface. It now shows the correct behavior. An inconclusive run, or a run on a different surface, is not a pass; report it as such. Run the regression check from Step 3 and the repo's own checks. A passing unit test shows branch behavior, not that the bug is gone.

If the fix touches shared code, a data or wire format, or a public interface, use [Blast Radius](../blast-radius/SKILL.md).

## Step 6. Commit the history

Always commit, even when the user said not to push: the failing test or check first, then the fix on top, so a reviewer can watch it go red, then green. See [Sequence Verifiable Units](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md). Use the repo's commit convention.

Done when `git log` on the branch shows the test commit, then the fix commit, and `git status` shows none of your changes uncommitted.

## Step 7. Deliver

Push only with the user's authorization, asking when they have not given it; when they said not to push, stop here. Otherwise push, open a draft PR with a body written by the `pr` skill, and put the red and green repro output under Evidence. Deliver it with [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md). Never push to the default branch, force-push, or merge.

Report the cause, fix, verbatim red and green output, branch, worktree, and both commits. For a delivered PR, give its URL and direct the user to [Babysit](../babysit/SKILL.md) for later reviews and merging on request.

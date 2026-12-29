---
name: bug-fix
description: Reproduce a bug, prove its cause at runtime and commit the failing check before the fix.
disable-model-invocation: true
license: See LICENSE.txt
---

# Bug Fix

Adapted from the pstack Bug fix and forensics playbooks and `tdd` skill, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

For diagnosis only, including a profile, heap snapshot or trace to analyze, follow [Forensics](references/forensics.md) and stop after diagnosis.

For fixes, create a new branch off the starting commit. Never work on the default branch. Preserve others' edits in a dirty checkout by using a sibling worktree (`git worktree add -b <branch> ../<dir>`). Report its path.

Apply [Fix Root Causes](../principle-fix-root-causes/SKILL.md) throughout. Revert your edits based on refuted hypotheses.

## Step 1. Reproduce it yourself

Drive the reported UI, CLI or service with the project's `verify-<app>` skill. For libraries call the public interface. If no guide exists, use existing repo tools and offer [verification-skill create](../verification-skill/SKILL.md) in your reply. Run it only on request.

Synthesize the trigger, narrow conditions or instrument until a command or recipe reliably fails. Save the command and verbatim red output. Ask the user to reproduce only after exhausting what you can drive, naming the inaccessible step.

## Step 2. Binary-search the cause

Trace the affected path. Use [Why](../why/SKILL.md) for regressions or deliberate choices. List hypotheses and run the most discriminating check each round. Log the values that distinguish the remaining causes. Proceed only with one surviving mechanism and runtime proof (log, observed value or a revert that removes the failure).

- Spins, leaks, hangs or captures — Use [Forensics](references/forensics.md).
- Before collecting large logs or traces — Read [Guard the Context Window](../ship-this/references/guard-the-context-window.md).
- Two failed fixes sharing a premise — Apply [Attack the Premise](../principle-fix-root-causes/references/principle-attack-the-premise/guide.md) before another.

## Step 3. Lock the failure in a test

Choose and run the red check per [Failing Test First](FAILING-TEST-FIRST.md).

## Step 4. Fix it

Make the smallest root fix. Use [Codebase Design](../design-principles/references/codebase-design/guide.md) across modules or interfaces. Search for the same fault and fix every proven instance. Remove temporary instrumentation.

## Step 5. Verify on the same surface

Require the Step 1 repro to pass on the original surface. Report a different or inconclusive run as unverified. Capture verbatim green output and run Step 3's regression check and repo checks. Apply [Blast Radius](../blast-radius/SKILL.md) to shared code, data or wire formats and public interfaces.

## Step 6. Commit the history

Even locally, commit the failing test alone, then the fix, by repo convention ([Sequence Verifiable Units](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md)). If the test or command is unchanged, put a replayable recipe with inputs, command and expected result in the first commit. Never make an empty commit. Check order with `git log` and confirm `git status` shows none of your work uncommitted.

## Step 7. Deliver

- **User says “don’t push”** — Keep the commits local.
- **Delivery undecided** — Ask and wait before pushing.
- **Authorized delivery** — Push the branch and open a draft PR using [pr](../pr/SKILL.md) with red and green output under Evidence. Follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md). Never push to the default branch, force-push or merge.

Report the cause with proof, fix, verbatim red and green repro commands and output, branch, worktree and both commits. For a delivered PR, give its URL and suggest [Babysit](../babysit/SKILL.md) for later reviews and merging on request.

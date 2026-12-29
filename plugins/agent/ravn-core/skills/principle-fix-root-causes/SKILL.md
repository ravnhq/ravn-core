---
name: principle-fix-root-causes
description: >-
  Use when debugging a crash, error, wrong output or flaky test, or before
  adding a guard, retry or catch around a symptom, or when two fixes on one premise fail.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Fix Root Causes

Adapted from pstack `principle-fix-root-causes`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

1. Reproduce the failure. Trace the actual error and state backward to the first wrong decision. Instrument unclear steps. If it fails only after a restart, check persisted config, caches, locks and serialized state first.
2. Decide whether the triggering state is legitimate. Handle a valid state where the code failed to accept it. For an impossible state, find its producer. A guard, retry, swallowed error or clamped value downstream can hide the fault.
If two or more fixes based on the same assumption fail the same check, read [Attack the Premise](references/principle-attack-the-premise/guide.md) before trying another fix.

3. When fixing, correct every instance of the same cause in scope and rerun the original reproduction. For diagnosis alone, report the faulty step and the evidence without editing.

If the deciding fact was hard to find, propose a cheap, always-on signal that would have exposed it.

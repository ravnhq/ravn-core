---
name: visual-parity
description: Migrate UI against frozen screenshots and prove each state matches by image diff.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Visual Parity

Adapted from the pstack Visual parity playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

## Step 1. Freeze the baseline

Before migrating, cover every in-scope state (default, hover, focus, disabled, loading, empty, error, long content), theme and breakpoint. If the UI cannot render here, stop with code unchanged. Report what's missing and list the required states, themes and breakpoints.

Script screenshots using existing visual tests when available. Fix viewport, device scale, fonts, data and clock. Disable animations. Diff two captures of the unchanged UI. Require zero difference by default. If noise remains after stabilizing capture, measure it and declare the tolerance now.

Prove the chosen comparison still detects a deliberate one-pixel change, undo it and commit the clean baseline. Stop if the control fails.

## Step 2. Migrate one component at a time

Move shared pieces first. Independent components may use separate worktrees with one owner each. Freeze baseline, capture script and tolerance throughout. If the baseline seems wrong, stop and ask the user before changing the spec.

## Step 3. Diff until it matches

Diff every state against its baseline. Inspect mismatched images, fix the differing property directly and repeat until all are within tolerance. Avoid restructuring just to pass. Then check behavior and accessibility by clicking, typing and tabbing through the component.

## Step 4. Deliver

Only with push authorization, push and open one draft [PR](../pr/SKILL.md) per component or safe batch. Include diffs under Evidence and follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md).

Report diff results by component and state, interaction checks, baseline path, capture command, tolerance and remaining work.

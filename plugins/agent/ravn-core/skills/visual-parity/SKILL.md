---
name: visual-parity
description: Migrate or rebuild UI so it renders the same, checking every component state against a frozen screenshot baseline with an image diff.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Visual Parity

Adapted from the pstack Visual parity playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

The baseline is the spec. An image diff decides whether two renders match; looking at them does not.

## Step 1. Freeze the baseline

Before any migration, script screenshots of the current UI in every state in scope: default, hover, focus, disabled, loading, empty, error, long content, and each theme and breakpoint the product supports. Reuse the repo's visual test setup when it has one.

Make the capture repeatable: fixed viewport, device scale, fonts, data, and clock, with animations off. Capture the unchanged UI twice and diff the two sets.

Done when that diff is zero, a deliberate one-pixel change is caught, and the baseline is committed. If rendering noise remains after the capture is fixed, measure it and state the tolerance now, before migrating.

If the UI cannot be rendered here, stop with the code unchanged. Say what is missing, and list the states and themes the baseline has to cover once it can be captured. Copying the styles over by reading them is not a baseline.

## Step 2. Migrate one component at a time

Move shared pieces first, because everything else depends on them. After that, separate components can go to separate worktrees, each with one owner.

During the migration, leave the baseline, the capture script, and the tolerance alone, and do not restructure a component only to make a diff pass. If the baseline itself looks wrong, stop and ask the user, since changing it changes the spec.

## Step 3. Diff until it matches

Run the capture and diff for the component's states. For each mismatch, open the diff image, find the property that differs, and fix it there. Repeat until every state is within the tolerance from Step 1.

Then use the component: click, type, tab through it. Matching pixels say nothing about behavior or accessibility.

## Step 4. Deliver

Push only with the user's authorization. Open one draft PR per component or safe batch, with a body from the [pr skill](../pr/SKILL.md) and the diff results under Evidence, and follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md).

**Reply:** the diff result for each component and state, the baseline and capture command, the tolerance, and what is left to migrate.

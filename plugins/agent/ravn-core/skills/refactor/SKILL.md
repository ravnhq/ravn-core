---
name: refactor
description: Simplify code structure and prove behavior stays the same at every step.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Refactor

Adapted from the pstack Refactoring playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Use [improve-codebase-architecture](../improve-codebase-architecture/SKILL.md) to choose a target, [deprecate-and-migrate](../deprecate-and-migrate/SKILL.md) for an old name with callers and [figure-it-out](../figure-it-out/SKILL.md) for large or cross-cutting work.

Work on a new branch. Preserve others' edits. Report bugs and missing features for separate changes.

## Step 1. Pin the behavior

Trace callers' observable behavior, including errors and output order. Pin it with tests, snapshots or recorded real outputs. Commit missing coverage separately. Lint and types alone cannot pin behavior.

Before restructuring, show the pin passes on untouched code, fails on a deliberate behavior break and passes again after you undo the break.

## Step 2. Name the target shape

Sketch the desired layout, types and call graph. Use [Model the Domain](../domain-modeling/MODEL-THE-DOMAIN.md) for missing structure, [Foundational Thinking](../principle-foundational-thinking/SKILL.md) for core types and [Codebase Design](../codebase-design/SKILL.md) for interface changes.

If the target removes no branches, layers or invalid states, explain why the current structure suffices and stop.

## Step 3. Subtract, then move

1. [Remove](../principle-subtract-before-you-add/SKILL.md) dead code, one-caller wrappers and redundant guards first.
2. [Run the pin after each step](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md) and commit only green steps. Revert a behavior change. Amend a pin only if it asserted internals, disclose why and prove it on the original code again.
3. Search for moved names in strings, config and docs too.

## Step 4. Prove nothing changed

Diff outputs for identical inputs on both revisions or [drive the real surface](../principle-prove-it-works/SKILL.md) before and after. Run repo checks. Check [Blast Radius](../blast-radius/SKILL.md) for shared code or public interfaces.

## Step 5. Keep it or revert it

Apply [Minimize Reader Load](../codebase-design/MINIMIZE-READER-LOAD.md) to both versions. Revert any part that fails to reduce reader load and repeat Step 4 on the final diff.

## Step 6. Deliver

Only with push authorization, push the branch, open a draft [PR](../pr/SKILL.md) and follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md).

Report the old and new structure, pin, comparison evidence, reading improvements, reverts and bugs left for separate fixes.

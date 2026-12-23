---
name: refactor
description: Restructure existing code without changing what it does, holding a behavior check green through every step and proving old and new match.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Refactor

Adapted from the pstack Refactoring playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

The structure changes and the behavior does not. Switch when the work is something else:

- No target chosen yet: [improve-codebase-architecture](../improve-codebase-architecture/SKILL.md).
- Replacing or removing a name that has callers: [deprecate-and-migrate](../deprecate-and-migrate/SKILL.md), for that part.
- Large or cross-cutting: [figure-it-out](../figure-it-out/SKILL.md).

When you find a bug or a missing feature, keep today's behavior, report it, and leave the fix for its own change.

Work on a new branch. Leave changes you did not make untouched.

## Step 1. Pin the behavior

Trace the code and its callers to learn what they rely on, including error cases and output order. Find the check that captures it: existing tests, a characterization test, a snapshot, or a script that records real outputs. Where coverage is missing, write the pin now and commit it on its own. Type checks and lint are not a pin.

Done when the pin passes on the untouched code, and fails when you deliberately break one behavior it covers. Undo the break.

## Step 2. Name the target shape

State the module layout, types, and call graph you would choose if building this today. Use [Model the Domain](../domain-modeling/MODEL-THE-DOMAIN.md) for the structure the code is missing, [Foundational Thinking](../principle-foundational-thinking/SKILL.md) for its core types, and [Codebase Design](../codebase-design/SKILL.md) when an interface moves.

The target must delete branches, layers, or invalid states. If it only moves code around, say the current shape is fine and stop.

## Step 3. Subtract, then move

1. Remove dead code, one-caller wrappers, and redundant guards first ([Subtract Before You Add](../principle-subtract-before-you-add/SKILL.md)).
2. Reshape in small steps. Run the pin after each one and commit while it is green ([Sequence Verifiable Units](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md)).
3. Search for every moved name in strings, config, and docs too. A rename tool misses those.

A pin that needs editing to pass means behavior changed. Revert the step. Edit the pin only when it asserted internals, and say so.

## Step 4. Prove nothing changed

Run the same inputs through the old revision and the new one and diff the outputs, or drive the real surface before and after ([Prove It Works](../principle-prove-it-works/SKILL.md)). Run the repo's own checks. For shared code or a public interface, use [Blast Radius](../blast-radius/SKILL.md).

## Step 5. Keep it or revert it

Apply the test in [Minimize Reader Load](../codebase-design/MINIMIZE-READER-LOAD.md) to the old and new code. Revert any part that does not lower reader load, however tidy it looks.

## Step 6. Deliver

Push only with the user's authorization. Then open a draft PR with a body from the [pr skill](../pr/SKILL.md) and follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md).

**Reply:** what the structure was and is now, the pin, the old-versus-new proof, what got simpler to read, what you reverted, and any bug you found and left alone.

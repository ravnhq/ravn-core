---
name: principle-redesign-from-first-principles
description: >-
  Apply when a new requirement or constraint does not fit the current design
  and bolting it on would add workarounds, flags, or special cases. Redesign
  as if the requirement had been a day-one assumption, then deliver
  incrementally.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Redesign From First Principles

Adapted from pstack `principle-redesign-from-first-principles`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

When integrating a new requirement that strains the existing design, redesign as if that requirement had been a foundational assumption from day one. Bolting a change onto an incompatible shape compounds complexity and closes off future changes.

- **Read the whole current design first.** Trace every affected file, caller, and invariant before proposing a new shape.
- **Design from day one.** Ask: if we were building this from scratch with the new requirement assumed from the start, what would we build? Use [Codebase Design](../codebase-design/SKILL.md) to settle module seams and interfaces.
- **Propagate through every reference.** Update types, callers, tests, docs, examples, and rationale sections so no split mental model remains; when old callers still exist, move them with [Deprecate and Migrate](../deprecate-and-migrate/SKILL.md).
- **Design whole, deliver incrementally.** Settle the target design first, then break the transition into verifiable steps with [Sequence Verifiable Units](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md).

You skipped this when the change adds a flag, wrapper, or special-case branch around an assumption the new requirement invalidated, or when types, docs, and callers still describe the old model.

Distinct from [Subtract Before You Add](../principle-subtract-before-you-add/SKILL.md), which sequences removal before construction, and [Codebase Design](../codebase-design/SKILL.md), which evaluates module depth and seam placement.

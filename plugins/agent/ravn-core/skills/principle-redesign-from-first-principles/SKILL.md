---
name: principle-redesign-from-first-principles
description: >-
  Use when a new requirement breaks a design assumption or needs flags,
  workarounds or special cases. Redesign as if it applied from day one.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Redesign From First Principles

Adapted from pstack `principle-redesign-from-first-principles`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

1. Trace every affected file, caller and invariant. Name the assumption the requirement breaks.
2. Design as if the requirement had been there from day one. Settle seams and interfaces with [Codebase Design](../codebase-design/SKILL.md).
3. Plan [verifiable steps](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md), starting with [what can go](../principle-subtract-before-you-add/SKILL.md). For legacy callers, use [Deprecate and Migrate](../deprecate-and-migrate/SKILL.md).
4. When implementing, carry the decision through every type, caller, test, doc, example and rationale. Check each step against the invariants.

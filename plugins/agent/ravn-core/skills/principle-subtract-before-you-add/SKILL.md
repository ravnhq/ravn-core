---
name: principle-subtract-before-you-add
description: >-
  Use when sequencing an addition, refactor or rewrite in existing code.
  Decide what can go before building on it.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Subtract Before You Add

Adapted from pstack `principle-subtract-before-you-add`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

- For a [redesign](../principle-redesign-from-first-principles/SKILL.md), settle the target first. For a requested audit of a finished diff, use [Review and Simplify](../review-and-simplify/SKILL.md).
- Before building, remove dead code, unused abstractions, obsolete config and superseded branches in scope after checking for remaining consumers. For APIs with callers, follow [Deprecate and Migrate](../deprecate-and-migrate/SKILL.md).
- Keep checks that a boundary or spec requires, placed per [Boundary Discipline](../codebase-design/references/boundary-discipline.md).
- Delete redundant instructions, templates and docs without leaving stubs. For a prompt audit, follow [Writing for Agents](../writing-for-agents/SKILL-MECHANICS.md#prose-audit-and-ablation).

Verify the smaller working surface before adding behavior, tuning or polishing.

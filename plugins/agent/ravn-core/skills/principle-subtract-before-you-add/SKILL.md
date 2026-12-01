---
name: principle-subtract-before-you-add
description: >-
  Apply when sequencing an addition, refactor, or rewrite in an existing area.
  Remove dead code, redundant guards, and stub references first, then build on
  the simpler base.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Subtract Before You Add

Adapted from pstack `principle-subtract-before-you-add`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

When evolving a system, remove complexity first, then build. Default to subtraction so the design ends simpler and more capable behind the same or smaller surface.

- **Sequence removal before construction.** Delete dead code, unused abstractions, obsolete config, and superseded branches before adding new behavior on top. When callers still depend on an old API, sequence removal with [Deprecate and Migrate](../deprecate-and-migrate/SKILL.md).
- **Cut before you polish.** Reach the minimum working surface before investing in ergonomics, tuning, or extra abstraction.
- **Design for observed usage.** Keep only validators, parsers, and guards that a real boundary or spec requires; place boundary checks per [Boundary Discipline](../codebase-design/references/boundary-discipline.md).
- **Delete empty references.** Remove redundant prompt instructions, templates, and docs that carry no novel content instead of leaving stubs behind.

You skipped this when new code lands on top of dead branches, speculative guards, or superseded helpers that could have been removed first, or when a refactor grows the surface without justifying why.

Distinct from [Redesign From First Principles](../principle-redesign-from-first-principles/SKILL.md), which rethinks the whole shape around a new requirement, and [Review and Simplify](../review-and-simplify/SKILL.md), which audits a finished diff.

---
name: how
description: >-
  Trace this repo's current call path before answering "how does X work?",
  "where is X handled?", "what calls this?" or "how do I add another like X?"
  Show the files and pattern to copy.
license: See LICENSE.txt
---

# How

Adapted from pstack `how`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Keep the tree unchanged. State your interpretation if scope is ambiguous.

1. Follow the source from entry to destination, including gates, skips, failures and retries. Distinguish errors the caller handles from those that escape. Delegate independent paths only if you can collect their results this turn.
2. Explain the path in order, citing files and symbols at each handoff. For an extension, show the closest working example, what to change and which check exercises it.

For historical rationale use [Why](../why/SKILL.md). For a proposed interface use [Codebase Design](../design-principles/references/codebase-design/guide.md).

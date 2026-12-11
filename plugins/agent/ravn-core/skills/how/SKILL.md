---
name: how
description: >-
  Trace this repo's code as it runs today before answering "how does X work",
  "where is X handled", "what calls this", or "how do I add another one like
  X": walk the current call path and the pattern to copy. For why it was built
  that way, use why.
license: See LICENSE.txt
---

# How

Adapted from pstack `how`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Keep the working tree unchanged. If scope is ambiguous, state the interpretation you traced.

1. **Trace.** Read the entry point, the handoffs it makes, and the destination in source. Trace gates that can reject, skip, retry, or otherwise change the result. For a request to extend a pattern, find the closest working example and the check that exercises it.
2. **Explain.** Walk the relevant path in order, naming the files and symbols that establish each handoff. If extending the pattern, name the places the engineer would change and the checks that would prove it works.

Trace directly unless independent paths can be delegated and their results collected before delivery.

For historical rationale, use [Why](../why/SKILL.md). For a proposed interface or seam, use [Codebase Design](../codebase-design/SKILL.md).

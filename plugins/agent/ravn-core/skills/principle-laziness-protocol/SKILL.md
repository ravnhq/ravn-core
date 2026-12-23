---
name: principle-laziness-protocol
description: >-
  Use when deciding whether to add a new helper, abstraction, config, or module
  versus making the smallest direct change ("should I build a helper or keep it
  minimal?", "smallest diff"). Read before adding files, options, or layers.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Laziness Protocol

Adapted from pstack `principle-laziness-protocol`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

- **Look before you write.** Search the repo, the standard library, and the installed dependencies for something that already does it. Extend that.
- **Prefer deletion.** If removing code solves the problem, remove it.
- **Solve today's case.** Leave out options, hooks, and parameters that no caller uses.
- **Decide once.** Put a choice behind one source of truth and pass the result along, instead of repeating the condition in several places.
- **Keep the diff on the request.** Every changed line should trace back to it. Report unrelated cleanup, or give it its own change.

Small means less for a reader to understand, not fewer characters. The smallest change still fixes the cause ([Fix Root Causes](../principle-fix-root-causes/SKILL.md)), handles the errors a real caller can hit, and gets checked. A one-line guard over a symptom is a smaller diff and the wrong fix.

**The test:** remove each new file, function, and option in turn. If the request is still met, leave it out.

Distinct from [Subtract Before You Add](../principle-subtract-before-you-add/SKILL.md), which orders removal ahead of new work.

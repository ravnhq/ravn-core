---
name: principle-laziness-protocol
description: >-
  Use when asked for the smallest diff or deciding whether to add a helper,
  file, abstraction or config option.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Laziness Protocol

Adapted from pstack `principle-laziness-protocol`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Minimize what the reader must understand. The change must still [fix the cause](../principle-fix-root-causes/SKILL.md), handle real caller errors and pass its checks.

- Prefer deletion when it solves the problem. Search the repo, standard library and installed dependencies for a solution to reuse or extend.
- Decide once and pass the result along. Add options, hooks and parameters only for existing callers.
- Trace each changed line to the request. Report unrelated cleanup separately.

For each new file, function and option, ask what would fail without it. If the request still holds, leave it out.

For the order of changes, see [Subtract Before You Add](../principle-subtract-before-you-add/SKILL.md).

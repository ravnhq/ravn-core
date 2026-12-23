---
name: principle-experience-first
description: >-
  Use when evaluating whether a UI, product, UX, or API shortcut is good enough
  for the user versus cheaper to build ("good enough?", "zero work vs UX",
  "worth the polish?"). Read before recommending a tradeoff.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Experience First

Adapted from pstack `principle-experience-first`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Identify the user and their task. For existing work, read the code and state what the user sees today. That user might import a library or read an error at 3 a.m.

Walk their path end to end. Count waits, guesses and backtracking. Include first use, loading, slow responses, empty results, errors and defaults. Finish the main task before adding more features or controls. When the choice depends on feel, try a [Prototype](../prototype/SKILL.md).

Recommend one option. Describe the effect on the user ("search takes two seconds per keystroke") and the cost to build it. Show both options when the better experience costs much more. Leave scope to the user and preserve security, privacy, accessibility and data safety.

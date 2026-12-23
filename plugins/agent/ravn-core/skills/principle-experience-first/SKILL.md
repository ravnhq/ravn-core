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

The user is whoever consumes the work: the person at the screen, the colleague who imports the library, or the engineer who reads the error at 3 a.m.

If the thing already exists, read its code before you answer, and say who uses it and what it shows them today. General advice about labels or layouts is not an answer.

- **Start from what they are trying to do.** Walk their path from start to finish before choosing the implementation.
- **Ship fewer things, finished.** Three polished features beat ten rough ones. Every control and option has to earn its place in the main task.
- **Finish the edges.** Loading, empty, error, slow, and first-use states are part of the feature. So are the error text and the default values.
- **Try it before you commit.** When the right answer depends on feel, use [Prototype](../prototype/SKILL.md).
- **Explain tradeoffs from their side.** "Search waits two seconds on every keystroke", not "we skip the index".

Recommend one option and say what it costs to build, even when that is little. When the better experience costs much more, show both. Scope is the user's call. Security, privacy, accessibility, and data safety are not traded for smoothness.

**The test:** use the result as that person would, and count the moments you had to wait, guess, or go back.

---
name: prototype
description: Compare throwaway variants and recommend a design or behavior from observed results.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Prototype

Adapted from the pstack Prototype playbook and `principle-exhaust-the-design-space`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

## Step 1. Name the decision

State the open question and the observation that would settle it. For module interfaces use [Design It Twice](../codebase-design/DESIGN-IT-TWICE.md). If the choice is settled, skip prototyping. Build only when requested (Step 4).

## Step 2. Build two or three real alternatives

Work in scratch space outside product source. Vary the approach, including one option the user didn't suggest. Skip tests, abstractions and production frameworks.

- For look and feel, use plain HTML, CSS and JS or the lightest suitable stack. Borrow existing design tokens. Put variants on one page with a labeled switcher and identical realistic data spanning extremes, typical values, long names, empty states and errors.
- For behavior or timing, write the smallest script that exercises each variant against the same real library, service or data shape.

## Step 3. Observe each one

Use and screenshot each visual variant. Run each behavioral variant and save its output. Compare results against Step 1 using [Experience First](../principle-experience-first/SKILL.md) for product tradeoffs. Settle empirical questions. Leave taste and product direction to the user.

## Step 4. Hand over the decision

Lead with a recommendation. Give each variant's screenshot or output and main tradeoff, remaining questions and the scratch path. Leave throwaway code there uncommitted. For requested implementation, build fresh with [ship-this](../ship-this/SKILL.md).

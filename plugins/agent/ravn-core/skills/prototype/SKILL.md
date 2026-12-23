---
name: prototype
description: Settle a design, interaction, or behavior question by building throwaway variants, comparing them side by side, and recommending one.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Prototype

Adapted from the pstack Prototype playbook and `principle-exhaust-the-design-space`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

The output is a decision. The code is thrown away, so favor speed over polish: no tests, no abstractions, no production framework.

## Step 1. Name the decision

Write the question the prototype answers ("does inline editing beat a drawer for 50 rows?") and what you would need to see to choose. If there is no open question, skip the prototype and build with [ship-this](../ship-this/SKILL.md). For the interface of a module, use [Design It Twice](../codebase-design/DESIGN-IT-TWICE.md).

## Step 2. Build two or three real alternatives

Work in a scratch directory outside the product source. Make the variants differ in approach, not in color or wording, and include one the user did not ask for.

- **Look or feel:** plain HTML, CSS, and JavaScript, or the lightest stack that shows the idea. Put every variant on one page behind a labeled switcher. Use realistic content that covers the range the product produces, such as a high, a middle, and a low value, plus long names, empty states, and errors.
- **Behavior or timing:** the smallest script that runs the question against the real library, service, or data shape.

If the product has a design system, borrow its tokens so the comparison is about the idea.

## Step 3. Observe each one

Open each visual variant, use it, and take a screenshot. Run each behavioral variant and keep its output. Judge what you saw against Step 1, using [Experience First](../principle-experience-first/SKILL.md) for product tradeoffs.

A question a run can answer is yours to settle. Leave taste and product direction to the user, with your recommendation.

## Step 4. Hand over the decision

Leave the scratch directory in place and out of the commit. When the user wants the real thing, build it fresh with [ship-this](../ship-this/SKILL.md) instead of growing the prototype.

**Reply:** your recommendation first, then each variant with its screenshot or output and its main tradeoff, what is still unanswered, and the scratch path. Say that the code is throwaway.

---
name: principle-build-the-lever
description: Turn repeated edits, analysis, or proof into a tool others can rerun.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Build the Lever

Adapted from pstack `principle-build-the-lever`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Build a tool for the same edit at three or more call sites, work that will recur, or a one-off check others must rerun. Do smaller edits by hand unless the workflow requires a tool.

## Rules

- Choose the smallest tool. Use a codemod for edits, a query for analysis, or a scripted check for [proof](../principle-prove-it-works/SKILL.md). Reuse existing lints, type checks, tests and evals for prose audits.
- Do one unit by hand. Run the tool on the original input and diff against that result. Apply it to the full set, then rerun it. Require no further changes.
- Keep the tool in the repo, outside the subtree it migrates so old-name searches stay accurate.
- Prefer one script to parallel agents when it can handle every unit. If delegating, put the recipe, checks and off-limits files in a shared skill outside the agents' write scope.

## Hand-back

Report the tool's path, command, files changed and rerun result.

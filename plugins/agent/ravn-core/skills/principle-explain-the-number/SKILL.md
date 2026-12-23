---
name: principle-explain-the-number
description: >-
  Use before measuring, trusting or acting on a benchmark or eval result.
  Check what a speedup, regression, latency, throughput or score measures.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Explain the Number

Adapted from pstack `principle-explain-the-number`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

For performance, follow the [benchmark checklist](BENCHMARK-CHECKLIST.md) before measuring or judging a claim. It defines when a one-run ballpark suffices and when to investigate further.

1. State which result would change the decision and how much variation could hide it.
2. Verify the [actual result](../principle-prove-it-works/SKILL.md). Check what completed, failed, used cached results or skipped work.
3. Identify what limits the result from run evidence. For evals, account for every planned trial, separate missing evidence from task failures and check whether the gap holds across repeats and models. Explain why the scenario matters.
4. Report the run count, spread, limiting factor and evidence. When variation exceeds the effect, stop short of claiming a difference.

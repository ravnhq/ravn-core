# Hillclimb

Adapted from the pstack Hillclimb playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Start after [Optimize](SKILL.md) Steps 1–3.

## Set up

1. Pair the target with a minimum attempt count. Use the user's numbers or state defaults before starting.
2. Compare an easy workload with the hard one. If the measurement cannot distinguish them, fix it. Commit a harness that reports errors and work completed. Any harness change requires a new baseline and restart.
3. Open a log with [Show Me Your Work](../show-me-your-work/SKILL.md).

## Loop

Read the log. Choose one hypothesis in Optimize Step 4's order. Change that mechanism and rerun the frozen measurement and tests.

- Revert any wrong output or failed test, even on a speedup.
- Count a gain only above the run-to-run spread. Commit each win separately. A pure simplification that holds performance may stay as a separate change, never as a gain. Otherwise revert the attempt in full.
- Log every attempt's hypothesis, before and after, tests and keep/revert decision.

Parallel experiments need separate worktrees. Measure one at a time and remeasure on top of all kept changes.

## Stall and stop

After three consecutive rejections, profile again. Change approach or combine two near misses as one new attempt.

Require both target and minimum attempts unless a fresh profile proves the remaining cost is outside your control. Keep the original target and measurement. Report any miss.

Return to Optimize Step 6. Include target, baseline and final spread, attempts kept and reverted, one line per kept change, log path and next idea.

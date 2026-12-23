# Hillclimb

Adapted from the pstack Hillclimb playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

A loop for one number and one target: one change, one measurement, keep or revert. Start with the reproduction, baseline, and limiter from [Optimize](SKILL.md) Steps 1 to 3.

## Set up

1. **Fix the stop rule.** Pair a target with a minimum number of attempts, such as "50% faster and at least 10 attempts", so one lucky run cannot end the work. Use the user's numbers. Without them, pick defaults, state them, and start.
2. **Prove the measurement can tell cases apart.** Run an easy workload and the hard one. If the numbers do not separate, change the workload or the metric.
3. **Freeze the measurement.** Commit it, and make it print its error count and how much work it did. From here on, editing it restarts the run from a new baseline.
4. **Open a log** with [Show Me Your Work](../show-me-your-work/SKILL.md), one row per attempt: hypothesis, before, after, tests, kept or reverted.

## Loop

1. Read the log. Pick a hypothesis that names a mechanism ("the parser re-reads the file per row"), taking Optimize Step 4's order.
2. Make that one change.
3. Run the frozen measurement and the tests.
4. Keep it only when the gain is larger than the spread and the tests pass. Commit it alone. Otherwise revert it in full.
5. Log the row either way.

Independent hypotheses can run in parallel when each has its own worktree. Measure them one at a time, because parallel runs compete for the machine, and remeasure each on top of the changes already kept.

## Stall and stop

After three rejected attempts in a row, profile again, because the limiter has usually moved. Then try a different kind of fix, or combine two near misses as one new attempt.

Stop when the stop rule is met, or when a fresh profile shows the remaining cost is outside what you can change. Report a missed target as missed. Never lower the target or loosen the measurement to reach it.

Revert a win that breaks behavior. Keep a simplification that holds the number.

**Reply:** target, baseline and final number with spread, attempts kept and reverted, one line per kept change, the log path, and the next idea you would try.

---
name: optimize
description: Improve one measured metric with a single fix or a sustained run toward a target.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Optimize

Adapted from the pstack Perf issue and Hillclimb playbooks, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Work on a new branch. Preserve others' edits.

## Step 1. Reproduce the complaint

Name the metric, desired direction and workload (data size, history, concurrency, warm or cold). Follow the [benchmark checklist](../principle-explain-the-number/BENCHMARK-CHECKLIST.md) from the first measurement. Reproduce the complaint before any product edit.

## Step 2. Capture a baseline

Script one rerunnable command. Record the baseline median, range, run count, correct outputs and passing tests. Measure fixed overhead separately, such as an empty process startup.

## Step 3. Find the limiter

Use profiles, traces or counters to identify what bounds the result and map it to a file and symbol. For existing captures or unclear causes, use [Forensics](../bug-fix/references/forensics.md). If no change can help, report where the cost lies.

For repeated attempts toward a target or a request to keep improving, follow [Hillclimb](HILLCLIMB.md) now.

## Step 4. Choose the cheapest kind of fix

Try in order until the target holds. Remove unused work, reuse results, reduce frequency or volume, defer off the critical path, parallelize, then lower the cost per operation. Name what invalidates any cached or deferred result.

## Step 5. Change one thing and measure

Make one change. Alternate old and new runs with the same command. Keep it only if outputs remain correct, tests pass and the gain beats the run-to-run spread. Otherwise revert your change in full and return to Step 3. After two failures for the same suspected limiter, [test the premise](../principle-attack-the-premise/SKILL.md).

## Step 6. Deliver

Only with push authorization, push the branch, open a draft [PR](../pr/SKILL.md) with both measurements under Evidence and follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md).

Lead with the verdict, including any inconclusive result. Give baseline, result and delta with units, run count and spread, the limiter, changes kept and reverted, and the reproduction command.

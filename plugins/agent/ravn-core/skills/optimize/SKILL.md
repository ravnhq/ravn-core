---
name: optimize
description: Improve one measured number, such as latency, memory, bundle size, or build time, with a single proven fix or a sustained hillclimb toward a target.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Optimize

Adapted from the pstack Perf issue and Hillclimb playbooks, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Every fix answers to a measurement. Reading the source suggests a cause; only a run confirms it.

For a target that will take repeated attempts, or a request to keep improving, do Steps 1 to 3 and then follow [Hillclimb](HILLCLIMB.md).

Work on a new branch. Leave changes you did not make untouched.

## Step 1. Reproduce the complaint

Name the number, the direction that counts as better, and the workload the user complained about: data size, history, concurrency, warm or cold. Run that workload and see the problem. If it does not appear, fix the reproduction before touching the code. Measure even when the code looks too small to matter; the reply needs numbers either way.

## Step 2. Capture a baseline

Script the measurement as one command that others can rerun, and vet it with the [benchmark checklist](../principle-explain-the-number/BENCHMARK-CHECKLIST.md). Record the median, the range, the run count, and a passing run of the tests that must stay green.

## Step 3. Find the limiter

Profile the workload and map the cost to a file and symbol. If the capture already exists or the cause stays unclear, use [Forensics](../bug-fix/references/forensics.md).

Measure the fixed cost too, such as an empty run that only starts the process, so you know how much of the number the code can change.

Done when a profile, trace, or counter names what bounds the number. That holds when you change nothing: say what the time goes to instead. "This loop looks slow" is not a limiter.

## Step 4. Choose the cheapest kind of fix

Try these in order and stop at the first that meets the target:

1. Don't do it. Remove work whose result nothing uses.
2. Do it once. Reuse the result.
3. Do it less often, or on less data.
4. Do it later, off the path the user waits on.
5. Do it at the same time as something else.
6. Do it cheaper.

A cache or a deferral adds state that can go stale. Name what invalidates it.

## Step 5. Change one thing and measure

Make one change, rerun the same command, and rerun the tests. Keep the change only when the gain is larger than the run-to-run spread and the tests pass. Otherwise revert it in full and return to Step 3.

If two fixes for the same suspected limiter fail, use [Attack the Premise](../principle-attack-the-premise/SKILL.md).

## Step 6. Deliver

Push only with the user's authorization. Then open a draft PR with a body from the [pr skill](../pr/SKILL.md), with both measurements under Evidence, and follow [Deliver Green CI](../ship-this/DELIVER-GREEN-CI.md).

**Reply:** baseline, result, and change with units, run count, and spread; the limiter; what you kept and reverted; and the command that reproduces the numbers. When the result is inconclusive, say that first.

# Benchmark checklist

Adapted from pstack `benchmark-checklist`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Use for PR comparisons, regressions, [hillclimbs](../ship-this/references/optimize/HILLCLIMB.md), and library or config choices. Answer each question with run evidence.

For a **quick ballpark the user requested**, run once, check 4 and 7, and label it a single run. Apply the rest if that run looks wrong. Choosing between options always requires the full procedure.

## Before you run anything

- Write the claim you intend to test, including metric and workload ("export is 30% faster at p50 on 60k rows"). Read the script for what it times, counts and ignores.
- Compare load (`uptime`) with core count (`node -p "require('node:os').cpus().length"`). Identify competing work. If you cannot isolate the run, interleave the sides and report the noise.

## The questions

1. **Why not double?** Find the limiting resource or code path in a separate profiling run. Use per-process CPU, runtime profiles, I/O wait or syscall counts. Map the hot spot to source. Check whether the load generator saturates first. Explain a flat result before dismissing a change.
2. **Was it tuned?** Match versions, data and production conditions on both sides, including release builds, flags, environment, batching, transactions, pools and cache state. If a setting limits one side (debug build, per-row commits, missing index), tune it and remeasure. An untuned comparison cannot settle adoption.
3. **Did it break limits?** Check throughput against bandwidth or CPU capacity, and time saved against the cost removed. Eliminating 10% of runtime can cut elapsed time by at most 10% (about 1.11× speedup). Investigate impossible gains for caching, no-ops or bugs.
4. **Did it error?** Count failures, timeouts, retries and non-success responses. Add counters if missing. Check outputs for correctness. Fast rejections can look like gains.
5. **Does it reproduce?** Alternate sides for at least five runs each to balance warmup, caches and drift. Report median and range. A gap smaller than run-to-run variation is no measurable difference. For close calls, use a rank-sum test or the harness's statistics.
6. **Does it matter?** Measure the end-to-end path a user waits on with realistic sizes and concurrency. Report each microbenchmark's share of the whole.
7. **Did it even happen?** Confirm the timed region includes the completed work and consumes the result. Verify requests received, rows written or bytes read. Look for unconsumed generators, unawaited promises, timeouts and work the JIT can discard.

## Report

Lead with faster, slower, no measurable difference or inconclusive. Include units, run count, median, range and limiter. Call a comparison inconclusive if a side ran untuned, checks 4 or 7 lack evidence, or a claimed difference has no identified limiter. Name the gap.

For a PR, link the run evidence and follow the [PR skill](../pr/SKILL.md).

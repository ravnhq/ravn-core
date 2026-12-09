---
name: principle-separate-before-serializing-shared-state
description: >-
  Use when designing state that parallel agents, workers, jobs, or processes
  write ("overlapping jobs", "race condition", "do we need a lock"). Give each
  writer its own file, key, or branch first; serialize only a real single-writer
  invariant.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Separate Before Serializing Shared State

Adapted from pstack `principle-separate-before-serializing-shared-state`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Instructions alone cannot serialize writers.

1. **Identify shared mutable state** (files both read and write, branches both push to, APIs both define and consume).
2. **Separate independent facts.** Give each writer its own file, key, branch, or state directory and merge on read. Two workers updating different fields by rewriting one file still share a write target.
3. **Only when one shared write target is a real invariant, serialize access structurally** (lockfiles, sequential phases, single-writer actor, or atomic compare-and-swap). Treat "we need a lock" as a design smell to check, not as the default answer.

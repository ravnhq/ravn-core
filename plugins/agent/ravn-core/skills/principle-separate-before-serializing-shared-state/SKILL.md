---
name: principle-separate-before-serializing-shared-state
description: >-
  Use when concurrent workers, jobs or agents can overwrite each other's
  state, race on writes or might need a lock.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Separate Before Serializing Shared State

Adapted from pstack `principle-separate-before-serializing-shared-state`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

1. Name each writer and its actual write target. Replacing one file atomically can still lose another worker's update to a different field.
2. Give independent results separate files, keys, branches or directories. Merge on read.
3. If one canonical update is required, state the invariant. Enforce it across **all** writers with a lock, sequential phases, a single writer or atomic compare-and-swap.

Check overlapping writes. Both independent results must survive, or the shared invariant must hold.

---
name: principle-make-operations-idempotent
description: >-
  Use when writing or reviewing a command, migration, setup or job that
  might run twice or retry after a crash or partial write.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Make Operations Idempotent

Adapted from pstack `principle-make-operations-idempotent`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Read current state, compare it with the goal and apply only the difference. A successful rerun should find nothing left to do.

At each possible interruption, distinguish stale locks, temporary files, partial records and claimed jobs from live work. Use evidence that survives the interruption. For example, compare contents instead of creation order, or stage a file and rename it into place.

Run twice, then interrupt at each durable write and retry in isolation. Compare final state **and side effects** with one clean run. Reconcile any divergence, including duplicate effects.

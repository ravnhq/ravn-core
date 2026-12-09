---
name: principle-make-operations-idempotent
description: >-
  Use when writing or reviewing a command, migration, job, or setup script that
  may crash, restart, retry, or run twice ("is this retry-safe", "what if this
  runs twice"). Make it converge to the same end state whatever a prior run
  left.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Make Operations Idempotent

Adapted from pstack `principle-make-operations-idempotent`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

**The idea:** derive each step from the state that exists, not from what the previous run meant to do. Read the current state, compare it to the goal, and apply only the difference. A repeat then finds nothing left to do.

Anything a run leaves behind, such as a lock, a temporary file, a half-written record, or a claimed job, must be recognizable as stale by the next run. Judge staleness by evidence that stays true wherever the previous run could have stopped, not only in the common case. For example, write to a temporary path and rename it into place, or compare artifacts by content instead of by creation order.

Run twice, then interrupt at each durable write and retry. Compare final state and side effects with a clean run. Reconcile any partial state that changes the outcome.

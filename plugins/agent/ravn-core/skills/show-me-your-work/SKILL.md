---
name: show-me-your-work
description: >-
  Log decisions and evidence for unattended or multi-phase work. Use for
  "show your work", "log your decisions" or leaving a trail for later review.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Show me your work

Adapted from pstack `show-me-your-work`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

## The format

Use one append-only TSV per task. Record what you chose, why (including how a principle affected the choice), proof (SHA, PR, `file:line` or artifact path) and observed result, even if open or inconclusive.

## Logging a row

Log each fork, completed unit with verification result, blocker, gate fix, pivot or revert with its trigger. In a loop, append one row per iteration. Use the bundled script.

```bash
node <this-skill-dir>/scripts/log.ts <logfile> <phase> <decision> <why> <evidence> <result>
```

A run spans one conversation, including later turns and compaction. A pickup, replacement agent or new chat starts another run.

Check the tail before appending in a later turn. Use phase `start` for your first row in a nonempty log and your first row after another run's `start`, nowhere else. Name the preceding `ts` range you didn't write and put your run ID (session or agent) in `evidence`.

## Where it lives

Use `decisions.tsv` in the working directory or `.audit/<task-slug>.tsv` for concurrent tasks. Prefer evidence from committed scripts. Keep the log out of Git unless reviewers need the trail to trust the result.

## Audit the log against the run

Check only this run's transcript or, if unavailable, the conversation in context. Your rows begin with each of your `start` rows (or row one if you created the log) and end before another run's `start`.

Verify each row records a real decision or action and its evidence resolves and proves the claim. Append missing forks, pivots and abandoned approaches that shaped the work. Supersede false or unsupported rows by appending what happened and valid proof. Correct another run's row only if this run disproves it.

## Independent review of the trail

Before reporting, give only the trail and this run's transcript to a fresh subagent with no prior involvement, or a new session if subagents are unavailable. Require the same harness and model family for the trail review only. Code reviewers are unrestricted by this rule.

Have the reviewer flag weak evidence, skipped or unproven checks, risky choices and easily missed gaps without editing. Your own audit cannot substitute.

When a run produces a trail, end every reply with **Attention**. Start with `reviewed by <model>`, then list flags by row or moment, or "No flags" after a clean review. If review is unavailable, report that gap without claiming a review.

## Composing this skill

Use this format for other workflows' decision trails. Include their required evidence and verdicts.

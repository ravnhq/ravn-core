---
name: statechart
description: >-
  Use for “draw this state machine”, checking a TLA+ spec or reading TLC
  results. Show a Mermaid statechart and shortest paths to rule violations.
license: See LICENSE.txt
---

# Statechart

Start from the TLA+ spec and config. Create missing ones outside the repo. Encode each agreed rule as an `INVARIANT`, `Next` as a disjunction of named actions and valid terminal states with a no-op `Done` action.

The helper downloads and verifies a pinned sTLA+ executable on first use. Offline, set `STLA` to the path of a local `stla` executable. Report installation failures as setup errors.

```sh
node <this-skill-dir>/scripts/statechart.ts SPEC.tla --out <fresh-scratch-dir>
```

- For reader-facing state and action labels, read [View model](references/view-model.md) before writing `--view`.
- Read [TLC output](references/read-tlc-report.md) before interpreting a run. Exit 1 means a rule broke. Exit 2 means the check failed to run.
- For an image or a large chart, follow [Rendering](references/render.md).

Return `chart.mmd` as Mermaid, each broken rule in the reader's words with its numbered path, exclusions and a rerun command with a fresh output directory. If no chart was emitted, explain why and provide the report and state count when available.

Replay each path against the real code or a test before calling it a bug. Correct impossible model steps. Rerun affected checks or charts after spec, bounds, config or view changes.

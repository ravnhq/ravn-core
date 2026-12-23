---
name: bad-test-terminator
description: >-
  Use for "our tests are flaky", brittle suites or too many mocks. Prune
  useless tests or install or update Oxlint guards. For one failing test,
  use principle-test-the-contract.
license: MIT
---

# Bad test terminator

## Choose the path

Check repo instructions, `git status`, test package, package manager, linter and runner. Cleanup alone means prune only. If scope is missing, ask whether to prune, install/update guards, or do both. Wait for the choice.

- **Prune only** works on any stack, even with existing guards. [Prune the suite](#prune-the-suite). Confirm with `git diff` and `git status` that dependencies, guards, lint and runner settings, repeat scripts and CI stayed untouched except for dropping deleted tests' baseline entries. Stop here.
- **Existing guards** (`bad-test-terminator` or `test-guards`) require [Update](references/update.md), migrating legacy names first.
- **New guards** need Vitest, Jest, Bun or Node with Oxlint or no linter. Report unsupported tooling and the missing prerequisite. Otherwise read [Fresh install](references/install.md) before editing each test package. Give each runner its own file patterns and verify separately.

For a combined request, install or update first, fix every finding directly, then prune. Rerun the self-check under the repo config after tooling, guard version or pattern changes.

## Prune the suite

Use the [pruning rubric](references/prune.md) to classify and settle every test in scope, even those that pass all guards. Run the suite. Report the results, what each deleted test depended on and the contract each rewrite protects.

## Fixing a finding

| Finding | Replace it with |
| --- | --- |
| Wall clock or timers | Fixed fake timers or `it.effect` with `TestClock.adjust` |
| `it.live`, `Effect.run*`, `excludeTestServices` | Return the effect from `it.effect` on test services |
| Randomness | Fixed values or seed |
| Real network | In-process handler or injected fake client |
| Retry or `.flakyTest` | Control time, order, concurrency or network |
| `.only`, `.skip` | Fix, delete, or gate on a genuine platform condition |
| Module mocks, spies, call trackers | Real behavior or a recording fake if calls are the contract |
| Snapshot or no assertion | Assert the contract or prune |

See [Runner setup](references/runners.md) for commands. For end-to-end tests needing real time or network, agree on a narrow file override and record it under Deviations in `UPSTREAM.md`. For gaps, extra protections or rationale, see [Missed cases](references/why.md#bad-tests-the-guards-miss), [Optional guards](references/optional-guards.md) or [Why each guard exists](references/why.md).

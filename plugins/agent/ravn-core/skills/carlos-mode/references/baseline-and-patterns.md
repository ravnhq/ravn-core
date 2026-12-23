# Baseline measurements and bad-test patterns

Use in [Carlos Mode](../SKILL.md) Phases 0, 6 and 8. Adapt commands to the repo.

## Phase 0 measurement commands

Record the date, revision, workload and commands so Phase 8 can repeat each measurement. Flag missing or truncated data, including host query limits.

| Metric | Method |
|---|---|
| Weekly merges, last 3 months | `gh pr list --state merged --limit 1000 --search "merged:>=YYYY-MM-DD" --json number,createdAt,mergedAt,reviews`. Count by merge week. |
| Median and p75 hours open to merge | Subtract `createdAt` from `mergedAt` for each merged PR. |
| Median merge hours with and without requested changes | Split by whether any review records `CHANGES_REQUESTED`. |
| Markdown files and skills | Count tracked files with `git ls-files '*.md'` and `git ls-files 'SKILL.md' '*/SKILL.md'`. |
| Test lines, fixed sleeps and weak assertions | Count lines across tracked tests and inspect the patterns below. |
| Peak RAM and wall time for tests, typecheck and lint | Run each alone with `/usr/bin/time -v` on Linux or `/usr/bin/time -l` on macOS. |
| Slowest PR quality loop | Compare CI job durations, local mutation and end-to-end loops. |
| Error rate and p99 latency per external CI dependency | Use service metrics or CI logs with request counts and timings. |
| Lint warnings and custom lint rules | Count warning diagnostics and custom rules in use. |

## Progress ledger template (`CARLOS_MODE.md`)

Use one row per metric above. Record each phase's approval separately from its completion.

```markdown
# Carlos Mode Ledger

Active phase and next action

## Baseline vs. Current

| Metric | Phase 0 | Current / Phase 8 | Evidence or gap |
|---|---|---|---|

## Phase 1: Ranked root causes

| Rank | Root cause | Est. hours lost | Evidence locators | Status / PR |
|---|---|---|---|---|

## Hook audit

| Hook | Runs | Real mistakes blocked | Time cost | Verdict |
|---|---|---|---|---|

## Phase log

| Phase | Status | Commit / PR | Checks and missed targets | Approval |
|---|---|---|---|---|
```

## Bad-test patterns

Count in Phase 0. Verify each match against real behavior before pruning in Phase 6.

| Candidate | Example |
|---|---|
| Silent skip | `if (!id) return` |
| Type or constant only | `expect(typeof x).toBe("string")` |
| Cannot fail | `expect(arr.length).toBeGreaterThanOrEqual(0)` |
| Loop may be empty | `results.forEach(r => expect(...))` |
| Existence only | `expect(x).toBeDefined()` |
| Fixed wait | `await sleep(500)` |
| Mocks owned code | Mock of a helper under test |
| Wrong role | An admin-only test passes for anyone |
| Never runs | A test outside runner globs |

For JS/TS, start with this search. Inspect matches before counting.

```bash
rg -c 'toBeGreaterThanOrEqual\(0\)|typeof .*\)\.toBe\("|\.forEach\(.*expect|toBeDefined\(\)|sleep\(|setTimeout\(' -g '*.test.*' -g '*.spec.*'
```

## Approaches to reject

Enforce mechanical requirements in code. Fix nondeterminism at its source. Keep bulk test rewrites and mutation runs behind the phase gates. Adding CI shards, bumping timeouts or switching providers can hide the original cost.

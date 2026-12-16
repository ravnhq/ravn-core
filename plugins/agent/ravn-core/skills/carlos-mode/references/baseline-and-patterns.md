# Baseline measurements and bad-test patterns

Reference for [Carlos Mode](../SKILL.md) Phases 0, 6, and 8.

## Phase 0 measurement commands

Adapt commands to the repository's language, test runner, and VCS host. Record missing data sources explicitly rather than guessing.

| Metric | How to measure |
|---|---|
| PRs merged per week (last 3 months) | `gh pr list --state merged --limit 1000 --search "merged:>=YYYY-MM-DD" --json number,createdAt,mergedAt,reviews` |
| Median and p75 hours open to merge | Compute `mergedAt - createdAt` across the merged PR JSON |
| Median merge time with vs. without requested changes | Partition the merged PR JSON by whether `reviews` includes `CHANGES_REQUESTED` |
| Markdown files and agent skills | `git ls-files '*.md' \| wc -l` and `git ls-files '*SKILL.md' \| wc -l` (count tracked repo files only so untracked harness-installed skills are excluded) |
| Test LOC, fixed sleeps, weak assertions | Line count over tracked test files (adapt globs to the repo's test layout) plus pattern counts below |
| Peak RAM and wall time (tests, typecheck, lint) | `/usr/bin/time -v <cmd>` (Linux) or `/usr/bin/time -l <cmd>` (macOS); run one at a time |
| Slowest PR quality loop | Inspect CI workflow run durations (`gh run list`, job timings) and local mutation/E2E loops |
| External service error rate and p99 | Query service metrics or CI failure logs for auth, feature flags, mock servers, or third-party APIs |
| Lint warnings and custom lint rules | Run the repo linter and count warning diagnostics and custom rule files |

## Progress ledger template (`CARLOS_MODE.md`)

```markdown
# Carlos Mode Ledger

- **Current phase:** Phase 0 (Baseline)
- **Next action:** Complete baseline measurements and review with user

## Baseline vs. Current

| Metric | Phase 0 (Before) | Current / Phase 8 (After) | Notes / Gaps |
|---|---|---|---|
| PRs merged / week (3 mo) | | | |
| Open-to-merge median / p75 (h) | | | |
| Merge median: changes requested vs. clean (h) | | | |
| Markdown files / skills | | | |
| Test LOC / sleeps / weak assertions | | | |
| Peak RAM & wall time (tests / typecheck / lint) | | | |
| Slowest PR quality loop | | | |
| External CI service error rate / p99 | | | |
| Lint warnings / custom lint rules | | | |

## Phase 1: Ranked root causes

| Rank | Root cause | Est. hours lost | Evidence locators | Status / PR |
|---|---|---|---|---|

## Hook audit

| Hook | Runs | Real mistakes blocked | Time cost | Verdict |
|---|---|---|---|---|

## Phase log

- [ ] Phase 0: Baseline
- [ ] Phase 1: Find what hurts
- [ ] Phase 2: Strip dead prose and prove cold setup
- [ ] Phase 3: Verify like a user
- [ ] Phase 4: Make mistakes impossible
- [ ] Phase 5: Prove the checks fail
- [ ] Phase 6: Prune dead tests
- [ ] Phase 7: Speed up or rebuild the bottleneck
- [ ] Phase 8: Re-baseline, reshape, and lock in the routine
```

## Bad-test patterns

Hunt and count these in Phase 0 and eliminate them in Phase 6 (adapt syntax and globs to the repository's language and test runner):

| Pattern | Example |
|---|---|
| Skips itself when data is missing | `if (!id) return` |
| Checks only a type or a constant | `expect(typeof x).toBe("string")` |
| Cannot fail | `expect(arr.length).toBeGreaterThanOrEqual(0)` |
| Asserts inside a loop over maybe-empty results | `results.forEach(r => expect(...))` |
| Checks only existence | `expect(x).toBeDefined()` |
| Waits a fixed time | `await sleep(500)`, `setTimeout` in tests |
| Mocks code owned by this repo instead of an external boundary | Mocking internal helpers or services under test |
| Runs as the wrong role | An "admin only" test that passes for any role |
| Never runs | Test files outside the test runner's globs |

Starter `rg` count for JS/TS suites:

```bash
rg -c 'toBeGreaterThanOrEqual\(0\)|typeof .*\)\.toBe\("|\.forEach\(.*expect|toBeDefined\(\)|sleep\(|setTimeout\(' -g '*.test.*' -g '*.spec.*'
```

## Approaches to reject

Reject these detours when they come up during cleanup:

- **Bulk test rewrites before Phase 4–5 guards exist:** produces PRs nobody can trust.
- **Tight regression gates (e.g., failing on 1% slowdown) on a noisy suite:** all noise, no signal.
- **Prose rules for mechanical requirements** (such as requiring demo videos in Markdown): enforce mechanically or drop.
- **Offloading `tsc` or tests to bigger cloud boxes or heap caps:** treats the RAM symptom and leaves extra machinery behind.
- **Adding CI shards or bigger runners instead of fixing slowness:** stays slow and costs more.
- **Running mutation testing on top of unpruned dead tests:** wastes hours on low-signal tests; prune in Phase 6 first.
- **Retries, bumped timeouts, or provider swaps for flaky tests:** buys a week at most; fix the nondeterminism.

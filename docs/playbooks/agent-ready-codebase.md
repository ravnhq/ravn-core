# Make a rotting codebase safe for coding agents

Use this when agents have become a tax on a repo: PRs wait days, CI stays red, tests eat RAM, and agents keep repeating the same mistakes. The numbers below come from one Ravn project that ran this sequence over six weeks.

To have an agent run it for you, invoke the [`carlos-mode`](../../plugins/agent/ravn-core/skills/carlos-mode/SKILL.md) skill (`/carlos-mode` in Grok Build or OpenCode, `/ravn-core:carlos-mode` in Claude Code, `$carlos-mode` in Codex, `/skill:carlos-mode` in Pi) or paste [the agent prompt](agent-ready-codebase-prompt.md).

| | Before | After |
|---|---|---|
| PRs merged per day | 3.0 | 9.8 |
| Median hours from open to merge | 68 | 11 |
| Mutation testing on a 4-PR stack | 17 h | 27 min |

## Is this your repo?

- [ ] Median time to merge is over 2 days, and PRs with requested changes take about 10× longer
- [ ] CI is usually red, and the fix is "retry it", "add a sleep" or "buy a bigger runner"
- [ ] Tests, typecheck or lint run out of memory, or `--max-old-space-size` is everywhere
- [ ] QA catches what CI should catch
- [ ] Agents repeat mistakes that a markdown rule already forbids
- [ ] You have more skills and rule docs than lint rules
- [ ] Mutation testing or another quality check is too slow to run on every PR
- [ ] An external service (feature flags, auth, a mock server) keeps turning CI red

Agents copy what the repo shows, not what a markdown file asks for. Every bad pattern left in the code is a template for the next PR, so fix the code and add guards before you write more prose or try a big refactor.

## The sequence at a glance

| Step | Use | Done when |
|---|---|---|
| [0. Baseline](#step-0-baseline) | `gh`, `rg`, `time` | One table of numbers that every later step reports against |
| [1. Find what hurts](#step-1-find-what-hurts) | `learn-from-sessions` | A ranked list of repeated mistakes, with links |
| [2. Delete dead prose](#step-2-delete-dead-prose) | `writing-for-agents`, `agent-readiness` | An agent sets up and tests a clean clone without help |
| [3. Verify like a user](#step-3-verify-like-a-user) | `verification-skill`, `session-pickup` | Cheap models finish the main flow, and sign-in takes a few tool calls |
| [4. Make mistakes impossible](#step-4-make-mistakes-impossible) | `correct` | 0 lint warnings, and every repeated mistake has a tested check |
| [5. Prove the checks fail](#step-5-prove-the-checks-fail) | `principle-prove-it-works` | Every planted violation turns CI red |
| [6. Prune dead tests](#step-6-prune-dead-tests) | `bad-test-terminator` | A smaller suite, with no app code changed |
| [7. Speed up](#step-7-speed-up) | a numeric target | Each slow loop meets its target |
| [8. Do the big work](#step-8-do-the-big-work) | Repeat the baseline | The before and after table supports the next structural change |

Complete steps 4 and 5 before pruning tests or setting speed gates. The project closed dozens of premature PRs unmerged.

Install [ravn-core](../../README.md) 0.34.0 or later to use the skills in this playbook.

## Rules that hold throughout

- **Fix the cause.** Bigger runners, heap caps, retries and moving checks to `git push` each bought about a week and left more machinery behind.
- **The code is the documentation.** Agents read, write and copy code. Keep a line of prose only for a gotcha the code can't show.
- **No escape hatches.** "The moment we add a single escape hatch for an agent, it will start disrespecting the rules." A false alarm is a bug in the check: fix the check and keep it strict.
- **Clear every existing instance, then add the gate.** A rule that only covers new lines loses, because agents copy the old files.
- **Ask for a number.** "Faster" gets you 10%. "70% speed-up minimum, don't stop until you get it" gets you a redesign.
- **Replace a tool that's still the bottleneck after tuning.** With agents, rebuilding it is often cheaper than living with it.
- **Turn every QA or review miss into a check the same week.**

## Step 0: Baseline

Record these before you change anything. You'll set targets from them and compare against them at the end.

| Metric | How | The project, before |
|---|---|---|
| PRs merged per day or week | `gh pr list --state merged --search "merged:>=YYYY-MM-DD"` | 3.0/day |
| Median and p75 hours from open to merge | PR `createdAt` to `mergedAt` | 68 h, 162 h |
| Median merge time with and without requested changes | review states per PR | 241 h vs 25 h |
| Markdown files and skills | `git ls-files '*.md' \| wc -l` | 549 docs, 26 skills |
| Test lines, fixed sleeps, weak assertions | `rg` counts ([patterns](#bad-test-patterns)) | 531k lines, 89 sleeps |
| Peak RAM and wall time for tests, typecheck, lint | `/usr/bin/time -v` (Linux) or `-l` (macOS) | over 12 GB, stalls |
| Slowest quality loop | wall time per PR | 7 h mutation runs |
| Error rate and p99 of services CI depends on | service metrics | 1,231 errors/h, p99 26–42 s |
| Lint warnings and custom rules | linter output | 1,190 warnings, 8 rules |

## Step 1: Find what hurts

**Use:** `/ravn-core:learn-from-sessions`

Keep the current instructions and hooks in place while collecting evidence. In Step 2, review proposed removals with the owner before deleting anything. Start with the retro.

```text
Learn from the sessions of the past 6 months and the PR review comments. Find every
time QA or a dev asked for changes. What gets the agent stuck? Group the findings by
root cause and rank them by hours lost.
```

Run it a second time to ask which hooks you actually can't live without. Keep the corrections that came from people and ignore the agent's claims about itself. The ranked root causes are your target list for step 4.

> On the project: 506 sessions and 940 review comments. 24 of 61 PRs in one month had changes requested, and one hook ran 181 times, blocked nothing and cost 79 minutes.

## Step 2: Delete dead prose

**Use:** `/ravn-core:agent-readiness`, `/ravn-core:writing-for-agents`

1. Flag stale or duplicated instructions. Verify that removing them preserves behavior, then delete only what the owner approved.
2. Run `agent-readiness`. It clones HEAD into a clean directory, ignores what AGENTS.md claims, runs setup and tests cold, breaks a line of logic to see the tests fail, and tries offline. Fix approved gaps and repeat the checks against the final edits.
3. Run `writing-for-agents` on what's left. Keep shared constraints and gotchas in the entry file. Link to task-specific steps where agents need them. Have a fresh agent that never saw the old text write the replacements.
4. Delete bad examples in the code too. Old test titles that broke the written rules taught agents to break them.

> On the project: 549 → 108 markdown files, 26 → 10 skills. A 120-word rewrite scored the same on evals as the 451-word original.

## Step 3: Verify like a user

**Use:** `/ravn-core:verification-skill`, `/ravn-core:session-pickup`

```text
Grab 10 threads where QA failed us on [area]. Make everything QA raised moot. Use
verification-skill so agents drive the app like a real user.
```

- Give agents project-local commands instead of long Playwright instructions: a sign-in command, production-like seed data, and a way to find usable rows.
- Run evals with cheap models and read the transcripts. Where they waste turns, fix the tooling or the data, not the prose.
- Use `session-pickup` to carry the work across days. It checks live git state instead of trusting the last summary.

> On the project: eval passes went from 35/60 to 60/60, and sign-in from 13 tool calls to 4.

## Step 4: Make mistakes impossible

**Use:** [ravn-core correct](../../plugins/agent/ravn-core/skills/correct/SKILL.md)

```text
Use the ravn-core correct skill. Find the mistakes agents and humans keep repeating. Make each one
impossible instead of documenting it.
```

`correct` reads recent commits, reverts and review comments, groups any mistake that happened twice, and fixes it at the highest level that works, in this order: architecture, types, a lint rule that names the fix, a test, and docs last.

- Turn every warning into an error and fix the existing violations in one sweep.
- Write custom lint rules whose error message tells the agent the fix.
- Test each rule. A check without a test is a check nobody trusts.
- Get local commits under 5 seconds by making the checks faster, not by moving them elsewhere.
- List the enforced gates in AGENTS.md. The PR description format is a gate too.

> On the project: 8 → 37 custom rules, 110 test files for the tooling, 55 enforced gates, 1,190 warnings fixed, 2.5 s commits.

## Step 5: Prove the checks fail

**Use:** `/ravn-core:principle-prove-it-works`

A green CI run means nothing until you've seen each check go red on purpose.

```text
Open a draft PR with one violation per gate. Show each gate failing for the
expected reason. Fix blind spots, rerun and close the draft without merging.
```

```text
Prove to me [critical flow] is bulletproof against [failure], with a planted
failure as the control.
```

```text
For each review finding: reproduce it first. If it's real, fix it. If it's not,
push back with proof.
```

Exercise the real runtime path. "It compiles", old screenshots and a subagent's summary don't count.

> On the project: the first planted-violation PR found 2 blind spots. After fixing them, all 12 violations were caught.

## Step 6: Prune dead tests

**Use:** `/ravn-core:bad-test-terminator`, only after steps 4 and 5

```text
Use /ravn-core:bad-test-terminator on [scope]. [Slow loop] is taking too long. What if
we aim for −[N]k lines? Zero app code changes.
```

A test stays only if breaking the behavior it covers makes it fail. Delete tests tied to removed code, tests that can never fail and tests that mirror a mock. Merge clones into table tests. Keep role, tenant, money, audit and security tests no matter what.

> On the project: 10,167 → 7,360 tests in one 5-hour session, about 79k lines removed, and 4 real bugs found along the way.

## Step 7: Speed up

Pick the slowest loop and give the agent a number:

```text
Benchmark [loop] on [workload]. Target a [70]% speedup. Show both runs on the
same workload. If the target is out of reach, show the measured limit.
```

If a third-party tool still dominates, review a replacement plan before approving a rebuild. Require three things.

1. **Something to measure:** wall time, memory, mutant verdicts, p99 latency.
2. **A goal:** same results as the old tool on a 4 GB box, or 1,000 req/s with zero errors.
3. **A comparison:** diff the old tool's output against the new one until they match.

Ask for misses to be reported, not rounded up.

| On the project | Before | After |
|---|---|---|
| Mutation testing (Stryker → custom Rust engine) | 17 h | 27 min |
| Feature flags (Django Flagsmith → Rust port, 4 days) | 29 req/s, 1,231 errors/h | 1,026 req/s, 0 errors |
| 8,068 frontend tests | stalled above 12 GB | 83 s under 5 GB |
| One CI job | 18–26 min | 12 s |
| `git push` | 2.5–8 min | 0.1 s |

Fast mutation testing also made test quality provable: a new gate rejects added tests that assert nothing, duplicate another test or kill no mutants.

## Step 8: Do the big work

Repeat Step 0 on the same workload. Compare all nine measurements, including misses. Use the results to scope the next refactor, rewrite or port. Keep human review for security-sensitive changes.

## What it costs

- About six weeks for three engineers and QA.
- Over 20 billion tokens, almost all of them cached reads.
- Things will break. Parallel agents ran shared boxes out of memory and deleted each other's containers, and bugs in the new tooling blocked feature work for days.
- Humans still read security-sensitive changes.

Work on the worst bottleneck, then the next. Each fix exposes another.

## What didn't work

| Attempt | Why |
|---|---|
| Rewriting 154 test files before any guards existed | Nobody could trust the result |
| Failing PRs that slowed tests by 1% while the suite was noisy | The gate was all noise |
| A markdown rule requiring demo videos | Prose isn't enforcement |
| A cloud system to run `tsc` off laptops | Treated the RAM symptom |
| More CI shards and bigger runners | Still slow, and more expensive |
| Mutation testing on top of half a million lines of bad tests | 7-hour runs on three 16 GB boxes |
| Retries, timeouts and provider swaps for flaky tests | Each one bought a week |

## Bad-test patterns

| Pattern | Example |
|---|---|
| Skips itself when data is missing | `if (!id) return` |
| Checks a type or a constant | `expect(typeof x).toBe("string")` |
| Can't fail | `expect(arr.length).toBeGreaterThanOrEqual(0)` |
| Asserts inside a loop over maybe-empty results | `results.forEach(r => expect(...))` |
| Only checks existence | `expect(x).toBeDefined()` |
| Waits a fixed time | `await sleep(500)` |
| Mocks your own code | mocking an internal function rather than an external service |
| Runs as the wrong role | an "admin only" test that passes for any role |
| Never runs | test files outside the runner's globs |

Count them:

```bash
rg -c 'toBeGreaterThanOrEqual\(0\)|typeof .*\)\.toBe\("|\.forEach\(.*expect|toBeDefined\(\)|sleep\(' -g '*.test.*'
```

## After the cleanup

- **Every QA or review miss:** add a check, plant a violation, confirm it goes red.
- **Weekly:** run `learn-from-sessions` on the past week and turn new repeated mistakes into checks.
- **Monthly:** redo the baseline, pick the slowest loop and set a target.
- **When someone proposes a new skill or doc:** ask whether it could be a lint rule, a type or a script.
- **When the app changes:** update the verification guide with [verification-skill](../../plugins/agent/ravn-core/skills/verification-skill/SKILL.md) in maintain mode.

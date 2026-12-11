# Make a rotting codebase safe for coding agents

A sequence for a repo where agents have become a tax: PRs wait days, CI is red, tests eat RAM, and agents keep repeating the same mistakes. It comes from one Ravn team's cleanup of a client web app (Next.js, tRPC and Postgres) between November 1 and December 10, 2026, presented at AI Office Hours on December 11. The numbers below are that project's. Numbers marked *agent-stated* came from agents and were not re-measured.

Start with [`learn-from-sessions`](../../plugins/agent/ravn-core/skills/learn-from-sessions/SKILL.md) and [`verification-skill`](../../plugins/agent/ravn-core/skills/verification-skill/SKILL.md). The rest of the sequence uses ravn-core and [pstack](https://github.com/cursor/plugins/tree/main/pstack).

## 1. When to run this

Signs you need it:

- [ ] Median PR open-to-merge time is over 2 days, and PRs with requested changes take about 10× longer
- [ ] CI is usually red or flaky, and the fix keeps being "retry it", "add a sleep" or "buy a bigger runner"
- [ ] Laptops or CI boxes run out of memory on tests, typecheck or lint, or you set `--max-old-space-size` everywhere
- [ ] QA catches what CI should catch and acts as a human linter
- [ ] Agents repeat the same mistakes even though a markdown rule forbids them
- [ ] You have many skills or AGENTS.md files and rule docs, but few lint rules or checks
- [ ] Mutation testing or other quality tooling is too slow to run on every PR
- [ ] An external service (feature flags, auth, a mock server) regularly turns CI or E2E red

Agents copy what the repo shows, not what a markdown file asks for. Every bad pattern still in the code is a template for the next PR. Fix the code and add guards before you add more prose or try large refactors.

## 2. Rules for every phase

1. **Order matters.** Add guards before you prune or speed anything up. The team first tried pruning tests and adding speed gates before any guards existed, and closed 92 PRs unmerged, including 6 that changed 124k lines. Don't lay carpet before the floor exists.
2. **Fix root causes.** Cloud workers to run `tsc`, 8 GB heap caps, bigger CI shards, a third OTP email provider, and moving gates to `git push` each bought about a week. Each one also added more machinery to maintain.
3. **The code is the documentation.** Agents read code, write code and copy code. Keep a line of prose only if it states a gotcha the code can't show.
4. **No escape hatches.** *"The moment we add a single escape hatch for an agent, it will start disrespecting the rules."* Don't add "not applicable" lines or skip flags. A false alarm is a bug in the check: when a check counted a trailing comma as a code change, the team fixed the check. When the check's own plumbing turned CI red, they fixed the plumbing and added a test for it. Checks that aren't strict are useless.
5. **Remove every existing instance, then lock the gate.** A rule that only covers new lines still loses, because agents copy the old files.
6. **Set hard numeric targets.** Ask for "faster" and you get 10%. Ask for *"70% speed-up MINIMUM. Don't stop until you achieve it."*
7. **If a tool is the bottleneck and you've tuned it as far as it goes, replace it.** AI makes rebuilding the tool cheap enough to be worth it.
8. **Treat the harness like product code.** When QA or a reviewer finds a miss, turn it into a check the same week.

## 3. Phase 0: baseline

Record these numbers before you change anything. You'll need them for targets and for the final before/after comparison.

| Metric | How to get it | Project before |
|---|---|---|
| PRs merged per day or week | `gh pr list --state merged --base <main> --search "merged:>=<date>"` | 3.0/day, about 22/week |
| Median and p75 open-to-merge hours | GitHub API, PR `createdAt` to `mergedAt` | median 68.4 h, p75 162 h |
| Median merge time with vs without requested changes | review states on each PR | 241 h vs 25 h |
| Closed, unmerged PRs | `gh pr list --state closed` without `mergedAt` | — |
| Markdown files, skills, always-loaded words | `git ls-files '*.md' \| wc -l` | 549 docs, 26 skills |
| Test LOC, test count, fixed sleeps, `toBeDefined`, self-skipping tests | `rg` counts (see §9) | 531k LOC, 89 sleeps, 1,109 `toBeDefined` |
| Peak RAM and wall time for tests, typecheck and lint | `/usr/bin/time -v` / `-l` | >12 GB, stalls |
| Slowest quality loop (mutation, E2E, etc.) | wall time per PR | 7 h Stryker; 1,040 min for a 4-PR stack |
| Error rate and p99 latency of external dependencies in CI | service metrics | Flagsmith: 1,231 errors/h, p99 26–42 s |
| Lint warnings, custom rules, enforced gates | linter output, config | about 1,190 warnings, 8 rules |

**Exit:** a single table, committed or pinned, that every later phase reports against.

## 4. The sequence

### Step 1: Measure what actually hurts: `/ravn-core:learn-from-sessions`

**Prompt template:**
> Learn from the sessions of the past 6 months and the PR review comments. Find every time QA or a dev asked for changes. What gets the agent stuck? Group the findings by root cause and rank them by hours lost.

**Do:**
- First remove the noise: CLAUDE.md, old rule markdown and every hook. You'll add back what the evidence supports.
- Run it twice. The first run asks where QA and reviewers blocked PRs. The second asks *which hooks we actually can't live without*.
- Feed it all coding-agent transcripts plus PR review threads. It treats each review comment as a correction and groups friction into six classes: navigation, missing checks, bloat, tool economy, review gaps and information access.
- Keep the real user and QA corrections and discard the agent's claims about itself.
- Write down the root causes ranked by frequency. They become your target list.

**Exit:** a ranked list of repeated mistakes, with PR or session links as evidence.
**Project:** 506 sessions and 940 review comments. 24 of 61 October PRs had changes requested. One dead hook ran 181 times, blocked 0 bugs and cost 79 minutes. About 200 hours were lost patching holes.

### Step 2: Delete the dead prose: `/ravn-core:writing-for-agents` + `/ravn-core:agent-readiness`

**Do:**
1. **Delete aggressively.** Remove every skill, rule doc and agent-os file that doesn't earn its place, starting from zero. Git keeps everything. Skills written for older, weaker models now *hurt* performance.
2. Run `agent-readiness`. It clones HEAD into a clean directory, ignores what AGENTS.md claims, runs setup and tests cold, inverts a real line of logic to confirm the tests fail, and tests offline. Fix whatever it can't do.
3. Run `writing-for-agents` on the files that survived. Use progressive disclosure: every always-loaded line costs tokens on every turn. Don't repeat what `package.json` or configs already say. Keep only unwritten gotchas, behind pointers. Have a fresh agent that never saw the old text write the replacements.
4. Delete bad examples from the code too. 279 bad test titles taught agents the opposite of the written rules.

**Exit:** the doc count is down sharply, and the agent can set up the repo and run tests from a clean clone without help.
**Project:** 549 → 108 markdown files, 26 → 10 skills, PR skill 3,392 → 666 words. A 451-word version and a 120-word version got the same eval score *(agent-stated)*. One cleanup PR removed 100k lines.

### Step 3: Let agents use the app like a real user: `/ravn-core:verification-skill` + `/ravn-core:session-pickup`

> In the talk this was `create-verification-skill`, which pstack still ships alongside `maintain-verification-skill`.

**Prompt template:**
> Grab 10 threads where QA failed us on [area]. Make everything QA raised moot. Use verification-skill so agents drive the app like a real user.

**Do:**
- Replace long Playwright prose with project-local commands: a sign-in command, production-like seed data, and a way to find rows you can use.
- Run evals with cheap, weak models. Read the transcripts, see where they waste turns, and fix the *tooling or data*, not the prose.
- Use `session-pickup` to carry the multi-day rebuild across sessions. It checks the live git state, not a summary.

**Exit:** most weak-model eval runs finish the main user flow, and signing in takes only a few tool calls.
**Project:** 35/60 → 60/60 evals passed, and sign-in went from 13 → 4 tool calls. The resulting project skill was then used 43 times. Eval cost dropped from $25.60 to $15.57 *(agent-stated)*.

### Step 4: Make repeated mistakes impossible: pstack `/poteto-mode` + `/pstack:correct`

**Prompt template:**
> Use /poteto-mode. Find the mistakes agents and humans keep repeating. Make each one impossible instead of documenting it.

**How `correct` works:** it reads recent commits, reverts and review comments. It groups any mistake that happened twice into a class and fixes that class at the highest level that works. Then it proves the check fails on the real past mistake. It assumes every contributor is an agent that sees only the file it opened and copies the nearest example.

**Fix order (stop at the first level that works):** Architecture → Types → Lint rule that names the fix → Test → Docs (last).

**Do:**
- Turn every warning into an error. Fix all existing violations in one sweep.
- Write custom lint rules (Biome or ESLint plugins, or added-lines rules) with error messages that tell the agent the fix.
- Write a test for each rule. A check without a test is a check nobody trusts.
- Make local commits fast (2–5 s) so nobody is tempted to bypass them. Find out why the checks are slow; don't move them elsewhere. This project's fix was `tsrs` plus turning off 10 type-aware oxlint rules. Commit now runs tsc, Biome, oxlint and all repo rules, and push runs nothing.
- List the enforced gates in AGENTS.md. The PR description format is a CI gate too.

**Exit:** 0 lint warnings, every repeated mistake from Step 1 covered by a check, and the checks tested.
**Project:** 8 → 37 custom rules, 0 → 110 tooling test files, 0 → 55 enforced gates, about 1,190 warnings fixed, 2.5 s commits, and a 0.1 s push.

### Step 5: Prove the checks fail: `/ravn-core:principle-prove-it-works`

A green CI result isn't evidence until you've seen the checks fail on purpose.

**Prompt templates:**
> Are these checks actually checking for stuff? Open a PR of deliberate rule breaks and show me every gate going red.

> Prove to me [critical flow, e.g. multi-org sign-in] is bulletproof against [data leaks].

> For each review finding: reproduce it first. If it's real, fix it. If it's NOT real, push back with undeniable proof.

**Do:**
- Plant known-bad changes, one for each gate. Fix blind spots until every planted violation is caught.
- Run the real runtime path end to end. Don't accept "it compiles", cached screenshots or subagent summaries as proof.
- Make each PR prove itself: CI replays API and SQL proof lines, and demo videos are tied to the commit.

**Exit:** a planted-violation run in which every gate fails as expected.
**Project:** the first pass found 2 blind spots, and the second pass caught 12/12 *(agent-stated)*. The multi-org sign-in proof used a planted leak as a control.

### Step 6: Prune dead tests behind the guards: `/ravn-core:bad-test-terminator`

Only do this after Steps 4–5.

**Prompt template:**
> Use /ravn-core:bad-test-terminator on [scope]. [slow loop] is taking too long. What if we aim for −[N]k lines? Zero app code changes.

**Keep rule:** a test stays only if breaking the intended behavior makes it fail. Role, tenant, money, audit, security and cross-org tests stay automatically.

**Do:** classify every candidate by one of three dead dependencies. A test can be *anchored to the past* (it covers removed code), *anchored to nothing* (it can never fail), or *anchored to implementation* (it mirrors a mock). Delete these, merge clones into table tests and rename misleading titles. See §9 for the patterns to hunt. Lint guards stop these patterns from coming back; this step removes the ones already there.

**Exit:** a smaller suite, zero app code changes, and any real bugs the prune exposed fixed.
**Project:** one engineer did it in one 5-hour session with 40 subagents and about 630M tokens, 98% of them cached. The PR changed 591 files. Tests went from 10,167 → 7,360: 2,761 deleted, 362 merged into table tests and 165 renamed. About 79k lines removed and 4 real production bugs found.

### Step 7: Speed up with hard targets and replace bottleneck tools

**Goal:** make the loops fast enough that strict gates cost nothing.

**Prompt template:**
> Benchmark [loop]. I want a [70]% speed-up MINIMUM. Don't stop until you achieve it. Report what you measured before and after.

**Three inputs for any rebuild:**
1. **Something to measure:** wall-clock time, RSS memory, mutant verdicts, p99 latency.
2. **A real goal:** for example 100% mutant parity on a 4 GB box, or 1,000 req/s with 0 server errors.
3. **A way to compare:** diff the old tool's output against the new one until every verdict and response matches.

**Project:**

| Change | Before → After |
|---|---|
| Postgres RLS memory | 164–234× less |
| One CI job, RLS policy matrix | 18–26 min → 0.2 min, 0.6–1.5 s → 13 ms |
| 8,068 frontend tests | stalled above 12 GB → 82.7 s under 5 GB |
| Stryker → custom Rust and Vitest mutation engine | 1,040 min → 26.7 min for a 4-PR stack (39×). Runs on a 4 GB box |
| Flagsmith (Django) → Rust port, same database, 4 days | 29 → 1,026 req/s, p99 26–42 s → 34.5 ms, 1,231 → 0 errors/h |
| Zero-kill test gate | 0.3–1.2 s gate rejects added tests that have no assertion, duplicate another test or kill 0 mutants |

Once mutation testing was fast, test quality could be *proven*. The team added a test-purge PR type: a test is deleted only if the remaining tests kill every mutant on the lines it covered, using a kill matrix and greedy set cover. Ten PRs deleted 182 redundant tests, and the remaining tests still killed all 518 mutants. Review caught a draft that would have removed 73 permission, auth, tenant and flag tests, so keep those exempt explicitly.

**Report honestly.** When 2 targets came in at 67–73%, the reports said so. The Flagsmith numbers compare Django under production load with Rust under a load test run on an arm64 laptop. Repeat the load test on production hardware before sizing.

### Step 8: Now do the big work

Large refactors, rewrites and language ports are now safe, because the harness is fast and strict. The team put its confidence that a full rewrite would go fine at about 70%.

## 5. What it costs

- About 41 days of work by three engineers, with QA alongside.
- 18.3B tokens on one laptop: 98% cached reads, about 44M written output tokens. On top of that, the test prune used about 0.63B and the Flagsmith Rust port about 3.4B.
- Things will break. Parallel agents ran shared boxes out of memory and deleted each other's containers. Bugs in the new mutation engine blocked a feature PR for days. Humans still have to read security-sensitive changes.
- Work on the single worst bottleneck first, then the next one. Fixing one bottleneck reveals the next: prune → engine → test waits → cache invalidation.

## 6. What not to do

| Attempt | Why it failed |
|---|---|
| Rewriting 154 test files (6 PRs, −124k lines) before guards existed | Nobody could trust the result; all 6 closed |
| Failing PRs that slowed tests by more than 1% while the suite was noisy | The gate was all noise; closed within 24 h |
| A markdown rule requiring PR videos | Prose isn't enforcement; closed after 2 days |
| A 5,049-line cloud system just to run `tsc` | Treated the RAM symptom |
| 8 CI shards plus bigger runners | Still slow, and the cost-cut attempts were closed |
| Adding Stryker to 531k lines of leaky tests | Mutation runs took 7 hours on three 16 GB boxes |
| 49 flake band-aids (retries, timeouts, provider swaps) | Each one bought a week |

## 7. Results to expect

| | Oct | Nov | Dec 1–10 |
|---|---|---|---|
| PRs merged to dev per day | 3.0 | 5.7 | 9.8 |
| Median hours from open to merge | 68.4 | 6.7 | 10.7 |
| p75 hours from open to merge | 162 | 76 | 45 |

150 PRs merged in Dec 1–10, more than in all of September or October. Weekly throughput went from about 22 to 113, 65 and 90 (the last for a 4-day week), and half of December's PRs were product work.

## 8. Ongoing cadence

- **Weekly:** run `learn-from-sessions` on the past week and turn each new repeated mistake into a check (Step 4) the same week.
- **On every QA or review miss:** add a check, plant a violation, and confirm the check fails.
- **Monthly:** re-baseline the §3 table, choose the slowest loop, and set a numeric target.
- **When a new skill or doc is proposed:** ask whether it could be a lint rule, a type or a script instead.
- **When the app changes:** run `maintain-verification-skill` so the verification guide doesn't drift from the app.

## 9. Bad-test patterns to hunt

| Pattern | Example | Count in the project |
|---|---|---|
| Test skips itself | `if (!recordId) return` | 111 |
| Typeof or constant pin | `expect(typeof x).toBe("string")`, `expect(INTERVAL).toBe(500)` | 341 |
| Assertion that's always true | `expect(arr.length).toBeGreaterThanOrEqual(0)` | 153 (plus about 120 clones) |
| Assertions in a loop over possibly empty results | `results.forEach(r => expect(...))` | 233 |
| Weak existence checks | `toBeDefined()` | 1,109 |
| Fixed sleeps | `await sleep(500)` | 89 |
| Mocks of your own code | mocking an internal function instead of an external service like Stripe | many |
| Role or flag test using the wrong role or author | passes even if the authorization check is broken | 5 |
| Ghost tests | files outside the test runner's globs that never run | found in two PRs |

Quick counts: `rg -c 'toBeGreaterThanOrEqual\(0\)|typeof .*\)\.toBe\("|\.forEach\(.*expect|toBeDefined\(\)|setTimeout|sleep\(' -g '*.test.*'`

---
name: carlos-mode
description: >-
  Reshape a rotting codebase for coding agents in strict order: baseline
  bottlenecks, mine recurring failures, strip dead prose and tests, enforce
  proven zero-escape checks, speed up slow loops, and unlock major refactors.
disable-model-invocation: true
metadata:
  proof: subjective
---

# Carlos Mode

Agents copy what the repository shows, not what prose asks for. Every bad pattern left in the code teaches the next PR to repeat it. This skill rebuilds a codebase from ground truth so agents can reshape it safely and fast.

Run Phases 0 through 8 in strict order. **Hard order gate:** do not start Phase 6 (test pruning) or Phase 7 (speed gates or benchmarks) unless Phases 4 and 5 are recorded complete and green in the ledger (`CARLOS_MODE.md`). If the user asks to skip ahead inside `carlos-mode`, stop before editing any code or tests, explain why pruning tests before proven checks produces PRs nobody can trust and why tight regression gates (such as a 1% slowdown gate) on an unstabilized suite produce pure noise, and offer two options: start at Phase 0 (or the first unfinished prerequisite phase), or leave `carlos-mode` and invoke a standalone skill (such as [bad-test-terminator](../bad-test-terminator/SKILL.md)) directly.

## Progress ledger and sessions

Maintain a progress ledger at `CARLOS_MODE.md` in the repository root (if `AGENT_CLEANUP.md` already exists from an earlier run, continue using it). Record the Phase 0 baseline table, the active phase, completed phases with PR/commit evidence, ranked Phase 1 root causes, missed targets or data gaps, and the next concrete action.

- **Start of every session:** read the ledger and run [session-pickup](../session-pickup/SKILL.md) against live git state instead of trusting stale notes.
- **Every phase boundary:** update the ledger, present the deliverable and before/after numbers, and **STOP** for user approval before advancing.
- **Pausing mid-phase:** update the ledger and hand off with [pause-safely](../pause-safely/SKILL.md).

## Rules that hold throughout

- **Fix causes, not symptoms:** apply [Fix Root Causes](../principle-fix-root-causes/SKILL.md). Eliminate the underlying defect instead of adding retries, sleeps, bigger runners, heap caps, or deferring checks to later stages.
- **Code is the documentation:** keep prose only for gotchas the code and config cannot confess. Delete stale docs and fix bad code examples that teach the wrong pattern.
- **Zero escape hatches:** keep checks strict with no skip flags, "not applicable" bypasses, or warning-level rules. A false alarm is a bug in the check — fix the check.
- **Clear every existing instance when adding a gate:** fix all current violations in the same change so agents cannot copy old files as templates.
- **Prove on the real artifact:** apply [Prove It Works](../principle-prove-it-works/SKILL.md). Exercise the real runtime path and checks; compilation, stale screenshots, or a subagent's summary do not count.
- **Measure and report misses:** apply [Explain the Number](../principle-explain-the-number/SKILL.md). Report before/after measurements on every change, including targets missed.
- **Degrade explicitly on missing data:** when session logs, GitHub history, or service metrics are unavailable, record the gap in the ledger and work from the evidence you have.

## Phase 0: Baseline

Read [Baseline and bad-test patterns](references/baseline-and-patterns.md) for measurement commands, the ledger template, and anti-patterns to reject.

Measure and record in the ledger:

- PRs merged per week over the last 3 months
- Median and p75 hours from PR open to merge
- Median merge time for PRs with and without requested changes
- Count of Markdown files and agent skills
- Test lines of code, fixed sleeps, and weak assertions
- Peak RAM and wall time for tests, typecheck, and lint
- Slowest quality loop a PR waits on
- Error rate and p99 latency of external services CI depends on
- Lint warnings and count of custom lint rules

**Done when:** every metric holds a measured value or an explicit data-gap note in the ledger.

**STOP:** show the baseline table and wait.

## Phase 1: Find what hurts

Use [learn-from-sessions](../learn-from-sessions/SKILL.md) across the past 6 months (or full available history) of agent session transcripts across every coding agent in the environment, plus PR review comments.

1. Extract every human correction (QA rejections, requested changes, review findings) and every place agents got stuck. Count only human corrections and observed friction; ignore agents' claims about themselves.
2. Group findings by root cause and rank them by hours lost, citing session/PR locators.
3. Audit every hook (git, agent, CI): count runs, real mistakes blocked, and time cost, and assign each a keep or delete verdict.

**Done when:** every discovered source is accounted for, root causes are ranked with locators, and every hook carries an evidence-backed verdict.

**STOP:** show the ranked root-cause list and hook audit, and wait.

## Phase 2: Strip dead prose and prove cold setup

Use [agent-readiness](../agent-readiness/SKILL.md) and [writing-for-agents](../writing-for-agents/SKILL.md).

1. List every skill, rule doc, and hook unsupported by Phase 1 evidence and wait for explicit user approval before deleting. (Git keeps the history.)
2. Run `agent-readiness`: clone `HEAD` into a clean scratch directory, ignore doc claims, run setup and tests cold, invert one covered line of logic to confirm tests fail, and run offline. Fix every failure surfaced.
3. Have a fresh context (or subagent that never saw the deleted prose) write lean replacements for surviving `AGENTS.md` / `CLAUDE.md` using `writing-for-agents`, keeping only gotchas the code and config cannot show.
4. Delete or fix bad examples in code (such as rule-breaking test titles or fixtures) so agents stop copying them.

**Done when:** a fresh agent sets up and tests a clean clone without help, a planted one-line break fails the tests, the offline run passes, and surviving instructions hold only non-discoverable gotchas.

**STOP:** open a PR (or present the diff) with before/after doc, skill, and hook counts, and wait.

## Phase 3: Verify like a user

Use [verification-skill](../verification-skill/SKILL.md) (`create`, or `maintain` if a `verify-<app>` skill already exists). Target the areas QA flagged in Phase 1.

1. Build project-local commands instead of long browser or CLI prose: fast sign-in, production-like seed data, and usable-record lookup.
2. Wrap those commands in the project's `verify-<app>` skill.
3. Run evals with subagents on a cheap model against the QA-flagged flows and read the transcripts. Wherever agents waste turns, fix the commands, fixtures, or data rather than adding prose.

**Done when:** cheap models complete the main flows reliably and sign-in takes only a few tool calls, backed by observed transcripts and eval scores.

**STOP:** open a PR with the verification commands, skill, and eval results, and wait.

## Phase 4: Make mistakes impossible

Use [correct](../correct/SKILL.md) on every root cause from Phase 1 plus any mistake appearing twice in recent commits, reverts, or reviews.

1. Fix each class at the highest level that works: architecture, then types, then a lint or CI rule whose error message names the fix, then a behavior test, and narrow instructions only last.
2. Promote every lint warning to an error and clear every existing violation in the same sweep.
3. Write tests for every custom lint rule and tooling check.
4. Bring local pre-commit checks under 5 seconds by speeding them up, never by deferring them to push or CI.
5. List the enforced gates (including PR description format if gated) in `AGENTS.md`.

**Done when:** lint warnings are 0, every repeated mistake class has a tested check, pre-commit runs under 5 seconds, and `AGENTS.md` lists the gates.

**STOP:** deliver one reviewable PR per class of mistake (or approved batch), and wait.

## Phase 5: Prove the checks fail

Use [Prove It Works](../principle-prove-it-works/SKILL.md). A green CI run proves nothing until every gate has failed on purpose.

1. Open a draft PR containing one deliberate violation per enforced gate and confirm CI turns red on every one. Fix every blind spot surfaced, re-run until every planted violation fails CI, then close the draft PR.
2. For each critical flow (auth, tenancy, money, audit, security), plant a failure as a control and prove the real test catches it.
3. For every review finding raised, reproduce it first: fix it if real, or push back with runtime proof if false.

**Done when:** every enforced gate and critical flow has observed red-on-violation proof with zero unfixed blind spots.

**STOP:** report each planted violation, blind spots found and fixed, and control results; wait.

## Phase 6: Prune dead tests

**Prerequisite:** Phases 4 and 5 are complete and green. Do not start this phase earlier.

Use [bad-test-terminator](../bad-test-terminator/SKILL.md) and [Bad-test patterns](references/baseline-and-patterns.md#bad-test-patterns).

1. Retain a test only if breaking the behavior it covers makes it fail. Delete tests of removed code, tests that cannot fail, tests that mirror mocks, and orphaned files outside runner globs.
2. Merge copy-pasted clones into table tests.
3. Keep every role, tenant, money, audit, and security test — harden weak ones instead of dropping coverage.
4. Make zero application code changes in pruning PRs; log any real bugs exposed by pruning for separate fixes.

**Done when:** dead tests are removed with zero production-code changes, the suite is green, and every exposed bug is logged.

**STOP:** open a PR with before/after test counts, lines removed, and bugs exposed; wait.

## Phase 7: Speed up or rebuild the bottleneck

Use [Explain the Number](../principle-explain-the-number/SKILL.md) before and after every optimization.

1. Pick the slowest quality loop from Phase 0. Ask the user for a numeric target; without one, aim for at least a 70% speed-up (or an explicit RAM/latency ceiling) and iterate until you hit it or prove the physical limiter.
2. Profile the limiter, change the cause, and re-measure.
3. If a third-party tool or service remains the bottleneck after tuning (mutation runner, flag/mock server, linter, test harness), propose rebuilding or porting it before writing code, naming all three invariants explicitly:
   - **Measurement:** wall time, peak RAM, mutant verdicts, or p99 latency.
   - **Goal:** concrete numeric bar (for example, verdict parity on a 4 GB box or 1,000 req/s with 0 errors).
   - **Differential oracle:** how you will run the old and new tools on the same inputs and diff their outputs until they match.
4. Repeat on the next worst bottleneck when directed; each fix exposes another.

**Done when:** the target loop meets its numeric bar (or misses are reported with profiled limiters) and differential parity holds for any rebuilt tool.

**STOP:** report before/after numbers, including any missed targets, and wait.

## Phase 8: Re-baseline, reshape, and lock in the routine

1. **Re-baseline:** re-run Phase 0 measurements and publish the full before/after table in the ledger.
2. **Execute the big reshape:** with fast, strict, proven checks in place, scope and run the structural work that was previously unsafe:
   - Survey and pick deepening refactors with [improve-codebase-architecture](../improve-codebase-architecture/SKILL.md), applying [Redesign From First Principles](../principle-redesign-from-first-principles/SKILL.md) and [Subtract Before You Add](../principle-subtract-before-you-add/SKILL.md).
   - Replace live APIs or contracts with [deprecate-and-migrate](../deprecate-and-migrate/SKILL.md).
   - Drive multi-unit rewrites or language ports with [figure-it-out](../figure-it-out/SKILL.md) and an auditable trail via [show-me-your-work](../show-me-your-work/SKILL.md).
   - Keep human review on security-sensitive changes.
3. **Lock in the ongoing routine** in the ledger:
   - **Every QA or review miss:** add a check, plant a violation, and confirm it goes red the same week.
   - **Weekly:** run `learn-from-sessions` on the past week and turn new repeated mistakes into checks.
   - **Monthly:** re-run the baseline, pick the next slowest loop, and set a numeric target.
   - **Every proposed skill or rule doc:** ask whether it should be a lint rule, a type, or a script first.
   - **Every app change:** update `verify-<app>` using `verification-skill` in `maintain` mode.

**Done when:** the before/after comparison table and ongoing routine are recorded in the ledger, and scoped reshape work is completed or handed off under its chosen workflow.

**STOP:** present the final before/after comparison, maintenance routine, and recommended reshape targets.

# Agent prompt: make this codebase safe for coding agents

With [ravn-core](../../README.md) installed, invoke the [`carlos-mode`](../../plugins/agent/ravn-core/skills/carlos-mode/SKILL.md) skill directly instead of pasting this prompt.

Paste the block below into your coding agent from the repo root. It runs the [playbook](agent-ready-codebase.md) one step at a time and stops for your review after each step. In later sessions, say "continue the cleanup".

Install [ravn-core](../../README.md) 0.34.0 or later before starting. Invoke the named skills using your agent’s skill commands.

````text
Make this repository safe for coding agents. Agents copy what the repo shows, not
what the docs ask for, so the work is: measure what hurts, delete noise, make
repeated mistakes impossible with checks, prove the checks work, then prune and
speed up. Do the steps below in order. Don't skip ahead: pruning tests or adding
speed gates before the checks exist produces changes nobody can trust.

Keep a progress file at AGENT_CLEANUP.md in the repo root with the baseline
numbers, the current step, what's done and what's next. Read it at the start of
every session (give this file to ravn-core’s session-pickup skill) and update it
before you stop. Every step ends at a STOP: show me the result and wait.

Rules for every step:
- Fix causes. No retries, sleeps, bigger machines, memory caps, or moving a check
  to a later stage to make a problem go away.
- No escape hatches: no skip flags, "not applicable" exceptions or warning-level
  rules. If a check fires falsely, fix the check.
- When you add a rule, fix every existing violation in the same change.
- Prove claims by running the real thing. "It compiles", a subagent's summary or
  an old screenshot is not proof.
- Report numbers before and after, including targets you missed.
- Use the ravn-core skill named in each step.
- If data isn't available (no session logs, no GitHub access), say so and work
  with what you have.

STEP 0: BASELINE
Measure and record in AGENT_CLEANUP.md:
- PRs merged per week over the last 3 months
- median and p75 hours from PR open to merge
- median merge time for PRs with and without requested changes
- number of markdown files and agent skills
- test lines of code, fixed sleeps and weak assertions (patterns at the end)
- peak RAM and wall time of the test suite, typecheck and lint
- the slowest quality loop a PR waits on
- error rate of any external service CI depends on
- lint warnings and number of custom lint rules
STOP and show me the table.

STEP 1: FIND WHAT HURTS (/ravn-core:learn-from-sessions)
Read agent session transcripts and PR review comments from the past 6 months.
Find every time QA or a reviewer asked for changes and every place agents got
stuck. Count corrections from people, not agents' claims about their own work.
Group them by root cause and rank by hours lost. Separately, list each hook and
whether it ever blocked a real mistake.
STOP and show me the ranked list.

STEP 2: DELETE DEAD PROSE (/ravn-core:agent-readiness, /ravn-core:writing-for-agents)
List every skill, rule doc and hook that the step 1 evidence doesn't support, and
wait for my OK before deleting. Then clone HEAD into a clean directory and try to
set up and run the tests using only what the repo says. Break one line of logic
and confirm a test fails. Fix whatever didn't work. Rewrite the surviving
AGENTS.md or CLAUDE.md so it holds only gotchas the code and config don't
already show.
STOP with a PR.

STEP 3: VERIFY LIKE A USER (/ravn-core:verification-skill)
Build project-local commands that let an agent drive the running app: sign in,
seed production-like data, find usable records. Write a verification skill around
them. Test it with subagents on a cheap model against the flows QA flagged in
step 1. Where they waste turns, fix the commands or the data, not the wording.
Done when they finish the main flow and sign-in takes a few tool calls.
STOP with a PR and the eval results.

STEP 4: MAKE MISTAKES IMPOSSIBLE (ravn-core correct)
Take each root cause from step 1, plus any mistake that shows up twice in recent
commits, reverts or reviews. Fix each at the highest level that works:
architecture, then types, then a lint rule whose error message names the fix,
then a test, and docs only as a last resort. Turn every lint warning into an
error and fix all existing violations. Write a test for each custom rule. Get
the pre-commit check under 5 seconds by making it faster, not by moving it. List
the enforced gates in AGENTS.md.
STOP with one PR per class of mistake.

STEP 5: PROVE THE CHECKS FAIL (/ravn-core:principle-prove-it-works)
Open a draft PR with one deliberate violation per gate and confirm CI catches
every one. Fix any blind spot, then close the draft. For the riskiest flow (auth,
tenancy, money), prove it holds by planting a failure as a control and showing
the test catches it.
STOP and report which violations were caught.

STEP 6: PRUNE DEAD TESTS (/ravn-core:bad-test-terminator)
Keep a test only if breaking the behavior it covers makes it fail. Delete tests
of removed code, tests that can't fail and tests that only check a mock. Merge
copy-pasted tests into table tests. Keep every role, tenant, money, audit and
security test. Change no app code. Report any real bugs the pruning exposed.
STOP with a PR and before/after test counts.

STEP 7: SPEED UP
Take the slowest loop from the baseline. Ask me for a target; if I don't give
one, aim for 70% faster. Measure, change, re-measure until you hit it or can show
why you can't. If a third-party tool is still the bottleneck after tuning,
propose replacing it with a plan: what you'll measure, the goal, and how you'll
diff the old tool's output against the new one until they match.
STOP and report before/after numbers.

STEP 8: WRAP UP
Redo the baseline and compare. Add a routine to AGENT_CLEANUP.md: turn every QA
or review miss into a check the same week, re-run step 1 weekly on new sessions,
and re-baseline monthly to pick the next slowest loop.
STOP.

Bad-test patterns to count and hunt:
- skips itself when data is missing: if (!id) return
- checks a type or constant: expect(typeof x).toBe("string")
- can't fail: expect(arr.length).toBeGreaterThanOrEqual(0)
- asserts inside a loop over maybe-empty results: results.forEach(r => expect(...))
- only checks existence: toBeDefined()
- waits a fixed time: sleep(500), setTimeout in tests
- mocks code that lives in this repo instead of an external service
- a role or permission test that passes for the wrong role
- test files outside the runner's globs that never run

Start with step 0.
````

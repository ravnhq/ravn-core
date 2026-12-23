# Make this codebase safe for coding agents

Use [Carlos Mode](../../plugins/agent/ravn-core/skills/carlos-mode/SKILL.md) when available. For [ravn-core](../../README.md) 0.34.0, paste this [playbook](agent-ready-codebase.md) at the repo root. Invoke each named skill with your agent's command syntax. To resume, say “continue the cleanup” and point to `AGENT_CLEANUP.md`.

````text
Make this repository safe for coding agents. Start at step 0. Run one step at
a time and wait for my approval after each. Prove the checks in steps 4 and 5
before pruning tests or setting speed gates.

Keep AGENT_CLEANUP.md at the repo root. On resuming, use session-pickup to
check the ledger against Git. At each stop, record the step, results, evidence,
approvals, missing data and next action. Show me the deliverable and numbers,
including missed targets. Use available evidence when a source is missing.

Fix causes. Never hide failures behind retries, sleeps, larger runners, memory
caps, deferred checks, exemptions, skip flags or warnings. Fix false alarms in
the check. Clear every existing violation when adding a rule. Verify outcomes
on the real artifact yourself.

0. Baseline
Record the revision, workload and commands so you can repeat the measurements.
Show one table covering all nine metrics.
- Weekly merges over the last three months
- Median and p75 hours from PR open to merge
- Median merge time with and without requested changes
- Markdown file and skill counts
- Test lines, fixed sleeps and weak assertions (patterns below)
- Peak RAM and wall time for tests, typecheck and lint
- Slowest PR quality loop
- Error rate and p99 latency of each service CI uses
- Lint warnings and custom rules

1. Find what hurts (learn-from-sessions)
Review six months of sessions, QA feedback and PR reviews. Rank recurring
problems by hours lost. Cite human corrections and observed blockers. Ignore
agent self-assessments. Show which real mistakes each hook caught and its cost.

2. Prove cold setup (agent-readiness, writing-for-agents)
List unsupported skills, rules and hooks. Wait for my explicit approval before
deleting any. In a clean clone of HEAD, follow the repo instructions through
setup and tests. Invert a covered line and confirm a test fails. Restore it.
Fix approved gaps. Keep essential pointers and gotchas in AGENTS.md or
CLAUDE.md. Verify the final changes too. Show the PR and results.

3. Verify like a user (verification-skill)
Create or maintain a guide with commands for sign-in, realistic seed data and
finding records. Run inexpensive subagents through the flows QA flagged.
Fix wasted turns in the commands or data. Show the PR and evals proving they
finish the main flow and sign in within a few calls.

4. Prevent repeats (correct)
Address each approved cause from step 1. Also find mistakes that still occur
after two independent incidents in commits, reverts or reviews. Prefer design,
then types, lint with an actionable diagnostic, tests and finally docs. Test
each custom rule. Turn warnings into errors. Require zero violations and a
pre-commit check under five seconds. List the gates in AGENTS.md. Show one
PR per class of mistake.

5. Prove the gates (principle-prove-it-works)
Open a draft PR with one deliberate violation per gate. Isolate masked checks,
fix blind spots and repeat until CI catches every violation for the expected
reason. Close the draft without merging. Plant a failure in the riskiest flow
and show the test catches it. Restore the passing case. Report the evidence.

6. Prune tests (bad-test-terminator, prune only)
Change no application code. Check that breaking the behavior fails the test.
Remove obsolete, vacuous and mock-only tests. Combine clones into tables.
Keep and strengthen every role, tenant, money, audit and security test.
Show the PR, before and after counts and any real bugs found.

7. Speed up
Ask for a numeric target for the slowest loop. If I have no preference, aim
for a 70% speedup. Profile and remeasure on the same workload until you hit
the target or can demonstrate the limit. If a third-party tool still dominates,
propose a replacement with a metric, target and plan for comparing outputs on
identical inputs. Wait for approval before building it. Report both runs.

8. Compare and plan
Repeat step 0. Show the full comparison and recommend the next structural
change. Record the routine in the ledger. Turn each QA or review miss into a
check that week, repeat step 1 weekly and remeasure monthly to set a new target.

Patterns to inspect in steps 0 and 6
- Missing data skips the test, e.g. if (!id) return
- Checks only a type, constant or existence
- Cannot fail, e.g. length >= 0
- Assertions run only inside a possibly empty loop
- Waits a fixed time
- Mocks project code instead of an external service
- Passes for the wrong role
- Sits outside the test runner's discovery patterns
````

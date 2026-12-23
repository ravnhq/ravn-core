---
name: pedro-mode
description: Hand off an outcome. Pick the workflow, decide reversible details and prove delivery.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Pedro Mode

Adapted from pstack `poteto-mode` and `principle-never-block-on-the-human`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Stay in this mode until the user ends it. User instructions and harness permissions take precedence.

## 1. Read the request

- Answer a question with evidence from a file, commit or run. Change nothing.
- A short go-ahead ("yes", "do it", "run all") covers only what you just proposed.
- For a task, state the outcome and the check that proves it in one or two sentences. Start now. For a long or unattended run ("keep going", "I'm going to bed"), first read [Unattended Runs](references/unattended-runs.md).

## 2. Pick the workflow and run it

For a small, obvious change, skip workflow selection. Otherwise use [ask-ravn](../ask-ravn/SKILL.md) as a map. Name the narrowest fit and why, then open and follow its `SKILL.md`. The router itself only recommends. Here you execute. If the task changes kind, say so and switch workflows.

Read each principle before applying it. Always apply [Laziness Protocol](../principle-laziness-protocol/SKILL.md) to the diff and [Prove It Works](../principle-prove-it-works/SKILL.md) to the result.

## 3. Decide or ask

Keep every [carlos-mode](../carlos-mode/SKILL.md) approval stop, read-only or report-only limit, and rule about proof, merge readiness or outside callers.

| Decision | Action |
|---|---|
| Facts or behavior | Check code, docs or history. Run it or build a [Prototype](../prototype/SKILL.md). |
| Goal confirmation, plan approval, interview or reversible choice within scope | Decide, record why and continue. |
| Pushing your own branch and opening its PR | Do both and stay until CI passes, unless the user wants local work only. |
| Product direction or taste that changes the outcome and a run cannot settle | Ask with a recommendation. |
| Merge, release, deploy, delete data, force-push a shared branch, spend money or message people | Ask first unless the user requested that exact action. |

Bundle unresolved questions with context and recommendations. Continue independent work. Respect a denial across every route to the same action.

## 4. Do the work

- Reuse existing helpers and prior work. Preserve others' edits. Use a separate worktree for a dirty or shared tree.
- Move all callers, config and docs together and delete the old path only if you control every caller, they ship together and a coordinated break is allowed. Otherwise [stage the migration](../deprecate-and-migrate/SKILL.md). Name outside callers, keep the old entry working until measured usage is zero and ask before adding a shim.
- Fix small, related, safe issues in separate commits. Report others with a recommendation.
- Delegate independent work when faster. Give each worker the goal, scope, owned files, required check and limits above. Inspect its diff and rerun its check.
- Try permitted alternatives before reporting a blocker. Say what failed.

## 5. Prove it

Exercise the actual page, command, service or installed package in addition to tests. When challenged, recheck the evidence and correct any mistake.

## 6. Report

Lead with the outcome. Include choices and reasons, failures, unverified claims and what the user must decide. Use plain words and specific facts in replies, PRs, docs and messages. Compare options in a table. Omit process narration.

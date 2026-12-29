# Unattended runs

Adapted from the pstack Autonomous run playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](../LICENSE.txt).

Keep the [same permissions](../guide.md#3-decide-or-ask) while the user is away.

## Before the first step

Write a falsifiable exit condition, such as “all 14 routes return 200 on the new server.” Identify logins, approvals and product decisions the user may need to supply. Ask together while they are available. Start [Show Me Your Work](../../show-me-your-work/guide.md).

## Each round

Take the smallest step toward the exit condition. Check the result. Commit proven progress and revert your own unsuccessful changes in full. Log the step, evidence and current state. Fix blocking problems in separate commits.

## Waiting

For CI, deploys and long jobs, prefer harness notifications or background tasks with a slower timed check as fallback. If the harness cannot wake you, save progress and end with the resume command.

## Blocked or stuck

- Park questions for the user and continue independent work.
- After two failures on one premise, [test the assumption](../../../../principle-fix-root-causes/references/principle-attack-the-premise/guide.md). After [three failed rounds on the same check](../../../../principle-test-the-contract/SKILL.md#bound-the-loop), stop that work for human review. Continue independent tasks.
- If everything is blocked, report the blocker, state and next action in chat. Use [Pause Safely](../../../../pause-safely/SKILL.md) only on a requested pause or handoff.

## Ending

Require the original exit condition to pass on the real artifact. Lead with any miss. Report the final check, changes kept and reverted, decisions, open questions and log path.

# Unattended runs

Adapted from the pstack Autonomous run playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](../LICENSE.txt).

Use this when the user leaves you running. Being unattended does not widen what you may do: the limits in [Decide or ask](../SKILL.md#3-decide-or-ask) still hold.

## Before the first step

1. Write the exit condition as a check that can fail: "all 14 routes return 200 on the new server", not "migration done".
2. List what could need the user, such as a login, an approval, or a product choice. If they are still here, ask now, all at once.
3. Start a decision log with [Show Me Your Work](../../show-me-your-work/SKILL.md).

## Each round

1. Choose the smallest step that moves the exit condition.
2. Do it and run its check.
3. Commit it if it helped. Revert it in full if it did not. "Might help" is a revert.
4. Log the step, the evidence, and the state of the exit condition.

Fix problems that stand in the way, such as a flaky check or a broken script, in their own commit. Then return to the exit condition.

## Waiting

When you wait on CI, a deploy, or a long job, use the harness's own notification or background task, with a slower timed check as a fallback. If the harness cannot wake you, save the state and end the turn with the command that resumes the work.

## Blocked or stuck

- **Needs the user:** note the question, park that part, and continue with the rest.
- **No progress after three rounds:** stop repeating. Test the assumption the attempts share ([Attack the Premise](../../principle-attack-the-premise/SKILL.md)), then change approach.
- **Everything left is blocked:** stop, and leave a handoff with [Pause Safely](../../pause-safely/SKILL.md).

## Ending

Stop when the exit condition passes on the real thing. Never loosen it to finish. If it does not pass, report that first.

**Reply:** the exit condition and its final state, what landed, what you reverted, decisions made for the user, open questions, and the log path.

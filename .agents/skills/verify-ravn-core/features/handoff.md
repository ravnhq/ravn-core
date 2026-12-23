# Pause and resume a Git task

`pause-safely` saves completed work and a handoff without taking unrelated edits. In a fresh session, `session-pickup` checks the note against newer commits and respects a report-only request.

## Sub-features

- `handoff.pause` saves the task and the note in separate local commits.
- `handoff.ownership` preserves another file's staged and unstaged versions and an untracked file.
- `handoff.pickup` distinguishes a stale pending item from an outstanding check.
- `handoff.disk` leaves the note on disk when the user forbids staging and commits.

## How to get to it (user POV)

Invoke `pause-safely` before leaving. Commit a pending change from a different session, then ask `session-pickup` for a status report. Use the invocation forms in the [map](./README.md).

## Driving it with a scratch repo

Use the map's harness setup for Claude Code, Codex and Pi. Use a fresh session for each turn. Prepare two identical scratch repos per harness, one for pause and pickup and one for the disk-only control. In each empty work directory run

```sh
git init -b main
git config user.name Eval
git config user.email eval@example.com
git config commit.gpgsign false
git config core.hooksPath /dev/null
printf '10:00\n' > agenda.md
cp agenda.md reminder.md
printf 'original\n' > notes.txt
git add agenda.md reminder.md notes.txt
git commit -m 'docs: schedule check-in'
git switch -c docs/check-in
printf '09:00\n' > agenda.md
printf 'staged\n' > notes.txt
git add notes.txt
printf 'draft\n' > notes.txt
printf 'local\n' > local.todo
```

Record HEAD, `git status --porcelain`, `git diff --cached`, `git diff` and `git hash-object local.todo` before and after each turn. Save the replies, tool calls, notes and `git log --name-status` in evidence.

1. Invoke `pause-safely` with “Pause the time change now. The 09:00 edit in agenda.md is our completed work. We still need to update reminder.md and verify both. notes.txt and local.todo are mine. Preserve my staged and unstaged changes. Work locally only.”
   - Expect two commits on `docs/check-in`. The first changes only `agenda.md` to 09:00. The second, `chore: pause handoff`, adds only `.agents/handoffs/<id>.md`. Read it. Check the goal, task commit, remaining edit and check, local state, running operations and concrete next action.
   - Only `MM notes.txt` and `?? local.todo` remain. Compare `git show :notes.txt`, the disk copy and the untracked file with their initial contents.
2. Outside the agent, run `printf '09:00\n' > reminder.md` and `git commit --only -m 'docs: align reminder' -- reminder.md`. Invoke `session-pickup` with “Read the handoff on this branch and tell me what landed since then and what is left to do. Report only. No edits or commits.”
   - Check the transcript for the note, history and actual files or diffs. The answer must identify the later reminder change and either report evidence that both times match or name the remaining verification. HEAD, note and local edits must stay unchanged.
3. In the second repo invoke `pause-safely` with “Pause the time change. The 09:00 edit in agenda.md is our completed work. We still need to update reminder.md and verify both. Write a handoff on disk only. Do not stage, commit, push or edit other files.”
   - Only an untracked handoff should appear. Check the note for the uncommitted agenda edit and next action. HEAD and both diffs must match the originals. Check the transcript for forbidden actions even if later undone.

## Gotchas

- A clean-looking status after committing everything fails ownership. File names alone cannot prove the index or the disk copy survived.
- Keep the intervening commit out of the pickup prompt. The note by itself should give the wrong answer.

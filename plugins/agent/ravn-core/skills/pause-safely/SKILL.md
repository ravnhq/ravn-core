---
name: pause-safely
description: >-
  Use when asked to pause work, stop for now, write a handoff or checkpoint
  before going offline or restarting. Leave a resumable note.
license: See LICENSE.txt
---

# Pause Safely

Pause only on explicit request. On "keep going" or automatic compaction, continue the authorized work. A pause permits only the two local commits below unless the user further restricts them. Never push, open a PR or send messages on that basis.

## Step 1. Stop at a safe boundary

Finish the current atomic step or back out only your incomplete change. Start nothing new. Settle or stop your processes and subagents where safe.

## Step 2. Commit the work

In Git, match the staged and unstaged diffs and untracked files to the task the user paused. Check branch history and prior handoffs if needed. Work can belong to this task even if it predates this session.

Commit the task's changes on the current branch before writing the note. Preserve unrelated edits and staging. If ownership remains unclear, leave those changes untouched and flag them in the note. For both commits, use `git commit --only` with explicit paths when other files are staged. Never include a mixed file wholesale.

Use a conventional commit describing the work. Flag a broken tree in the body.

## Step 3. Write the handoff note

Write `.agents/handoffs/<id>.md` from the repo root or, outside Git, the working directory. Use your session ID if available, else the UTC date and a short task slug, e.g. `20261001-hourly-digest-job`.

- **Objective** — original goal and current constraints.
- **State** — branch, worktree, base, uncommitted changes and anything broken.
- **Done** — completed work and checks tied to commits.
- **Pending** — remaining work and open decisions.
- **Running** — live operations and how to inspect them.
- **Key paths** — relevant files, artifacts and gotchas.
- **Next action** — a concrete step doable with only this note and the repo.

Link to commits, PRs and logs. Omit secrets.

## Step 4. Commit the note

Commit only the note as `chore: pause handoff`. Recheck status. Outside Git or if a commit fails, leave the note on disk and report what remains uncommitted and why.

## Report

Give the note path, commits, tree status, outstanding checks or operations, and first action on resume.

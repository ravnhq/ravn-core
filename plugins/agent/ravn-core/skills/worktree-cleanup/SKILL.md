---
name: worktree-cleanup
description: Audit Git worktrees and reclaim space from unused checkouts, simulators and caches.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Worktree Cleanup

Adapted from the pstack Worktree and simulator cleanup playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Record `df -h /` and run the bundled audit in the background.

```bash
node <this-skill-dir>/scripts/audit.ts [-b <pr-base-ref>] [repo-path]
```

Check the reported base. Pass `-b origin/<branch>` for a different PR target. The script may fetch the base and checks PRs and recent chats. **For audit only, report the table and warnings and stop. Delete nothing.**

## Check every candidate, even `safe`

Use exact paths from `git worktree list`. Proceed only for unused, unlocked worktrees with verified merges, no open PR and no pending edits. Hold uncertain rows, including stale merge or incomplete PR evidence.

- Check active and pinned chats via the harness or user, including background agents in sibling worktrees. For `verify-recent-chat` and doubtful cases, inspect relevant transcript excerpts. Delegate large reads when available and permitted ([Guard the Context Window](../ship-this/references/guard-the-context-window.md)).
- `hold-locked` needs explicit permission to unlock. For tracked `wip:N` show the redacted diff and get a decision. For `wip:?` resolve the status failure first.
- `scratch:N` counts only untracked entries. Even for `clean` or `safe`, check every untracked and ignored name with `git status --porcelain -z --untracked-files=all --ignored` inside the worktree. Hold anything of uncertain value.
- Verify the actual tip, including for squash merges. For `detached` commits without merge proof, preserve them on a branch before any approved removal.

## Reclaim space within scope

Immediately before `git worktree remove -- "<path>"`, recheck the tip and repeat the status command, including ignored and untracked names. Hold on any change or failed check. Use `--force` only for confirmed disposable files or approved discards. On removal failure hold the worktree and report the error. After success, remove residual build output only if confirmed disposable. Run `git worktree prune` and list worktrees again. Keep branch refs.

For macOS simulators, check usage before removing anything.

- `xcrun simctl --set testing delete all` only when all XCTest clones can go
- `xcrun simctl delete unavailable` for unavailable devices
- `xcrun simctl runtime list` then `xcrun simctl runtime delete <id>` for unused runtimes

If more is needed, check Xcode's DerivedData and iOS DeviceSupport, editor backups, snapshots and package caches. Clear only disposable items the user hasn't asked to keep.

Report `df -h /` before and after, space reclaimed, items removed and one reason per worktree held.

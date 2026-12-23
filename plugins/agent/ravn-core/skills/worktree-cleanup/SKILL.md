---
name: worktree-cleanup
description: Reclaim disk space by auditing git worktrees, pruning the ones no longer in use, and clearing old simulators and caches.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Worktree Cleanup

Adapted from the pstack Worktree and simulator cleanup playbook, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

1. **Snapshot and audit.** Record `df -h /`, then run the bundled script. It only reads.

   ```bash
   node <this-skill-dir>/scripts/audit.ts [-b <pr-base-ref>] [repo-path]
   ```

   Without `-b` it checks `MERGED` against `origin/HEAD`, so pass `-b origin/<branch>` when PRs target another branch. It takes paths from `git worktree list`; do the same, because a hand-typed path misses worktrees kept elsewhere. It classifies each worktree by size, age, merge state, uncommitted work, lock, PR state, and the newest chat that touched it, then suggests a bucket. The transcript scan is slow, so run it in the background.

2. **Treat the bucket as advice.** The chats the user has pinned or active decide what is in use. Get that set from the user or the harness's session list and check every candidate against it. It wins over a `safe` bucket.

3. **Verify usage before deleting.** For every `verify-recent-chat` row, and anything you doubt, read the transcripts and find whether the chat is pinned or ongoing and which worktrees it touches. Send this to subagents when the harness has them, since transcripts are large ([Guard the Context Window](../ship-this/references/guard-the-context-window.md)). A pinned chat's background agents can use sibling worktrees whose names never appear in the session list.

4. **Pause on irreversible loss.** `wip:N` is N tracked uncommitted edits; `wip:?` means `git status` failed there, so inspect it by hand. Show the diff and get a decision first: a clean worktree can be recreated from its branch, and uncommitted work cannot. `scratch:N` is untracked throwaway, safe to drop, but name the files. `hold-locked` means someone ran `git worktree lock`; keep it unless the user says to unlock it. Clean, merged, and not in use proceeds. `wip`, locked, and in-use pause.

5. **Prune the confirmed set.** For each path, run `git worktree remove --force <path>`. If that command fails, hold the worktree and report the error. If it succeeds and ignored build output is left behind, delete the directory with `rm -rf <path>`. Then run `git worktree prune`. Branch refs survive for branch checkouts; a `detached` worktree has no branch ref, so verify its commits are merged or create a branch before removing it. Confirm with `df -h /` and list the worktrees again.

6. **Reclaim the rest.** On macOS, simulators are usually the next largest:
   - `xcrun simctl --set testing delete all` for XCTest device clones
   - `xcrun simctl delete unavailable`
   - `xcrun simctl runtime list`, then `xcrun simctl runtime delete <id>` for old runtimes

   If more is needed, look at Xcode's `DerivedData` and `iOS DeviceSupport`, editor state backups and snapshots, and package caches (pnpm, uv, brew, yarn). Clear only caches the user has not said to keep.

No code review catches a slip here, so the checks above are the review.

**Reply:** `df -h /` before and after with the space reclaimed, the worktrees pruned, and one line for each held back: the chat using it, its uncommitted work, or its lock.

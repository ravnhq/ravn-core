# Apply simplifications

Apply the simplify findings you kept, then prove the repo's checks still pass. Correctness, security, and every other specialty's findings stay report-only.

## When it applies

All of these hold, or every simplify finding stays a reported `suggestion`:

- The user asked for simplifications, as SKILL.md's Scope defines, and not for a report only.
- The change is the user's own: a local branch, or a pull request whose author is the `gh` user (`gh api user --jq .login`).
- An edit checkout, `<edit>`, exists. For a branch it is the repo root. For a pull request it is the repo root when `HEAD` is `<head>`, or else the worktree whose `git worktree list --porcelain` entry has `HEAD <head>` and a `branch` line. Use a checkout that already exists: providing one is the user's call, so the run adds no worktree and switches no branch to get it. The detached `<run>/head` checkout from Step 1 is for reading only and never counts. No such checkout means the pull request's branch is checked out nowhere at `<head>`: the findings stay open, and the report quotes the command that provides one, ready to run. That is `git worktree add <path> <headRefName>` when no checkout holds the branch, or `git -C <checkout> pull` when one holds it at another commit.
- The finding's file is absent from `git -C <edit> status --porcelain`, so it holds no uncommitted work of the user's. For a branch, that is Step 1's output. Run it once more just before you edit, and skip any file that appears in it now.

## Steps

Work in `<edit>` for every step: start each check, edit, and git command there. A check started from the repo root tests whatever branch the root holds, and proves nothing about the edit.

1. **Baseline.** Take the repo's check commands from `guidance.md`; when it names none, read `package.json` scripts, the `Makefile`, and the CI workflow in one parallel batch. Run the checks that cover the files you will edit and record which pass. A check that already fails stays out of the comparison.
2. **Apply.** Edit each file to carry out its kept simplify findings, the `replacement` when one exists. Keep the behavior identical.
3. **Re-check.** Run the same commands. Every check that passed in the baseline must pass again.
4. **Revert culprits.** When a check fails, restore every file its output points to with `git restore --source=HEAD -- <path>` (they held no uncommitted work, so this drops only your edits), mark those files' findings `"status": "reverted"`, and add the failure to each one's `body`. Rerun the checks once. If a baseline pass still fails, restore every file you edited and mark all simplify findings reverted. Mark the rest `"status": "applied"`.

Done when every kept simplify finding is `applied` or `reverted`, or stayed open because a condition above failed, and every baseline check passes. In the report, show `git diff --stat` for the applied edits.

## Commit and push

The edits stay uncommitted unless the user asked, as SKILL.md's Scope defines. Run this from Step 7, after any review is posted, so its comments anchor to `<head>`.

1. **Commit.** In `<edit>`, commit only the files that hold an applied simplification, with `git commit -m <message> -- <paths>`, so the user's other uncommitted and staged work stays out. Write the message in the repo's commit convention and list the applied findings' titles in its body.
2. **Push,** when the user asked for it. Run `git push` when the branch has an upstream, or `git push -u origin HEAD` when it has none. Push only as a fast-forward of the remote branch. When the remote rejects the push, keep the commit and report the rejection.
3. **Record.** Save the new commit as `head` in the state file, so the next re-review starts after your own edits. Report the commit's hash, and for a push the branch and pull request it updated.

Done when `git -C <edit> status --porcelain` lists none of the files you edited, and, for a push, `git rev-parse @{u}` equals the new commit.

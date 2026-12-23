# Apply simplifications

Only kept `simplify` findings qualify. Apply the [scope rules](../SKILL.md) first.

## When it applies

If the user did not opt in or does not own the change, leave suggestions open and return to Step 6. Otherwise choose an **existing** edit checkout (`<edit>`).

- For a local branch, use the repo root.
- For a PR, match the author to `gh api user --jq .login`. Find a single `git worktree list --porcelain` entry with **both** `branch refs/heads/<headRefName>` and `HEAD <head>`, even at the repo root. Never edit the detached review checkout.
- If the user owns the PR but no checkout matches, report only. Leave worktree creation and branch switching to the user. Suggest `git -C <checkout> pull` if that branch is checked out at another commit or `git worktree add <path> <headRefName>` if absent.

Record `git -C <edit> status --porcelain` (Step 1 for branches). Skip each file with uncommitted work at that point or immediately before editing.

## Steps

Run every command and check in `<edit>`.

1. **Baseline.** Take checks covering the target files from `guidance.md`. If absent, read package scripts, Makefile and CI workflow together. Run the checks and record which pass. Separate pre-existing failures. If no relevant check passes, leave the suggestion open.
2. **Apply.** Recheck branch, head and file status. Make only eligible, behavior-preserving edits, using `replacement` when supplied.
3. **Verify.** Rerun the same checks. Require every baseline pass to stay green.
4. **Recover.** If a baseline pass fails, revert your edits in the implicated files only. Use `git restore --source=HEAD -- <path>` only for a previously clean file whose sole changes are yours. Mark its findings `"status": "reverted"` and add the failure to each `body`. Retry checks once. If still failing, revert all remaining simplifications the same way.

Mark verified edits `"status": "applied"` in `<run>/judged.json`. Keep skipped findings open. Report any unresolved failure. Capture `git diff --stat` for applied paths before committing.

## Commit and push

Only on request, after any review post in Step 7.

1. Confirm the branch, head and edits still match. Commit only applied paths with `git commit -m <message> -- <paths>`. Follow repo conventions and list the applied titles in the commit body. Preserve unrelated staged and uncommitted work.
2. Verify `git status --porcelain` lists none of the applied paths. Report the commit hash. Stop here for commit-only requests.
3. For an authorized **branch** push, use the matching upstream or `git push -u origin HEAD` without one. Verify `git rev-parse @{u}` equals the new commit.
4. For an authorized **PR** push, re-read Step 1's PR fields from the review root. Require the same head repository, `headRefName` and reviewed `headRefOid`. For a fork, use the PR host and `headRepositoryOwner.login/headRepository.name`. For `isCrossRepository: false`, use the PR URL's repository.

   Check the remote's single push URL (`git remote get-url --push --all <remote>`). For an explicitly local same-repository review, verify the identical local path served the PR ref at `<head>`. Otherwise match host, owner and repository. Confirm `refs/heads/<headRefName>` at the push URL still points to `<head>` with `git ls-remote`. If any fact is unverified or changed, stop before pushing. Use `git push <remote> <new-commit>:refs/heads/<headRefName>` and verify that remote ref now equals the new commit.

Fast-forward only. On rejection, keep the local commit and report the rejection. Name the branch and PR actually updated.

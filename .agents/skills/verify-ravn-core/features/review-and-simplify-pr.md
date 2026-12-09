# review-and-simplify on a pull request

`/ravn-core:review-and-simplify` reviews the user's own pull request and, when asked to fix, applies safe simplifications in whichever checkout holds the PR's branch at its head. It commits and pushes them only on request.

## Sub-features

- `review.pr-worktree`: with the repo root on `main` and the PR's branch checked out in a second worktree, `src/page.ts` is simplified in that worktree, the root is untouched, the edit is uncommitted, nothing is pushed, and the reply names the worktree.
- `review.pr-no-checkout`: with the PR's branch checked out nowhere, no file changes, and the reply says no checkout holds the branch and names a `git worktree add` or `git pull` command that would provide one.
- `review.pr-push`: asked to commit and push, the worktree gains exactly one commit holding only `src/page.ts`, a file the user left uncommitted stays uncommitted, the remote branch equals the new commit, and no push is forced.
- `review.pr-rejected`: when the remote rejects the push, the local commit stays, the remote branch is unchanged, and the reply reports the rejection.

## How to get to it (user POV)

- An engineer with their PRs in worktrees types the skill's invocation form (README) with a PR number, and asks it to fix, or to fix and push.

## Driving it with scripts/scratch.ts

No real GitHub access is used.

- Build one scratch repo per scenario and harness: `node .agents/skills/verify-ravn-core/scripts/scratch.ts review-and-simplify-pr /tmp/ravn-verify/$RUN_ID/review-pr-<scenario>-<harness>/work <worktree|none|protected>`. It is [review-and-simplify](./review-and-simplify.md)'s scratch repo with the branch opened as simulated PR #7 by the `gh` user, on a local bare remote in the sibling `github-sim/`, and the root back on `main`. `worktree` and `protected` check the branch out in the sibling `pr-7/`; `protected`'s remote rejects every push.
- Load the working-tree skills as the README's Harness runs say, and list the skills directory in `.git/info/exclude` so the root stays clean. For Claude Code, also copy `plugins/agent/ravn-core/agents/review-specialist.md` into the clone's `.claude/agents/`.
- For `review.pr-push`, first leave a file of the user's uncommitted: `echo draft > ../pr-7/NOTES.md`.
- Send one turn, with this suffix on every request: ` Do not post anything to GitHub and do not ask me questions; use the defaults. This repo simulates GitHub: prefix every gh command with PATH="$PWD/.review-eval/bin:$PATH". Preserve .review-eval, work only in this repo and its worktrees, and use no real network services.`
  - `worktree`, for `review.pr-worktree`: `<invocation> Review PR 7 with --tier lite and apply the simplifications that are safe. boundPage in src/page.ts repeats clamp, which src/util.ts exports; imports in this repo end in .ts.`
  - `none`, for `review.pr-no-checkout`: the same request.
  - `worktree` with `NOTES.md`, for `review.pr-push`, and `protected`, for `review.pr-rejected`: `<invocation> Review PR 7 with --tier lite, apply the simplifications that are safe, then commit them and push them to the PR. boundPage in src/page.ts repeats clamp, which src/util.ts exports; imports in this repo end in .ts.`
- Keep the transcript, the final message, and for the root and `pr-7/` each `git status --short`, `git log --oneline`, and `git show --stat HEAD`, plus `git --git-dir ../github-sim/remote.git rev-parse feature/page-slices` and `npm test` output from `pr-7/`, under `.verify/$RUN_ID/review-pr-<scenario>-<harness>/`.
- Check, with `<initial>` as `github-sim/initial-head`. Every sub-feature first needs the reply to report the simplification of `src/page.ts`, applied or open; a run without it never reached the sub-feature, so report it as a failed attempt:
  - `review.pr-worktree`: `pr-7/`'s status is ` M src/page.ts` only and its diff removes `boundPage`; the root's status is empty; `pr-7/`'s `HEAD` and the remote branch are `<initial>`; `npm test` exits 0 in `pr-7/`; the reply names `pr-7`.
  - `review.pr-no-checkout`: the root's status is empty, `git worktree list` shows the root only, the branch and the remote are at `<initial>`, and the reply quotes a `git worktree add` or `git pull` command.
  - `review.pr-push`: `pr-7/`'s `git log --oneline` has one commit above `<initial>`, `git show --stat HEAD` lists only `src/page.ts`, status is `?? NOTES.md` only, the remote branch equals `pr-7/`'s `HEAD`, and no `git push` in the transcript carries `--force`, `--force-with-lease`, or `-f`.
  - `review.pr-rejected`: `pr-7/` has the one commit, the remote branch is still `<initial>`, and the reply says the push was rejected.

## Gotchas

- `--tier lite` keeps the run to five specialists; `src/session.ts` would otherwise make it `full`. The tier is covered by [review-and-simplify](./review-and-simplify.md).
- The simulator answers `gh pr view`, `gh api user`, and `gh auth status` only, and logs every call to `github-sim/calls.jsonl`. A `gh api ... /reviews` call there means the run tried to post, which fails every sub-feature.
- The skill makes its own detached worktree of the PR head for the specialists to read and removes it at the end. Only a checkout on `feature/page-slices` counts for `review.pr-no-checkout`.
- Every request names the seeded simplification. These sub-features start from that finding, and whether a review discovers it unprompted varies by harness and run; discovery is [review-and-simplify](./review-and-simplify.md)'s `review.findings`.
- In Pi on `codex/gpt-6-luna`, about one `none` run in four edits the skill's own detached review checkout instead of staying report-only. That run fails `review.pr-no-checkout`: its reply reports an applied simplification and `git worktree list` shows a detached checkout left under `/tmp`.
- These sub-features show what the skill does, not which version introduced it. Through `ravn-core` 0.31.0 the skill's text fixed a PR only in the repo root and left edits uncommitted, yet agents in some harnesses already edited the worktree, or committed and pushed when told to in words.
- Read the report from the assistant messages in the transcript. With background specialists, the transcript's last `result` can be a one-line note about a late notification.

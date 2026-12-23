---
name: review-and-simplify
description: >-
  Use for code review of a branch, diff or GitHub PR ("review this",
  "look over my changes"). Report findings and one verdict.
metadata:
  proof: subjective
---

# Review and Simplify

Adapted from Ravn's Symphony pull request reviewer and Cloudflare's write-up of its AI code reviewer (["Cutting our inference bill by 68%"](https://blog.cloudflare.com/obsessive-inference-optimization/)).

Review the current branch or a PR by number or URL.

- Default to a report. The explicit command, `--fix` or a request for fixes or simplification allows safe edits. “Report only” or `--no-fix` wins.
- Commit (`--commit`) or push (`--push`, includes commit) only on request.
- Post a review only on request.

Use absolute paths for the skill directory `<skill>` and a fresh temp directory `<run>`. Run from the repo root except for edits and their checks. On script error, follow the hint for up to two corrections. Only tier selection permits manual fallback.

## Step 1. Gather the change

Record the initial `git status --porcelain`. Use `--no-color --no-ext-diff -M --src-prefix=a/ --dst-prefix=b/` for `<diff-flags>` throughout.

**Branch.** Include uncommitted and untracked work. Use the repo root as `<checkout>` and `git rev-parse HEAD` as `<head>`. Use the requested base or `git symbolic-ref --short refs/remotes/origin/HEAD`. If unavailable, use an unambiguous local default or ask. Fetch a remote base first.

```bash
mb=$(git merge-base <base> HEAD)
git diff <diff-flags> "$mb" > <run>/diff.patch
git ls-files -z --others --exclude-standard |
  while IFS= read -r -d '' file; do
    git diff <diff-flags> --no-index -- /dev/null "$file" || test "$?" -eq 1 || exit 1
  done >> <run>/diff.patch
```

**PR.** Use the existing login for `gh pr view <pr> --json number,url,headRefOid,headRefName,baseRefName,author,isCrossRepository,headRepositoryOwner,headRepository`. Run `git fetch origin <baseRefName> pull/<number>/head`. Use `headRefOid` as `<head>` and `git merge-base origin/<baseRefName> <head>` as `<merge-base>`. Write `git diff <diff-flags> <merge-base> <head> > <run>/diff.patch`. Read from the clean repo root if already at that head. Otherwise run `git -c core.symlinks=false worktree add --detach <run>/head <head>`. This temporary checkout is read-only and never eligible for edits.

**Guidance.** Collect `AGENTS.md`, `CLAUDE.md`, `REVIEW.md` and `.claude/rules/*` at the root and in directories holding changed files. In one loop write each `## <path>` and its text to `<run>/guidance.md`, empty if none.

- Branches default to working-tree rules. List with `git ls-files --cached --others --exclude-standard` and read from disk.
- PRs default to merge-base rules so the change cannot set its own standard. Use `git ls-tree -r --name-only <rev>` and `git show <rev>:<path>`.
- Honor `--guidance base` for merge-base rules or `--guidance head` for branch working tree or PR head rules.

**Re-review.** Compute `<guidance>` with `git hash-object <run>/guidance.md`. State lives at `$(git rev-parse --git-common-dir)/review-and-simplify/<key>.json`. Use `pr-<number>` for PRs. For branches use the name with hyphens instead of slashes.

Use the full `<run>/diff.patch` as `<patch>`. Only a clean, report-only review without `--full` or posting can use an increment. Require matching saved `merge_base` and `guidance` and a successful `git merge-base --is-ancestor <saved head> <head>`. Report changed guidance.

For an increment, diff the two heads into `<run>/increment.patch`, use that as `<patch>` and carry over prior findings. If empty, report no change, clean up and stop.

## Step 2. Pick the tier

Run `node <skill>/scripts/review.ts tier <patch>`, passing `--tier <trivial|lite|full>` if requested. Save stdout as `<run>/tier.json`. After two failed corrections, apply the same tier rules manually and disclose the fallback.

Always run `security` when listed. Skip `release` without build, dependency, CI, container, migration or runtime config changes. Skip `engineering_standards` for empty guidance. On re-review, also skip other specialties with neither relevant changes nor open findings. Record each skip.

## Step 3. Run the specialists

Share this brief. Change only the last line for cache reuse.

```text
You are a review-and-simplify specialist. First read these three files in full in one parallel batch, then follow the first one:
- <skill>/references/reviewer.md
- <run>/guidance.md
- <patch>
Head checkout: <checkout>
Specialty: <name>
```

For `trivial`, review `code_quality` yourself. For larger tiers, follow [specialist dispatch and models](references/models.md) to run fresh read-only agents in your harness and model family. Without subagents (including Pi), read the three files once and run each pass in turn, recording its JSON before the next.

Wait for all replies. Request JSON alone once if malformed. Count only valid replies as run. Mark missing or invalid replies as failed and complete uncovered passes yourself.

## Step 4. Judge

Write `{"findings": [...]}` to `<run>/judged.json`. Add `specialist` to each [finding](references/reviewer.md#output). Account for each decision.

- Merge duplicates at one location under the best specialty, listing other reporters in `also_raised_by`. Reassign misfiled findings.
- Set severity by demonstrated impact, escalating suggestions that show actual correctness or security risks.
- Read code to settle doubts. Drop speculation, nitpicks, false positives and findings contrary to guidance. Keep `replacement` only for exact edits to anchored lines.
- Flag a missing test rationale only if neither the PR text nor the commits from merge base to head explain the changed expectation.
- On re-review, inspect every prior anchor. Drop fixed issues and re-anchor remaining ones to the current full diff. Repeat a finding from a human-resolved PR thread only if the issue worsened, at the higher severity.

## Step 5. Apply simplifications

With permission and kept `simplify` findings, follow [simplify.md](references/simplify.md) for eligibility, edits, checks and statuses. Report all others without editing.

## Step 6. Check

Validate against the **full** diff even on re-review. Pass `--max-findings <n|all>` to override the default cap of 20 open findings.

```bash
node <skill>/scripts/review.ts check <run>/diff.patch <run>/judged.json --commit <head>
```

Only exit 0 opens Step 7. After two failed corrections, report the failed validation and any local edits, clean up and stop. Leave state untouched and withhold the verdict, post, commit and push.

## Step 7. Report

Reply with the unchanged `report.md`, verdict first. Add guidance source, tier and reason, specialists run, skipped or failed, and any manual steps. For applied edits include checkout, `git diff --stat` and checks passed. For blocked simplifications name the condition and include `To apply them, run: <command>` when [simplify.md](references/simplify.md) provides one.

If asked to post, verify the PR still points at `<head>`. For a branch, find its PR with `gh pr view --json number,url,headRefOid` and require a clean initial status too. If either check fails, withhold the post and request a new review after pushing. Otherwise post with `gh api --method POST repos/<owner>/<repo>/pulls/<number>/reviews --input <run>/github-review.json`. Use only the `COMMENT` event, regardless of verdict. Return its `html_url`.

After the optional post, [commit and push](references/simplify.md#commit-and-push) applied edits only as requested.

Cache only for an initially clean tree. Save `{"head":"<head>","merge_base":"<merge-base>","guidance":"<guidance>","findings":[...]}` with all non-applied findings before the cap. After edits, cache only the new commit (pushed for a PR).

On every exit check for unexpected edits and preserve them. Clean up your detached checkout with `git worktree remove <run>/head`, then delete only your temporary run files.

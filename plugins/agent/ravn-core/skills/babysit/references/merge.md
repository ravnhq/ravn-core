# Verify and merge

Use only for a user-authorized merge after confirming [Step 9's gates](../SKILL.md#step-9-merge-bottom-up).

## Get a verdict

Record the base commit and patch (`git diff origin/<base>...<sha> | git patch-id --stable`). Dispatch an independent verifier who neither wrote nor fixed the PR.

- Claude Code — Agent tool with `ravn-core:verifier` (`verifier` for project installs).
- Codex — Call `spawn_agent` with a fresh context (`fork_turns: "none"` when supported). Find the tool if deferred. Missing, denied or unfinished delegation blocks merging and enqueuing.
- Only on a harness without subagent support, such as Pi, read and execute the full [brief](verifier.md) yourself. Label the verdict self-verified.

Supply the absolute brief path, repo path, PR number, SHA, head and base branches, any updated base commit and verification skill path. Pass through restrictions on tools, paths and network access. Give no expected result. Wait for the verifier to return.

- If the repo lacks a guide, the verifier states expectations before building and running checks. Report this and suggest [verification-skill create](../../verification-skill/SKILL.md) as a follow-up. A passing verdict still permits merge.
- `INCONCLUSIVE` for missing coverage in an existing guide — Open a separate [Recipe PR](recipe-pr.md) against the base, then block. Other inconclusive verdicts block with the verifier's reason.
- `FAIL` — Take the repro to Step 5, then obtain a fresh verdict.

## Merge or enqueue

Require the verifier's `VERDICT: PASS <sha>` or `VERDICT: PASS+NOTES <sha>` with head and base evidence. CI alone cannot authorize a merge. Fetch and recheck gates immediately before merging. Reverify any changed patch or head. If the base moved without a merge queue, reverify against the new base commit, including after lower merges.

```bash
gh pr merge <pr> --<method> --match-head-commit <sha>
node <babysit-directory>/scripts/watch-pr.ts <PR>... --require "<check>" --until-merged <pr>
```

With `mergeQueue`, this enqueues the PR. Repeat the watcher on `WAITING`. On `DROPPED`, recheck Step 3 and enqueue only once more if still ready at that head. A second drop for that head blocks with GitHub's reason. Confirm `MERGED` via `gh pr view <pr> --json mergeCommit,mergedAt`. For other results, return to Step 3.

Check that GitHub retargeted the next PR to the merged PR's base. Otherwise run `gh pr edit <next> --base <merged-PR-base>`. Restart at Step 2.

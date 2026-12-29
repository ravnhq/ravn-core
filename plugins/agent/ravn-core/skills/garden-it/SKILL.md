---
name: garden-it
description: Prevent recurring mistakes with one PR per cause or schedule maintenance in GitHub Actions.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Garden one repository

For scheduling or changing a routine, follow [setup](references/setup.md) and stop. Run a separate pass only if requested.

A direct invocation authorizes one pass in this repo, limited to any specified PR or paths. Read repo instructions and standing feedback in `.github/agent-memory/garden-it.md`.

- **Inspection only** ends with findings and proposed checks. Leave files untouched.
- **Local only** leaves verified changes for review without publishing.
- **Publication** requires the capacity checks below.

## Check review capacity for direct publication

Before discovery and each push, check the remote default branch and all pages of the PR inventory. Unless the user explicitly requested inspection only, stop discovery and publication when the queue fills or the initial allowance runs out.

- Pause publication if any PR, even closed, has `agent-garden-hold`.
- Stop if inventory is incomplete or the reviewed workflow's `MAX_OPEN` is invalid. Require a positive integer, defaulting to one if absent.
- Start with `MAX_OPEN` minus open gardening PRs. Count each open PR once, drafts included, if it has `agent-garden-it` or a same-repo `garden-it/` branch.

Defer stale patches and paths under review, including both sides of renames. Check actual overlap across all open PRs regardless of label. Publish serially. Concurrent publishers can still race the final count. Before retrying a push or creation, reconcile branches and PRs, including closed ones. Stop on uncertainty.

## Qualify code fixes before editing

Follow [Samwise's pass](references/pass.md), including its [Correct](../learn-from-sessions/references/correct/guide.md) and [Prove It Works](../principle-prove-it-works/SKILL.md) reads. For focused work, follow the reviewed workflow and memory's measured target and stop after one group. Otherwise search independent areas in parallel and track all candidates.

Before editing product code, cite two independent incidents of the same cause by commit or PR. Skip single incidents regardless of severity, missing tests or failing examples. Only standalone comment cleanup, prose audits and verification guides are exempt.

## Deliver each weed separately

Use a clean checkout per cause, each branched from the same latest remote default head as `garden-it/<topic>`. Keep temporary worktrees outside the owner's checkout and preserve their work.

Start all isolated checks before waiting. Keep per-checkout logs and exit statuses. For new checks capture failure on the original code before the passing fix. Keep changes with missing proof local.

For publication, commit only that cause's files. Push and run `gh pr create --label agent-garden-it`, creating the label first if missing. Include both incident references for code fixes and before/after evidence for each PR. Leave merging to the owner.

In discovery defer dependent fixes until prerequisites land. Continue independent work after each PR or blocker until every area and candidate is accounted for or budget or capacity runs out. Report each PR link and prevention rule, local or blocked work and why any area went unchecked.

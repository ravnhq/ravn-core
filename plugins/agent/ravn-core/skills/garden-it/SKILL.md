---
name: garden-it
description: Garden a repository like Samwise. Open a small PR per fix or schedule automatic passes on GitHub Actions.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Garden one repository

A direct invocation authorizes a gardening pass in the current repository. Respect narrower requests, including a path, a PR, inspection only or local changes only. For scheduling or changing a routine, follow [setup](references/setup.md). Start a separate pass only if requested.

Read repository instructions and any standing feedback in `.github/agent-memory/garden-it.md`. Follow [Samwise's pass](references/pass.md) across the requested scope. For inspection only, report findings and proposed checks before editing. For local work, leave the verified changes for review without publishing.

## Qualify code fixes before editing

Read [Correct](../correct/SKILL.md) and [Prove It Works](../principle-prove-it-works/SKILL.md) now. Split the requested scope into independent areas. Search their histories in parallel where possible and keep a list of candidates across areas. For each proposed code fix, list two independent incidents of the same mistake with commit or PR references before editing. A single bug stays out even if it clearly breaks a contract, lacks tests or has multiple failing examples. Skip it and continue. Include both references in the PR. Only standalone comment cleanup, prose audits and verification guides can proceed without a pair. Keep product code out of those changes.

## Deliver each weed separately

Work from the latest remote default branch in clean, isolated checkouts. Keep temporary worktrees outside the checkout. Preserve the owner's work. Use open PRs as evidence and check for overlap before publication. Skip fixes already covered elsewhere and continue with independent work. A gardening label alone says nothing about overlap. If you cannot check for duplicates, hold publication and explain why.

When fixes have separate checkouts and isolated test resources, start their checks together. Launch one job per checkout before waiting for any of them. Collect each exit status and log separately. Keep the failing and passing runs in order within each checkout. For each distinct cause, branch from the same clean base under `garden-it/<topic>`, verify the change independently and commit only its files. Include before and after evidence in each PR body. For a new check, run it against the original code first. Capture the failing command and the passing result after the fix. If either is missing, keep that change local. Push and open a small PR. Include `--label agent-garden-it` on each `gh pr create`, creating the label first if missing. Keep related occurrences together. If a fix depends on an earlier PR, defer it until that lands. A blocker on one fix leaves the rest eligible.

After each PR, return to the list. Finish when every area has been checked and each candidate is delivered, ruled out or deferred, or when the budget runs out. Report any areas left unchecked and why. Return each PR link with the rule that prevents recurrence. Identify any work left local or blocked. Leave merging to the owner.

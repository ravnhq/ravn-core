---
name: garden-it
description: Prevent one recurring mistake in a cleanup PR or set up recurring gardening on GitHub Actions.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Garden one repository

For a schedule, manual Actions workflow or change to either, follow [setup](references/setup.md) and stop. A plain invocation requests one cleanup PR. Honor narrower requests such as a local pass or inspection only.

1. Check repository instructions and read `.github/agent-memory/garden-it.md` if present. Respect its exclusions and the requested paths. With no scope given, start where recent changes concentrate.
2. For PR delivery, check the target repository for open PRs labeled `agent-garden-it` or from `garden-it/` branches. If one exists, return its link and stop. If you cannot check, report the blocker. Work from the current remote default branch in a clean, isolated checkout. Leave user changes alone.
3. Run [one pass](references/pass.md). For inspection only, stop after selection and report the evidence and proposed check. On a blocked or empty pass, give the reason in one line and stop.
4. For a verified local pass, report the diff and evidence. For PR delivery, recheck the open PR limit, commit only the verified files on a fresh `garden-it/<topic>` branch and push it. Ensure the `agent-garden-it` label exists and open one labeled PR with the pass evidence. If publication fails, report the branch and failed step. Return the PR link and the rule that prevents recurrence. Leave merging to the reviewer.

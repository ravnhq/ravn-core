---
name: ask-ravn
description: >-
  Use for "which skill or command should I use?" or "what can ravn-core do?"
  Look up the full catalog, including commands hidden from automatic
  discovery. Recommend without running them.
metadata:
  proof: subjective
---

# Ask Ravn

Recommend the narrowest fit for the requested outcome. For a sequence, give each step in order. If nothing fits or the request concerns another plugin, say so and stop without suggesting a command. **End with the recommendation. Run nothing from the map.**

Read each recommended `SKILL.md` as text first. Use its `name` and mode in the exact command for the requested harness or the current one.

Choose one reply format.

- **Commands only** — One invocation per line. Omit all explanation, even whether a command is required.
- **Otherwise** — Include whether each skill requires a command (`disable-model-invocation: true`) or can start automatically.

| Claude Code | Codex | Pi | Grok Build or OpenCode v2 |
|---|---|---|---|
| `/ravn-core:<name>` | `$<name>` | `/skill:<name>` | `/<name>` |

## Deliver a change

- Delegate decisions and delivery → [pedro-mode](../pedro-mode/SKILL.md). It pushes its branch and opens a PR unless asked to stay local.
- Idea to ready PR with plan and push approvals → [ship-this](../ship-this/SKILL.md).
- Reproduce a bug and show failure before fix in a PR → [bug-fix](../bug-fix/SKILL.md). Ask for diagnosis only to investigate a spin, leak, hang or profile.
- Broad work no existing workflow covers, with a recorded decision per experiment → [figure-it-out](../figure-it-out/SKILL.md).
- Write or update the PR body → [pr](../pr/SKILL.md).
- Get a GitHub PR or stack ready → [babysit](../babysit/SKILL.md). Use `check` for status only. Merging requires a request.

## Understand or review

- Trace current behavior or find a pattern to copy → [how](../how/SKILL.md).
- Recover the reason for a past decision → [why](../why/SKILL.md).
- Check third-party behavior or run Quick, Deep, or Ultra research → [research](../research/SKILL.md).
- Learn a change well enough to review it → [explain-change](../explain-change/SKILL.md).
- Get findings and a verdict → [review-and-simplify](../review-and-simplify/SKILL.md) `--no-fix`. Its bare command opts into simplifications.
- Check what could break beyond the diff → [blast-radius](../blast-radius/SKILL.md).

## Design and change code

- Pressure-test a plan by interview → [grilling](../grilling/SKILL.md).
- Settle terms, state representations or an ADR → [domain-modeling](../domain-modeling/SKILL.md).
- Choose a module boundary, interface or validation point → [codebase-design](../codebase-design/SKILL.md).
- Survey refactor opportunities before choosing one → [improve-codebase-architecture](../improve-codebase-architecture/SKILL.md).
- Compare throwaway variants → [prototype](../prototype/SKILL.md).
- Restructure while preserving behavior → [refactor](../refactor/SKILL.md).
- Rebuild a UI while matching screenshots → [visual-parity](../visual-parity/SKILL.md).
- Replace an API or name, move callers or stage a rewrite → [deprecate-and-migrate](../deprecate-and-migrate/SKILL.md).
- Improve a measured performance target → [optimize](../optimize/SKILL.md).

## Check and maintain

- Create or audit a real-user verification guide → [verification-skill](../verification-skill/SKILL.md) `create` or `maintain`.
- Prove a named property or resync a proof with code → [formal-verification-skill](../formal-verification-skill/SKILL.md) `create` or `maintain`.
- Check a TLA+ spec or diagram a TLC counterexample → [statechart](../statechart/SKILL.md).
- Explore a running web app for reproducible bugs → [web-qa](../web-qa/SKILL.md).
- Prune weak tests or install guards → [bad-test-terminator](../bad-test-terminator/SKILL.md).
- Audit obstacles a new coding agent faces → [agent-readiness](../agent-readiness/SKILL.md).
- Rebuild a repo's checks, tests and tooling in approved phases → [carlos-mode](../carlos-mode/SKILL.md).
- Fix recurring mistakes found in Git history → [correct](../correct/SKILL.md).
- Open one PR per cause or schedule maintenance → [garden-it](../garden-it/SKILL.md).
- Reclaim space from worktrees, simulators and caches → [worktree-cleanup](../worktree-cleanup/SKILL.md).

## Manage agent work

- Rewrite a request using project evidence → [promptify](../promptify/SKILL.md).
- Write or audit skills and agent instructions → [writing-for-agents](../writing-for-agents/SKILL.md).
- Log decisions for later review → [show-me-your-work](../show-me-your-work/SKILL.md).
- Stop and leave a handoff → [pause-safely](../pause-safely/SKILL.md).
- Resume from a handoff or prior session → [session-pickup](../session-pickup/SKILL.md).
- Propose preventive changes from past sessions and reviews → [learn-from-sessions](../learn-from-sessions/SKILL.md).

## Engineering decisions

- Find the first wrong step → [fix root causes](../principle-fix-root-causes/SKILL.md).
- Two fixes based on one assumption failed → [attack the premise](../principle-attack-the-premise/SKILL.md).
- Decide whether to add an abstraction → [laziness protocol](../principle-laziness-protocol/SKILL.md).
- Choose data structures from access patterns → [foundational thinking](../principle-foundational-thinking/SKILL.md).
- Weigh UX against implementation cost → [experience first](../principle-experience-first/SKILL.md).
- Fit a requirement that strains the design → [redesign from first principles](../principle-redesign-from-first-principles/SKILL.md).
- Decide what to remove before extending code → [subtract before you add](../principle-subtract-before-you-add/SKILL.md).
- Write or review TypeScript → [TypeScript best practices](../typescript-best-practices/SKILL.md).
- Survive retries or interrupted writes → [make operations idempotent](../principle-make-operations-idempotent/SKILL.md).
- Coordinate concurrent writers → [separate before serializing shared state](../principle-separate-before-serializing-shared-state/SKILL.md).
- Plan a measurement or judge a result → [explain the number](../principle-explain-the-number/SKILL.md).
- Verify a finished result → [prove it works](../principle-prove-it-works/SKILL.md).
- Write tests or decide whether code or a test is wrong → [test the contract](../principle-test-the-contract/SKILL.md).
- Automate a repeated edit or reviewer check → [build the lever](../principle-build-the-lever/SKILL.md).

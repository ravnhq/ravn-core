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

Recommend the narrowest fit. Give a sequence in order. If nothing fits or the request concerns another plugin, say so and stop without suggesting a command. **End with the recommendation. Run nothing from the map.**

Read each recommended `SKILL.md` as text first. Use its `name` and mode in the exact command for the requested harness or the current one. Keep scope limits in the invocation.

- **Commands only** — One ready-to-run invocation per line. Put the task and limits after the command as arguments. Omit explanations and parentheses. A bare name can authorize more than the user asked for.
- **Otherwise** — Include whether each skill requires a command (`disable-model-invocation: true`) or can start automatically.

| Claude Code | Codex or bb harness | Pi | Grok Build or OpenCode v2 |
|---|---|---|---|
| `/ravn-core:<name>` | `$<name>` | `/skill:<name>` | `/<name>` |

## Investigate and understand

- Trace how current code works or how to add another like it → [how](../how/SKILL.md).
- Find the recorded reason behind a code choice or magic number → [why](../why/SKILL.md).
- Look up docs, specs, APIs or run Deep or Ultra research → [research](../research/SKILL.md).
- Check what a change could break downstream → [blast-radius](../blast-radius/SKILL.md).
- Learn a change through examples, diagrams and a quiz → [explain-change](../explain-change/SKILL.md).

## Decide and design

- Stress-test a plan through decision rounds → [grilling](../grilling/SKILL.md).
- Choose a design, model domain terms, survey architecture or deprecate and migrate an API → [design-principles](../design-principles/SKILL.md).
- Write or review TypeScript → [typescript-best-practices](../typescript-best-practices/SKILL.md).

## Deliver and review

- Take an idea through plan and push approvals to a ready PR → [ship-this](../ship-this/SKILL.md). Describe narrower work in plain language, such as refactoring, optimizing, comparing prototypes, broad multi-phase work, building a migration lever or logging decisions. Add `--pedro-mode` only for explicit delegation of decisions and delivery.
- Diagnose or fix a reported bug with a regression test → [bug-fix](../bug-fix/SKILL.md).
- Draft or update a PR description with evidence → [pr](../pr/SKILL.md).
- Get findings and a verdict → [review-and-simplify](../review-and-simplify/SKILL.md) `--no-fix`. The bare command opts into simplifications.
- Get a PR or stack ready → [babysit](../babysit/SKILL.md). Use `check` for status only. Merging requires a request.

## Quality and verification

- Debug a failure at its root cause or challenge a premise after two failed fixes → [principle-fix-root-causes](../principle-fix-root-causes/SKILL.md).
- Investigate failing tests or edit tests by contract → [principle-test-the-contract](../principle-test-the-contract/SKILL.md).
- Verify a feature, fix or delegated task directly → [principle-prove-it-works](../principle-prove-it-works/SKILL.md).
- Audit a benchmark, speedup, latency or eval number → [principle-explain-the-number](../principle-explain-the-number/SKILL.md).
- Create or audit a real-user guide → [verification-skill](../verification-skill/SKILL.md) `create` or `maintain`.
- Prove a property or resync a proof → [formal-verification-skill](../formal-verification-skill/SKILL.md) `create` or `maintain`.
- Check a TLA+ spec or diagram a TLC counterexample → [statechart](../statechart/SKILL.md).
- Explore a running web app for reproducible bugs → [web-qa](../web-qa/SKILL.md).
- Rebuild a UI to match screenshots → [visual-parity](../visual-parity/SKILL.md).

## Maintain a repository

- Audit obstacles a fresh agent encounters → [agent-readiness](../agent-readiness/SKILL.md).
- Rebuild checks and tooling in approved phases → [carlos-mode](../carlos-mode/SKILL.md).
- Prune weak tests or install guards → [bad-test-terminator](../bad-test-terminator/SKILL.md).
- Open one PR per recurring cause or schedule maintenance → [garden-it](../garden-it/SKILL.md).
- Audit or reclaim space from worktrees, simulators and caches → [worktree-cleanup](../worktree-cleanup/SKILL.md).

## Manage agent work

- Rewrite a request without executing it → [promptify](../promptify/SKILL.md).
- Write or audit skills and agent instructions → [writing-for-agents](../writing-for-agents/SKILL.md).
- Pause and leave a checkpoint → [pause-safely](../pause-safely/SKILL.md). For disk only, append `Write the handoff on disk only. Do not stage or commit.`
- Resume from a handoff or inspect prior work → [session-pickup](../session-pickup/SKILL.md). For inspection, append `Report only. Do not resume or change anything.`
- Propose lessons from sessions and PR reviews → [learn-from-sessions](../learn-from-sessions/SKILL.md). Include the session range and `Propose only.` for a retro. Use `correct` only for an explicit request to fix recurring mistakes from history.

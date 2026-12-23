---
name: writing-for-agents
description: >-
  Use to write, revise or audit skills, agent prompts, AGENTS.md, CLAUDE.md
  and linked instructions, including trigger and token efficiency reviews.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Writing for agents

Start with a real request, the decision the agent must make and the observable result. For skills, read [Skill mechanics](SKILL-MECHANICS.md) before choosing the invocation mode, description or file layout. For a prompt audit, follow [Prose audit and ablation](SKILL-MECHANICS.md#prose-audit-and-ablation).

## Spend context where it changes a decision

- In always-loaded instructions, keep common constraints and short pointers to conditional work. Lead each pointer with the distinguishing trigger. Say when to open the linked file and what it decides.
- Keep the common workflow and its gates in the entry file. Put branch-specific commands, examples and edge cases behind relative links at the decision point. If agents miss one, sharpen its trigger before moving the detail inline.
- Leave discoverable facts in config, types or `--help`. Point to their owner. Document costly lookups, unwritten conventions, rationale that changes a choice and surprising failures. Automate deterministic checks.

## Make the result verifiable

- Give each rule one home. Use established terms, direct verbs and one trigger per distinct case. Pair a hard prohibition with the safe action.
- Preserve permissions, prohibitions and their scope in rewrites. A default value alone cannot enforce a ban. Measure savings or label them unmeasured.
- Require order only to protect correctness or authority. Name each phase's input, deliverable, check to advance and what invalidates earlier evidence. Make coverage explicit, such as accounting for every changed model.
- If an agent rushes a step, sharpen its exit check first. Split at a handoff or subagent boundary only if the problem persists and the check needs judgment.

Follow the changed path from a fresh start. Resolve its links, try the documented commands and inspect the result and any side effects. Report untested branches. For an audit, give findings and evidence first. Apply changes only within the requested scope.

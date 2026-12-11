# Authoring or modifying a skill

Adapted from the [pstack authoring-a-skill playbook](https://github.com/cursor/plugins/tree/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack), MIT License, Copyright (c) 2026 Lauren Tan.

1. Use the [writing-for-agents skill](../../.agents/skills/writing-for-agents/SKILL.md) to draft the workflow.
2. Check the skill with [the skill validator](../../scripts/validate-skills.ts).
3. Follow [the eval guide](../../evals/AGENTS.md) to author cases and choose fixture evidence.
4. Open a PR using [the template](../../.github/pull_request_template.md). Describe the design decisions and how you verified the skill.

You own the skill's voice. Keep prose that changes a decision. Give the instruction directly and explain it only when the reason affects how to apply it. Point to the source of a rule that already lives elsewhere. When in doubt, delete.

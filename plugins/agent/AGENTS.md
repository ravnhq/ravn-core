# Agent tier

These rules cover the coding-agent plugin and its tooling in `evals/`, `test/ravn-core/`, and `tools/`. Keep only runtime files in the plugin. Read [VISION.md](VISION.md) before adding, changing, or reviewing a skill.

Follow the [authoring workflow](../../docs/authoring/authoring-a-skill.md) for skill changes. Use `writing-for-agents` when editing a skill, reference, or AGENTS.md. When a correction recurs, follow [encode lessons in structure](../../docs/authoring/encode-lessons-in-structure.md).

When adapting an external bot, skill or workflow, map each behavior to existing ravn-core skills and references first. Read the closest matches and compare their prerequisites, stopping rules and outputs with the original. Reuse the matching parts, fill only the gaps and verify that each target environment can reach them. Report intentional differences and anything you could not verify.

The `agent-readiness` checklist is the audit rubric. Describe an outcome an agent can observe across languages and layouts. Naming a particular tool or file can penalize a repository that achieves the outcome another way. Change an item only when it makes the audit more accurate.

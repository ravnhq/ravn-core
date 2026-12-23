# ravn-core

Choose the tier before creating a plugin or changing one. Read the rules for the tier that will ship the change.

| Plugin tier | Where to start |
| --- | --- |
| Coding-agent workflows | [Agent tier rules](plugins/agent/AGENTS.md) and [criteria for what merges](plugins/agent/VISION.md) |
| Claude Code mods | [Mods tier rules](plugins/mods/AGENTS.md) |

Before changing an eval, read [the eval guide](evals/AGENTS.md) for fixture privacy, case design, and how to land paired changes.

Test bundled scripts through their caller's entry point. Assert on observable outcomes such as an exit code, a flagged file and line, or the contents of a package. Let diagnostic wording change when the behavior stays the same.

Try a changed skill in Claude Code only through `.agents/skills/verify-ravn-core/scripts/live-claude.ts <scratch-repo> "<prompt>"`. On a Ravn machine, `claude --plugin-dir` silently runs the released plugin instead of this checkout.

Use conventional commits. Run the [validate skill](.agents/skills/validate/SKILL.md) before pushing. After a passing run, rerun only the checks that cover subsequent edits.

Route plugin releases through the [release skill](.agents/skills/release/SKILL.md). Shipped content needs a version bump for installed users to receive it.

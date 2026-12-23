# Specialist models

Use fresh read-only subagents in the session's harness and model family. Pass each the brief as its prompt. Follow the `model` class from `tier.json`.

- `session` inherits your model. Omit `model` or use `Model: "inherit"` in Antigravity.
- `step-down` uses the next cheaper sibling listed by your harness. Choose only aliases or slugs in the tool enum, tool description or model list. If overrides are unavailable, no sibling qualifies or the tool rejects an override, inherit instead.

| Harness | Spawn | `step-down` model |
|---|---|---|
| Claude Code | `Agent` with `ravn-core:review-specialist`, or `review-specialist` for a project agent | Opus or Fable → `sonnet`, Sonnet → `haiku` |
| Codex | `spawn_agent` with `fork_turns: "none"` when available | Astra → newest listed Sol or Terra (otherwise Luna), Sol or Terra → newest listed Luna |
| Antigravity | `invoke_subagent`, `TypeName: "research"`, distinct `Role` per specialist, brief as `Prompt` | Gemini Neon, Carbon, Argon, Pro or Orchestrator → `Model: "flash"`, Hydrogen or Flash → `Model: "flash_lite"` |
| OpenCode | `subagent` with `agent: "explore"` | Filter `models` to your provider. Set `model: "<providerID>/<modelID>"` for the next sibling as above (Gemini middle tier Hydrogen or Flash) |
| Cursor | Read-only `Task` | Inherit |

Inherit for every other tier. Family ladders follow [model-capabilities](https://primeradiant.com/model-capabilities/capabilities.md).

Start one specialist per model class, then the rest together in the next message without waiting, to reuse the cached prefix. Retry a capacity refusal as soon as a running specialist replies. If none can start, run the remaining passes yourself in sequence.

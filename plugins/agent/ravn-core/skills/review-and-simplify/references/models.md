# Specialist models

Every specialist runs in your own harness and model family. The tier JSON labels each specialist's `model` class `session` or `step-down`:

- `session`: run on your session model (omit `model`, or pass `Model: "inherit"` in Antigravity).
- `step-down`: spawn on the next cheaper tier of the same family, where your harness lets a spawn pick a model inside that family. Otherwise inherit your session model; the review is the same, only the cost differs.

| Harness | Your model | `step-down` spawn |
|---|---|---|
| Claude Code | Opus or Fable | `Agent` with `model: "sonnet"` |
| Claude Code | Sonnet | `Agent` with `model: "haiku"` |
| Claude Code | Haiku | Omit `model` |
| Codex | Astra | `spawn_agent` with `model` set to the newest `Sol` or `Terra` slug from `spawn_agent`'s listed overrides (or `Luna` if neither is listed) |
| Codex | Sol or Terra | `spawn_agent` with `model` set to the newest `Luna` slug from `spawn_agent`'s listed overrides |
| Codex | Luna, or unlisted tier | Omit `model` |
| Antigravity | Gemini Neon, Carbon, Argon, Pro, or Orchestrator | `invoke_subagent` with `Model: "flash"` |
| Antigravity | Gemini Hydrogen or Flash | `invoke_subagent` with `Model: "flash_lite"` (when in the tool's enum; else `"inherit"`) |
| Antigravity | Flash Lite, or non-Gemini model | `Model: "inherit"` |
| OpenCode | Any family | Call the `models` tool filtered to your provider, then pass `subagent` `model: "<providerID>/<modelID>"` for the next cheaper sibling in your family (`Fable`/`Opus` → `Sonnet` → `Haiku`; `Astra` → `Sol`/`Terra` → `Luna`; `Neon`/`Carbon`/`Argon`/`Pro` → `Hydrogen`/`Flash` → `Flash Lite`) |
| Cursor, Pi, or any harness without same-family spawn models | any | Omit `model` (inherit) |

Choose a `model` override only from aliases or slugs your harness explicitly lists (tool enum, tool description, or `models` tool)—never guess a slug from memory, since model catalogs outpace training data and accounts restrict which slugs are available. When a harness lists no overrides, lists no cheaper same-family sibling, or rejects a `step-down` override, retry without `model` (or with `"inherit"`) so the specialist inherits your session model. Family ladders (`Peak → Value → Budget`) follow [model-capabilities](https://primeradiant.com/model-capabilities/capabilities.md).

Never spawn a model from another family or another harness: review stays inside the family that runs the session.

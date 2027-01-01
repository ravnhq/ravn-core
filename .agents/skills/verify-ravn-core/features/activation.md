# Skill activation

With the plugin enabled, the agent gets a short reminder to read the closest clear match for substantive work and handle routine lookups directly. Explicit commands keep their invocation rules.

## Sub-features

- `activation.start` puts one copy of the [reminder](../../../../plugins/agent/ravn-core/hooks/activation.ts) in a fresh session.
- `activation.match` loads the relevant skill without a command and answers from evidence.
- `activation.direct` answers a simple request without opening a skill.

## How to get to it (user POV)

Install the plugin and start a new session. In Codex, review the plugin command in `/hooks` first. Ask why a retry limit exists. In another session ask for the current branch name.

## Driving it with a scratch repo

Use the [retry fixture](./why-and-how.md) and [harness setup](./README.md). Keep personal settings untouched. For this check include the plugin's startup behavior.

- Claude Code — check [a local install](./local-install.md) with `claude plugin details ravn-core@ravn`. Expect one SessionStart hook. Run each prompt through `scripts/live-claude.ts`. In the stream, count successful `hook_response` events for SessionStart whose stdout matches the reminder. Expect one. The helper supplies the checkout hook when absent and rejects conflicting installed versions.
- Codex — in an isolated home, add the checkout with `codex plugin marketplace add "$PWD"`, then `codex plugin add ravn-core@ravn`. Inspect `/hooks` for one SessionStart command from this plugin. In fresh sessions check the first model input before and after trusting that exact command. Expect zero copies then one. Use a local recording provider with synthetic inputs for this check.
- Pi — load the checkout package with its extensions enabled. Inspect the system prompt sent to a local recording provider. Expect one copy with automatic skills and a reader, none with skills disabled.
- OpenCode v2 preview — run `node --test test/ravn-core/activation-surfaces.test.ts` for the package callbacks. The normal context gets one copy. Promptify's private session gets none. Record a host test separately.

- bb harness preview — run `node --test test/ravn-core/bb-plugin.test.ts` for the plugin contract. For a host test, install the checkout with `bb plugin install path:$PWD/plugins/agent/ravn-core` and start a new bb harness thread. Expect `ravn_core_skill` calls for a matching request and none for a lookup. Type `$ship` and expect `ship-this`. Expect no new entries in the `/` menu of a Claude Code thread. Remove the install with `bb plugin remove ravn-core`.

For the behavioral checks use an approved model route. Send “Was four attempts a guess or did somebody have a specific limit in mind? Show me where that came from.” Check the actual `why` load and the decision commit with the five-failures ban. Send “What branch is checked out? Print only its name.” in a fresh session. Expect `main` and no skill reads. Confirm a clean worktree after each turn.

## Gotchas

Count a denied tool call as an attempt only. In Claude Code use the helper's verdict for confirmed project loads. An installed copy can compete with project skills. A hook event shows delivery and cannot establish that a skill ran. Keep host delivery checks separate from comparisons using a temporary instruction file.

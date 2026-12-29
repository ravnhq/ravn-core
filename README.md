# ravn-core

Ravn's agent plugins, open source under the MIT license.

- **`ravn-core`** packages the engineering workflows Ravn uses with coding agents: an idea-to-PR flow (`ship-this`), code archaeology (`how`, `why`), verification, design vocabulary, and handoffs. It runs in Claude Code, Codex, and Pi, with preview instructions for Grok Build and OpenCode.
- **[`explain-change`](plugins/mods/explain-change/README.md)** is a Claude Code mod that shows the `ravn-core` skill's change lessons in a pane, with diagrams and an interactive quiz.
- **`skill-nudge`** is a Claude Code mod. A background Haiku watches the session and suggests one of your installed skills above the prompt when it fits.
- **`secret-entry`** is a Claude Code mod. When Claude needs a secret in a file, the write holds and you paste the value into a masked prompt; it never enters the chat.
- **[X Reader](plugins/agent/x-reader/README.md)** reads public posts and threads without a login in Claude Code, Codex, Pi, and OpenCode v2 (preview). It also searches local bookmarks and supports public search through Grok CLI.

## Install `ravn-core`

### Claude Code

```
/plugin marketplace add ravnhq/ravn-core
/plugin install ravn-core@ravn
```

Run `/plugin marketplace update ravn`, choose **Update now** under **Installed** in `/plugin`, then start a new session. The [SessionStart hook](https://code.claude.com/docs/en/hooks#sessionstart) supplies the skill reminder.

Run `claude plugin details ravn-core@ravn` to check for `SessionStart` in 0.40.1 or later. If your organization manages the plugin, it controls when updates reach you.

### Codex

Codex reads `.agents/plugins/marketplace.json`. Add the catalog from GitHub, then install `ravn-core` and start a new session:

```
codex plugin marketplace add ravnhq/ravn-core
codex plugin add ravn-core@ravn
```

[Codex CLI 0.176.0 and later](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli) show the model skill names and paths by default. Use `$ask-ravn` to find a workflow, or try `codex --disable omit_skill_descriptions` for a session with descriptions for every visible skill.

Open [`/hooks`](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks) to review the `ravn-core@ravn` SessionStart command. Codex skips it until you trust it. Start a new session after review. To refresh a GitHub install, run `codex plugin marketplace upgrade ravn` and repeat `codex plugin add ravn-core@ravn`.

### Grok Build (preview)

In the [Grok Build terminal](https://docs.grok.com/build/features/skills-plugins-marketplaces), check `grok inspect` for `ravn-core`. If it’s missing, review [the plugin](plugins/agent/ravn-core) before granting it trust. Install it once per profile from the plugin subdirectory.

```sh
grok plugin install 'ravnhq/ravn-core#plugins/agent/ravn-core' --trust
grok inspect
```

Start a new session and try `/ask-ravn`. A project’s `.grok/config.toml` can enable plugins bundled in the repository. It won’t install this remote plugin on a fresh clone.

In the [Agents Window](https://docs.grok.com/build/agents-window/plugins), install `ravn-core` from Customize if your team has imported this repository as a marketplace.

### Pi

```
pi install git:github.com/ravnhq/ravn-core
```

The repo-root `package.json` points Pi at the `ravn-core` skills. From a checkout, `pi install ./plugins/agent/ravn-core` installs the same skills from disk.

### OpenCode v2 (preview)

```
opencode plugin add 'github:ravnhq/ravn-core#main::path:plugins/agent/ravn-core'
```

Start an OpenCode session in your project. Type `/bad-test-terminator`, select the command, and add what you want it to do. You can also attach a skill to a prompt with `@bad-test-terminator`. OpenCode is not in the skill eval matrix yet.

Run `opencode plugin update` to pick up changes.

## Use `ravn-core`

| Harness | Find a skill | Ship a change |
|---|---|---|
| Grok Build TUI | `/ask-ravn` | `/ship-this` |
| Claude Code | `/ravn-core:ask-ravn` | `/ravn-core:ship-this` |
| Codex | `$ask-ravn` | `$ship-this` |
| Pi | `/skill:ask-ravn` | `/skill:ship-this` |
| OpenCode v2 (preview) | `/ask-ravn` | `/ship-this` |

Claude Code, Codex, Pi and OpenCode v2 include a [31-token reminder](docs/research/skill-prompt-audit.md#a-general-reminder-for-names-only-sessions) to match substantive requests to skills and handle simple lookups directly. It runs locally without a model call. You can remove a copy you added to `AGENTS.md` or `CLAUDE.md` once the plugin supplies it.

The agent can select advisory skills such as `why` and `how` automatically. Use the exact command when you need a particular workflow. Skills marked `disable-model-invocation: true`, including `ship-this`, `bug-fix` and `babysit`, require an explicit command.

Asking for a review gets a report. Typing the `review-and-simplify` command also opts into safe edits. Add `--no-fix` for a report only. Commits, pushes and posting the review each require a request.

To hand over a whole task, run `ship-this --pedro-mode`. It makes reversible decisions itself and takes code changes to a PR with passing CI. It asks before merging, releasing, or deploying.

Use [garden-it](plugins/agent/ravn-core/skills/garden-it/SKILL.md) to find recurring mistakes and open a separate PR for each cause. Try `/garden-it src` or `/garden-it schedule` with the command prefix for your harness. The [schedule guide](plugins/agent/ravn-core/skills/garden-it/references/setup.md) covers discovery and focused maintenance. For example, a focused pass can retire calls to an old API. It must remove at least one caller without adding another.

New routines start with manual dispatch. Verify a full pass locally or in GitHub Actions before adding a schedule. By default, one open gardening PR fills the review queue. Drafts count. Apply `agent-garden-hold` to a PR to pause gardening.

Run `node --run usage` from this checkout to see the quota left and local reset times for your signed-in Codex and Claude Code CLIs. For one provider, try `node --run usage -- claude --json` or substitute `codex`. The [standalone script](plugins/agent/ravn-core/skills/garden-it/scripts/usage.ts) also runs as `node usage.ts` with Node 24+ and no package installation. Claude Code's usage interface is experimental. Missing limits show as unavailable. The command exits with 1 when neither CLI returns a usable window and 2 for invalid arguments.

Evals prove `ravn-core` in Claude Code, Codex, and Pi. Grok Build and OpenCode are outside the eval matrix.

Upgrading from an earlier version? See the [0.42 command migration](docs/releases/0.42.0.md) and the earlier [0.25 command migration](docs/releases/0.25.0.md).

## Install `skill-nudge`

Needs Claude Code v2.1.287 or later.

```
/plugin marketplace add ravnhq/ravn-core
/plugin install skill-nudge@ravn
```

See its [README](plugins/mods/skill-nudge/README.md) for behavior and what it sends to Haiku.

## Install `secret-entry`

Needs Claude Code v2.1.287 or later.

```
/plugin marketplace add ravnhq/ravn-core
/plugin install secret-entry@ravn
```

See its [README](plugins/mods/secret-entry/README.md) for the marker, the masked prompt, and what Claude sees.

## Contribute

Read `AGENTS.md` for the layout and rules, and `plugins/agent/VISION.md` for what merges into `ravn-core`.

`pnpm install` installs a pre-push guard that runs `pnpm check` on a clean checkout of the outgoing commit. When `TLA2TOOLS` is set, the slow TLC tests run only if the push changes statechart files. It preserves existing custom hooks. On a conflict, `pnpm install` prints a warning and finishes without the guard; integrate `scripts/check-push.ts` into your hook.

Run the `validate` skill before you push. The per-skill evals are private, so `pnpm eval` needs Ravn access; without it, `pnpm check` skips the tests that read them.

## License

MIT. Some skills adapt MIT-licensed work from [mattpocock/skills](https://github.com/mattpocock/skills), [pstack](https://github.com/cursor/plugins/tree/main/pstack), and [HumanLayer](https://github.com/humanlayer/skills); each carries its upstream license in its `LICENSE.txt`.

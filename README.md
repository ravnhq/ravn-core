# ravn-core

**Proven engineering workflows, packaged as skills for your coding agent.**

Your coding agent is powerful but inconsistent. It forgets why code exists, guesses at blast radius, and ships changes nobody verified. `ravn-core` gives it the engineering discipline of a senior team — on every request, in every repo, on every harness.

Open source under the [MIT license](LICENSE).

---

## What you get

Over 30 skills that cover the full arc of software work:

| When you're… | What it does |
|---|---|
| **Researching** | `research` answers questions from primary sources with citations; `why` traces the recorded reason behind any code choice; `how` maps the current call path before you touch anything |
| **Planning** | `grilling` stress-tests your idea; `design-principles` settles architecture decisions; `agent-readiness` diagnoses why agents struggle in your repo |
| **Building** | `ship-this` takes an idea through an approved plan to a ready PR with evidence and passing CI; `bug-fix` reproduces the failure, proves the cause, and commits the failing check before the fix |
| **Verifying** | `principle-prove-it-works` checks the actual result before declaring a feature done; `principle-test-the-contract` lets the spec decide what changes; `review-and-simplify` gives you a report and one verdict |
| **Maintaining** | `garden-it` finds recurring mistakes and opens one PR per cause; `babysit` gets a PR merge-ready; `learn-from-sessions` turns past corrections into durable lessons |
| **Picking up where you left off** | `pause-safely` writes a resumable handoff; `session-pickup` loads it and continues |

The full catalog is discoverable in-session: ask your agent **"what can ravn-core do?"** or run the command for your harness below.

### Claude Code mods

Three extra Claude Code plugins extend the editor experience:

- **[`explain-change`](plugins/mods/explain-change/README.md)** — Shows the `ravn-core` skill's change lessons in a pane with diagrams and an interactive quiz.
- **[`skill-nudge`](plugins/mods/skill-nudge/README.md)** — A background Haiku watches your session and suggests a fitting skill above the prompt.
- **[`secret-entry`](plugins/mods/secret-entry/README.md)** — When Claude needs a secret, the write holds and you paste the value into a masked prompt. It never enters the chat.

Both mods need Claude Code v2.1.287 or later:

```
/plugin marketplace add ravnhq/ravn-core
/plugin install skill-nudge@ravn
/plugin install secret-entry@ravn
```

### X Reader

**[`x-reader`](plugins/agent/x-reader/README.md)** reads public X posts and threads without a login in Claude Code, Codex, Pi, and OpenCode v2. It also searches your local bookmarks and supports public search through Grok CLI.

---

## Install

Pick your harness. One command, then start a new session.

### Claude Code

```
/plugin marketplace add ravnhq/ravn-core
/plugin install ravn-core@ravn
```

Update later with `/plugin marketplace update ravn` and choose **Update now** under **Installed**. The [SessionStart hook](https://code.claude.com/docs/en/hooks#sessionstart) supplies the skill reminder automatically.

### Codex

```
codex plugin marketplace add ravnhq/ravn-core
codex plugin add ravn-core@ravn
```

[Codex CLI 0.176.0+](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli) shows skill names by default. Use `$ask-ravn` to find a workflow. To refresh a GitHub install, run `codex plugin marketplace upgrade ravn` and repeat `codex plugin add ravn-core@ravn`. See [`/hooks`](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks) to review and trust the SessionStart command.

### Pi

```
pi install git:github.com/ravnhq/ravn-core
```

From a local checkout, `pi install ./plugins/agent/ravn-core` works too.

### Grok Build *(preview)*

```sh
grok plugin install 'ravnhq/ravn-core#plugins/agent/ravn-core' --trust
grok inspect
```

Start a new session and try `/ask-ravn`.

### OpenCode v2 *(preview)*

```
opencode plugin add 'github:ravnhq/ravn-core#main::path:plugins/agent/ravn-core'
```

Start an OpenCode session and type `/bad-test-terminator` to try it. Run `opencode plugin update` to pick up changes.

### bb harness *(preview)*

```sh
bb plugin install git:https://github.com/ravnhq/ravn-core.git@main --subdirectory plugins/agent/ravn-core
```

For [bb](https://getbb.app)'s own agent. Start a new bb harness thread and type `$ask-ravn` to pick a skill. Claude Code, Codex, and Pi threads in bb use the installs above. Run `bb plugin update ravn-core` to pick up changes.

---

## Use

Every harness has the same skills, just different invocation styles:

| Harness | Find a skill | Ship a change |
|---|---|---|
| Claude Code | `/ravn-core:ask-ravn` | `/ravn-core:ship-this` |
| Codex | `$ask-ravn` | `$ship-this` |
| Pi | `/skill:ask-ravn` | `/skill:ship-this` |
| Grok Build | `/ask-ravn` | `/ship-this` |
| OpenCode v2 | `/ask-ravn` | `/ship-this` |
| bb harness | `$ask-ravn` | `$ship-this` |

The agent can select advisory skills automatically — `why`, `how`, and others activate on their own when the request fits. Skills marked `disable-model-invocation`, including `ship-this`, `bug-fix`, and `babysit`, require an explicit command. A short 31-token reminder ships with every harness to guide the agent toward the right skill on substantive requests.

A few workflows worth knowing:

- **`/ship-this --pedro-mode`** hands the whole task to the agent: it makes reversible decisions itself and brings code to a PR with passing CI. It asks before merging, releasing, or deploying.
- **`/garden-it src`** or **`/garden-it schedule`** finds recurring mistakes in your codebase and opens a separate PR for each cause. One open gardening PR fills the queue by default; apply `agent-garden-hold` to a PR to pause gardening.
- **`/review-and-simplify`** opts into safe edits after a review report. Add `--no-fix` for a report only.

Evals prove `ravn-core` in Claude Code, Codex, and Pi. Grok Build, OpenCode, and bb harness are outside the eval matrix.

---

## What makes this different

Every skill is held to the same bar:

- **Portable** — works in every supported harness with the same behavior, verified by automated evals.
- **Thin** — SKILL.md teaches the agent when and how to act; deterministic work lives in bundled scripts.
- **Credential-free** — no secrets shipped or stored. Scripts may use your existing CLI logins.
- **Proven live** — before merging, each skill is demonstrated in real sessions across all supported harnesses.

Read the [vision](plugins/agent/VISION.md) for the full criteria.

---

## Contribute

Read `AGENTS.md` for the repo layout and rules, and `plugins/agent/VISION.md` for what merges.

```sh
pnpm install
```

This sets up a pre-push guard that runs `pnpm check` on a clean checkout of the outgoing commit. Run the `validate` skill before pushing. The per-skill evals are private, so `pnpm eval` needs Ravn access; without it, `pnpm check` skips the tests that read them.

Some skills adapt MIT-licensed work from [mattpocock/skills](https://github.com/mattpocock/skills), [pstack](https://github.com/cursor/plugins/tree/main/pstack), and [HumanLayer](https://github.com/humanlayer/skills); each carries its upstream license in its `LICENSE.txt`.

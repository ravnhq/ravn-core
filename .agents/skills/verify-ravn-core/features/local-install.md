# Local marketplace install

Claude Code installs `ravn-core` from a checkout of this repo, so a revision that is not on GitHub's default branch can be installed and its version read.

## Sub-features

- `install.local`: `claude plugin install ravn-core@ravn` succeeds from the checkout, and the installed version equals `version` in `plugins/agent/ravn-core/plugin.json`.

## How to get to it (user POV)

- `/plugin marketplace add <path to a checkout>`, then `/plugin install ravn-core@ravn`.

## Driving it with scripts/collect.ts

- Use an empty Claude Code config directory so the user's own install is untouched: `export CLAUDE_CONFIG_DIR=/tmp/ravn-verify/$RUN_ID/local-install/config`, and `mkdir -p` it.
- Run each through the collector, as `install.local-add`, `install.local-install`, and `install.local-list`: `claude plugin marketplace add "$PWD"`, `claude plugin install ravn-core@ravn`, and `claude plugin list`.
- Check `install.local`: the three `run.json` files have `"exitCode": 0`, and the `ravn-core@ravn` entry in the list's `stdout.txt` has a `Version:` line equal to `node -p "require('./plugins/agent/ravn-core/plugin.json').version"`.

## Gotchas

- Without `CLAUDE_CONFIG_DIR`, the commands replace the user's `ravn` marketplace with the checkout.
- The plugin is read from the checkout in place, so the list shows the working tree's version, uncommitted edits included.
- [Marketplace install](./marketplace-install.md) covers the install from GitHub.

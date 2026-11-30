# X Reader

Ask Claude Code to search public posts on X or read a specific post from
its URL. X Reader uses your [official Grok CLI](https://docs.grok.com/build/overview)
login. Search returns a summary with links. A post read returns Grok's
rendition of the full available text with its source, author, timestamp,
and any quote, media links, or thread context Grok received.

## Install

Requires Claude Code 2.1.287 or later and `grok` on PATH on the machine that
runs Claude Code. In Claude Code, run:

```text
/plugin marketplace add ravnhq/ravn-core
/plugin install x-reader@ravn
```

Sign in with OAuth under a separate Grok home:

```sh
GROK_HOME="$HOME/.grok-x-reader" grok login --oauth
```

Use `--device-auth` instead on a remote machine without a browser. Set
**Signed-in Grok CLI home** under **/plugin → Installed → x-reader →
Configure options** to that directory's absolute path. For CLI and headless
sessions, you can set `RAVN_X_READER_GROK_HOME` before launching Claude Code.
Grok stores and refreshes its own credentials. Keep the dedicated home free
of project instructions, plugins, and extra tools.

## Data and cost

Grok receives the search query or post ID. Claude sees the result and its
source links. A post read requires a completed fetch for the requested ID and
a matching canonical URL. Grok renders the post from the fetch. Completeness
depends on what Grok receives and renders. The result labels reported gaps. Your Grok CLI plan and usage limits
apply. Grok manages local session history in the configured home.

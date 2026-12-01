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

Sign in under a dedicated Grok home with the device-code flow:

```sh
GROK_HOME="$HOME/.grok-x-reader" grok login --device-auth
```

Device-code login prints a URL and code to confirm in your browser and polls
xAI directly, without a loopback redirect on `127.0.0.1`. Use it on both local
desktops and remote or headless machines (browser `--oauth` redirects to
`127.0.0.1` and can stall if your browser blocks local-network callbacks).

Once `~/.grok-x-reader` is signed in, X Reader picks it up automatically. To use
a different path, set **Signed-in Grok CLI home** under **/plugin → Installed →
x-reader → Configure options** to that directory's absolute path, or set
`RAVN_X_READER_GROK_HOME` before launching Claude Code. Run `/x-reader-check`
in an interactive session to verify that `grok` is on PATH and signed in.

Grok stores and refreshes its own credentials. X Reader runs Grok with global
Claude, Cursor, and user skills, plugins, and local tools disabled. Keep the
dedicated home free of extra project instructions and tools.

## Data and cost

Grok receives the search query or post ID. Claude sees the result and its
source links. A post read requires a completed fetch for the requested ID and
a matching canonical URL. Grok renders the post from the fetch. Completeness
depends on what Grok receives and renders. The result labels reported gaps. Your Grok CLI plan and usage limits
apply. Grok manages local session history in the configured home.

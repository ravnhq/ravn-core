# X Reader

Ask Claude Code, Codex, OpenCode, or Pi to read a post on X from its URL, search your own locally
synced X bookmarks, or search public posts on X.

- **Read a post** (`read_x_post`) works with no account, key, or setup. It
  returns the post's full text, long posts and articles included, with its
  author, time, engagement, media links, quoted posts, the author's whole
  thread around it, and the replies X shows without a login.
- **Search your bookmarks** (`search_x_bookmarks`) needs
  [Field Theory CLI](https://github.com/afar1/fieldtheory-cli).
- **Search X** (`search_x`) needs the
  [official Grok CLI](https://docs.grok.com/build/overview), signed in.

## Install

Claude Code, OpenCode, and Pi register native tools. Codex uses the same reader through a bundled Node 24+ CLI. None requires an MCP server.

### Codex

```sh
codex plugin marketplace add ravnhq/ravn-core
codex plugin add x-reader@ravn
```

Start a new session and ask Codex to read a post URL. To check setup from the plugin directory, run `node skills/x-reader/scripts/cli.ts check`.

### OpenCode v2 (preview)

```sh
opencode plugin add 'github:ravnhq/ravn-core#main::path:plugins/agent/x-reader'
```

Start a new session and ask OpenCode to read an X post URL. The plugin registers
`read_x_post`, `search_x_bookmarks`, and `search_x` directly. The two search tools
explain how to set up their optional CLIs if you call them before setup.

### Pi

From a checkout of this repository, run `pi install ./plugins/agent/x-reader` and restart Pi. This installs X Reader separately from ravn-core.

### Claude Code

Requires Claude Code 2.1.287 or later. In Claude Code, run:

```text
/plugin marketplace add ravnhq/ravn-core
/plugin install x-reader@ravn
```

Run `/x-reader-check` in an interactive
session to see which optional parts are set up.

## How a post is read

X Reader fetches two public sources that need no login: X's embed endpoint
(`cdn.syndication.twimg.com`), which returns one post as data, and the
post's public page on `x.com`, which carries the rest of the thread and the
full text of long posts and articles. It walks up to the thread's first
post, down the author's own replies to the last one, and follows quoted
posts. Each request sends only the post ID.

When X refuses that read, X Reader asks the public
[FxTwitter API](https://docs.fxembed.com) (`api.fxtwitter.com`) instead.
FxTwitter is a third party, not run by X or Ravn. It receives the post ID and
your IP address, and needs no account or key. The first line of the result
names the source that was used.

Limits:

- X does not document the embed endpoint and can change or retire it
  without notice. As of December 2026 it answers HTTP 403 even for
  visible posts, so reads go through the FxTwitter fallback.
- The fallback makes one request. On a post with many replies it returns only
  some of them, and the result says how many.
- Deleted, protected, and age-restricted posts cannot be read this way. When
  such a post is in your synced bookmarks, X Reader returns the local copy.
- Replies are the ones X shows without a login, which is often not all of
  them.
- Media come back as links. X Reader does not download images or video.
- The result lists anything it could not read, such as a page that did not
  load or a thread cut short by the 60-second limit.

## Optional: Search your own X bookmarks

Install Field Theory CLI and sync your bookmarks locally:

```sh
npm install -g fieldtheory
ft sync --no-media --folders
```

To sync through the official X OAuth API instead of browser cookies, run
`ft auth` followed by `ft sync --api --no-media`. Once
`~/.fieldtheory/bookmarks/bookmarks.db` exists, `search_x_bookmarks` queries
your local SQLite index directly without network calls, and
`/x-reader-check` reports your synced bookmark count.

## Optional: Search X with Grok

No public endpoint searches X, so `search_x` runs through your Grok CLI
login. Install `grok` on the machine that runs your agent, then sign in
under a dedicated Grok home with the device-code flow:

```sh
GROK_HOME="$HOME/.grok-x-reader" grok login --device-auth
```

Device-code login prints a URL and code to confirm in your browser and polls
xAI directly, without a loopback redirect on `127.0.0.1`. Use it on both local
desktops and remote or headless machines (browser `--oauth` redirects to
`127.0.0.1` and can stall if your browser blocks local-network callbacks).

Once `~/.grok-x-reader` is signed in, X Reader offers `search_x` from the next
session on. To use a different path, set **Signed-in Grok CLI home** in Claude Code under
**/plugin → Installed → x-reader → Configure options** to that directory's
absolute path, or set `RAVN_X_READER_GROK_HOME` before launching your agent.

Grok stores and refreshes its own credentials. X Reader runs Grok with global
Claude, Cursor, and user skills, plugins, and local tools disabled. Keep the
dedicated home free of extra project instructions and tools. Grok receives
the search query, returns a summary, and X Reader keeps it only when it cites
X post links. Your Grok CLI plan and usage limits apply.

## Credits

The post reader is a TypeScript port of the `x-thread` OpenCode plugin from
[nyanshiba/harness-bonsai](https://github.com/nyanshiba/harness-bonsai)
(MIT), with the article support its Python port added in
[nyanshiba/muse-tan](https://github.com/nyanshiba/muse-tan) (MIT).

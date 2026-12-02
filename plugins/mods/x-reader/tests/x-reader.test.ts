import { expect, test } from "claude-code/testing";

const SEARCH = "mcp__x-reader__search_x";

const READ = "mcp__x-reader__read_x_post";

const BOOKMARKS = "mcp__x-reader__search_x_bookmarks";

const POST = "https://x.com/jack/status/20";

const HOME = "/work/grok-home";

function reply(name: string, input: string, output: string) {
  const stdout = [
    { type: "text", data: "Preamble before hosted fetch." },
    {
      type: "tool_call_update",
      status: "completed",
      rawOutput: { name, input },
    },
    { type: "text", data: output.slice(0, 12) },
    { type: "text", data: output.slice(12) },
    { type: "end", stopReason: "end_turn" },
  ]
    .map((message) => JSON.stringify(message))
    .join("\n");

  return {
    value: {
      exitCode: 0,
      stdout,
      stderr: "",
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  };
}

test("registers both tools and tells users how to sign in when setup is missing", async ($, on) => {
  const tools: string[] = [];
  on("session.start", async (_$, event) => ({ cwd: event.cwd }));
  on("tool.register", async (_$, event) => {
    tools.push(event.name);

    return { value: { tool: event.name } };
  });
  on("env.get", async () => ({ value: undefined }));

  await $.session.start({
    cwd: "/work",
    surface: "terminal",
    isInteractive: true,
  });

  expect(tools).toEqual(["search_x", "read_x_post", "search_x_bookmarks"]);

  const outcome = await $.tool.call({ tool: SEARCH, query: "Ravn" });

  expect(outcome.deny).toContain('GROK_HOME="$HOME/.grok-x-reader"');
  expect(outcome.deny).toContain("grok login --device-auth");
  expect(outcome.deny).toContain("RAVN_X_READER_GROK_HOME");
});

test(
  "uses the OAuth CLI for search with isolated env and requires evidence of a hosted X call",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let name = "x_keyword_search";

    on("process.run", async (_$, event) => {
      expect(event.argv[0]).toBe("grok");
      expect(event.argv).toContain("--disable-web-search");
      expect(event.argv).toContain("--disallowed-tools");
      expect(event.argv).toContain("--reasoning-effort");
      expect(event.init?.cwd).toBe(HOME);
      expect(event.init?.timeoutMs).toBeLessThanOrEqual(90_000);
      expect(event.init?.timeoutMs).toBeGreaterThan(0);
      expect(event.init?.env?.GROK_HOME).toBe(HOME);
      expect(event.init?.env?.HOME).toBe(HOME);
      expect(event.init?.env?.USERPROFILE).toBe(HOME);
      expect(event.init?.env?.XAI_API_KEY).toBe("");
      expect(event.init?.env?.GROK_CLAUDE_SKILLS_ENABLED).toBe("false");
      expect(event.init?.env?.GROK_CURSOR_SKILLS_ENABLED).toBe("false");
      expect(event.argv.at(-1)).toContain("Ravn");

      return reply(name, "{}", `Fixture summary. ${POST}`);
    });

    const found = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(found.result).toContain("Grok-generated summary");
    expect(found.result).toContain(`Sources\n- ${POST}`);

    name = "web_search";
    const unverified = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(unverified.deny).toContain("did not return a sourced X result");
  },
);

test("returns the complete available rendition after the matching thread fetch", async ($, on) => {
  let reportedId = "20";

  let returnedUrl = POST;

  const body =
    "First line.\n\nSecond line with a link https://example.com/path 🎉";

  on("env.get", async (_$, event) => ({
    value: event.name === "RAVN_X_READER_GROK_HOME" ? HOME : undefined,
  }));

  on("process.run", async (_$, event) => {
    expect(event.argv).toContain("--json-schema");
    expect(event.argv.at(-1)).toContain("x_thread_fetch with post_id 20");
    expect(event.argv.at(-1)).not.toContain("tracking-example");

    return reply(
      "x_thread_fetch",
      JSON.stringify({ post_id: reportedId }),
      JSON.stringify({
        availability: "available",
        url: returnedUrl,
        text: body,
        author: "Jack (@jack)",
        publishedAt: "2006-03-21T20:50:14Z",
        mediaLinks: ["https://pbs.twimg.com/media/example.jpg"],
        quotedPost: "Comment on the cited post.",
        metrics: "1 like",
        threadContext: `Parent post at ${POST}`,
        limitations: "",
      }),
    );
  });

  const found = await $.tool.call({
    tool: READ,
    url: "https://twitter.com/i/web/status/20?s=tracking-example",
  });

  expect(found.result).toContain("Public X post rendered by Grok");
  expect(found.result).toContain(`Source: ${POST}`);
  expect(found.result).toContain("Author: Jack (@jack)");
  expect(found.result).toContain("Posted: 2006-03-21T20:50:14Z");
  expect(found.result).toContain(`## Post text\n\n${body}`);
  expect(found.result).toContain(
    "## Quoted post\n\nComment on the cited post.",
  );
  expect(found.result).toContain(
    "## Media\n\n- https://pbs.twimg.com/media/example.jpg",
  );
  expect(found.result).toContain("## Engagement\n\n1 like");
  expect(found.result).toContain("## Thread context");
  expect(found.result).not.toContain("Preamble before hosted fetch.");

  reportedId = "21";

  const wrongFetch = await $.tool.call({ tool: READ, url: POST });

  expect(wrongFetch.deny).toContain("did not return a sourced X result");

  reportedId = "20";
  returnedUrl = "https://x.com/jack/status/21";

  const wrongSource = await $.tool.call({ tool: READ, url: POST });

  expect(wrongSource.deny).toContain("did not return a sourced X result");
});

test(
  "labels partial results and refuses an unavailable post",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let availability = "partial";

    on("process.run", async () =>
      reply(
        "x_thread_fetch",
        '{"post_id":"20"}',
        JSON.stringify({
          availability,
          url: POST,
          text: "Start of a longer post",
          mediaLinks: ["javascript:alert(1)"],
          limitations: "The provider returned a shortened body.",
        }),
      ),
    );

    const partial = await $.tool.call({ tool: READ, url: POST });

    expect(partial.result).toContain(
      "Public X post rendered by Grok (partial)",
    );
    expect(partial.result).toContain("Author: Unavailable");
    expect(partial.result).toContain(
      "## Limitations\n\nThe provider returned a shortened body.",
    );
    expect(partial.result).not.toContain("javascript:");

    availability = "unavailable";

    const unavailable = await $.tool.call({ tool: READ, url: POST });

    expect(unavailable.deny).toContain(
      "Grok did not return this public X post.",
    );
  },
);

test(
  "rejects a non-X URL before invoking Grok",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let requests = 0;
    on("process.run", async () => {
      requests++;

      return reply("x_thread_fetch", "{}", POST);
    });

    const outcome = await $.tool.call({
      tool: READ,
      url: "https://example.org/jack/status/20",
    });

    expect(outcome.deny).toContain("Supply a public HTTPS");
    expect(requests).toBe(0);
  },
);

test(
  "reports distinct messages for timeout, not signed in, and Grok errors",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let mode:
      | "timeout"
      | "unsigned"
      | "grok-error"
      | "stderr-error"
      | "enoent" = "timeout";

    on("process.run", async () => {
      if (mode === "timeout") {
        return { deny: "Command timed out after 120000ms" };
      }

      if (mode === "enoent") {
        return { deny: "spawn grok ENOENT" };
      }

      if (mode === "unsigned") {
        return {
          value: {
            exitCode: 1,
            stdout: JSON.stringify({
              type: "error",
              message:
                "Not signed in. Run `grok login` to authenticate (or `grok login --device-code` if no browser is available).",
            }),
            stderr:
              "Error: Not signed in. Run `grok login` to authenticate (or `grok login --device-code` if no browser is available).",
            isStdoutTruncated: false,
            isStderrTruncated: false,
          },
        };
      }

      if (mode === "grok-error") {
        return {
          value: {
            exitCode: 1,
            stdout: JSON.stringify({
              type: "error",
              message: "Rate limit exceeded for your plan.",
            }),
            stderr: "",
            isStdoutTruncated: false,
            isStderrTruncated: false,
          },
        };
      }

      return {
        value: {
          exitCode: 1,
          stdout: "",
          stderr: "Error: TLS handshake failed",
          isStdoutTruncated: false,
          isStderrTruncated: false,
        },
      };
    });

    const readTimeout = await $.tool.call({ tool: READ, url: POST });
    expect(readTimeout.deny).toContain("timed out after 120s");
    expect(readTimeout.deny).toContain("reading this X post");

    const searchTimeout = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(searchTimeout.deny).toContain("timed out after 90s");
    expect(searchTimeout.deny).toContain("searching X");

    mode = "unsigned";
    const unsigned = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(unsigned.deny).toContain("not signed in");
    expect(unsigned.deny).toContain("Not signed in.");
    expect(unsigned.deny).toContain(
      `GROK_HOME="${HOME}" grok login --device-auth`,
    );

    mode = "grok-error";
    const grokError = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(grokError.deny).toContain("Rate limit exceeded for your plan.");

    mode = "stderr-error";
    const stderrError = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(stderrError.deny).toContain("TLS handshake failed");

    mode = "enoent";
    const missing = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(missing.deny).toContain("installed and on PATH");
  },
);

test("defaults to ~/.grok-x-reader when signed in and rejects unsigned empty auth.json", async ($, on) => {
  let authBody = JSON.stringify({ access_token: "tok" });

  on("env.get", async (_$, event) => ({
    value: event.name === "HOME" ? "/Users/tester" : undefined,
  }));
  on("fs.exists", async (_$, event) => ({
    value: event.path === "/Users/tester/.grok-x-reader/auth.json",
  }));
  on("fs.read", async () => ({ value: authBody }));
  on("process.run", async (_$, event) => {
    expect(event.init?.cwd).toBe("/Users/tester/.grok-x-reader");
    expect(event.init?.env?.GROK_HOME).toBe("/Users/tester/.grok-x-reader");

    return reply("x_keyword_search", "{}", `Summary. ${POST}`);
  });

  const ok = await $.tool.call({ tool: SEARCH, query: "Ravn" });
  expect(ok.result).toContain("Grok-generated summary");

  authBody = "{}";
  const unsigned = await $.tool.call({ tool: SEARCH, query: "Ravn" });
  expect(unsigned.deny).toContain("grok login --device-auth");
});

test(
  "reports setup status from /x-reader-check",
  { options: { grok_home: HOME } },
  async ($, on) => {
    const toasts: string[] = [];
    let stdout = "You are logged in with grok.com.\n";

    on("ui.toast", async (_$, event) => {
      toasts.push(event.text);

      return { value: undefined };
    });
    on("process.run", async (_$, event) => {
      expect(event.argv).toEqual(["grok", "--no-auto-update", "models"]);

      return {
        value: {
          exitCode: 0,
          stdout,
          stderr: "",
          isStdoutTruncated: false,
          isStderrTruncated: false,
        },
      };
    });

    await $.command.run({ command: "x-reader-check", args: "" });
    expect(toasts.at(-1)).toContain(`X Reader is ready (${HOME}).`);

    stdout = "You are using XAI_API_KEY.\n";
    await $.command.run({ command: "x-reader-check", args: "" });
    expect(toasts.at(-1)).toContain("not signed in");
    expect(toasts.at(-1)).toContain(
      `GROK_HOME="${HOME}" grok login --device-auth`,
    );
  },
);

test(
  "retries once when a post read ends without calling x_thread_fetch",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let attempts = 0;

    on("process.run", async () => {
      attempts++;

      if (attempts === 1) {
        return {
          value: {
            exitCode: 0,
            stdout: [
              { type: "text", data: '{"availability":"unavailable"}' },
              { type: "end", stopReason: "end_turn" },
            ]
              .map((m) => JSON.stringify(m))
              .join("\n"),
            stderr: "",
            isStdoutTruncated: false,
            isStderrTruncated: false,
          },
        };
      }

      return reply(
        "x_thread_fetch",
        '{"post_id":"20"}',
        JSON.stringify({
          availability: "available",
          url: POST,
          text: "Recovered on retry.",
          author: "Jack (@jack)",
          publishedAt: "2006-03-21T20:50:14Z",
          mediaLinks: [],
          quotedPost: "",
          metrics: "",
          threadContext: "",
          limitations: "",
        }),
      );
    });

    const outcome = await $.tool.call({ tool: READ, url: POST });
    expect(attempts).toBe(2);
    expect(outcome.result).toContain("Recovered on retry.");
  },
);

test("searches local X bookmarks via ft list and validates filters", async ($, on) => {
  const calls: string[][] = [];

  on("process.run", async (_$, event) => {
    calls.push([...event.argv]);

    return {
      value: {
        exitCode: 0,
        stdout: JSON.stringify([
          {
            id: "20",
            url: POST,
            authorName: "Jack",
            authorHandle: "jack",
            postedAt: "2006-03-21T20:50:14Z",
            text: "just setting up my twttr",
            folderNames: ["History"],
            quotedTweet: { text: "Quoted context." },
            links: ["https://example.com/ok", "javascript:alert(1)"],
            articleTitle: "Origin Story",
          },
        ]),
        stderr: "",
        isStdoutTruncated: false,
        isStderrTruncated: false,
      },
    };
  });

  const found = await $.tool.call({
    tool: BOOKMARKS,
    query: "twttr",
    author: "@jack",
    folder: "History",
    after: "2006-01-01",
    before: "2007-01-01",
    limit: 100,
  });

  expect(calls).toEqual([
    [
      "ft",
      "list",
      "--json",
      "--limit",
      "50",
      "--query",
      "twttr",
      "--author",
      "jack",
      "--folder",
      "History",
      "--after",
      "2006-01-01",
      "--before",
      "2007-01-01",
    ],
  ]);
  expect(found.result).toContain("Local X bookmarks (1 result)");
  expect(found.result).toContain("Jack (@jack)");
  expect(found.result).toContain(`Source: ${POST}`);
  expect(found.result).toContain("Folders: History");
  expect(found.result).toContain("just setting up my twttr");
  expect(found.result).toContain("> Quoted: Quoted context.");
  expect(found.result).toContain("Article: Origin Story");
  expect(found.result).toContain("https://example.com/ok");
  expect(found.result).not.toContain("javascript:");

  const badAuthor = await $.tool.call({
    tool: BOOKMARKS,
    author: "not a handle!",
  });

  expect(badAuthor.deny).toContain("valid X handle");

  const badDate = await $.tool.call({ tool: BOOKMARKS, after: "2006/01/01" });
  expect(badDate.deny).toContain("YYYY-MM-DD");
  expect(calls.length).toBe(1);
});

test("returns setup hint when ft CLI is missing or has no bookmarks", async ($, on) => {
  let mode: "enoent" | "empty" = "enoent";

  on("process.run", async () => {
    if (mode === "enoent") {
      return { deny: "spawn ft ENOENT" };
    }

    return {
      value: {
        exitCode: 0,
        stdout: "[]",
        stderr: "",
        isStdoutTruncated: false,
        isStderrTruncated: false,
      },
    };
  });

  const missing = await $.tool.call({ tool: BOOKMARKS, query: "test" });
  expect(missing.deny).toContain("npm install -g fieldtheory");
  expect(missing.deny).toContain("ft sync --no-media");

  mode = "empty";
  const emptyUnfiltered = await $.tool.call({ tool: BOOKMARKS });
  expect(emptyUnfiltered.result).toContain("ft sync --no-media");

  const emptyFiltered = await $.tool.call({ tool: BOOKMARKS, query: "nope" });
  expect(emptyFiltered.result).toContain("No matching X bookmarks found");
});

test(
  "read_x_post uses local Field Theory bookmark cache before falling back to Grok",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let hitLocal = true;
    const programs: string[] = [];

    on("env.get", async (_$, event) => ({
      value: event.name === "HOME" ? "/Users/tester" : undefined,
    }));
    on("fs.exists", async (_$, event) => ({
      value: event.path === "/Users/tester/.fieldtheory/bookmarks/bookmarks.db",
    }));
    on("process.run", async (_$, event) => {
      programs.push(event.argv[0] ?? "");

      if (event.argv[0] === "ft") {
        if (hitLocal) {
          return {
            value: {
              exitCode: 0,
              stdout: JSON.stringify({
                id: "20",
                url: POST,
                authorName: "Jack",
                authorHandle: "jack",
                postedAt: "2006-03-21T20:50:14Z",
                text: "Cached locally from bookmarks.",
              }),
              stderr: "",
              isStdoutTruncated: false,
              isStderrTruncated: false,
            },
          };
        }

        return {
          value: {
            exitCode: 1,
            stdout: "",
            stderr: "Bookmark not found: 20",
            isStdoutTruncated: false,
            isStderrTruncated: false,
          },
        };
      }

      return reply(
        "x_thread_fetch",
        '{"post_id":"20"}',
        JSON.stringify({
          availability: "available",
          url: POST,
          text: "Fetched via Grok.",
          author: "Jack (@jack)",
          publishedAt: "2006-03-21T20:50:14Z",
          mediaLinks: [],
          quotedPost: "",
          metrics: "",
          threadContext: "",
          limitations: "",
        }),
      );
    });

    const cached = await $.tool.call({ tool: READ, url: POST });
    expect(cached.result).toContain(
      "Local X bookmark (cached by Field Theory)",
    );
    expect(cached.result).toContain("Cached locally from bookmarks.");
    expect(programs).toEqual(["ft"]);

    hitLocal = false;
    const fallback = await $.tool.call({ tool: READ, url: POST });
    expect(fallback.result).toContain("Fetched via Grok.");
    expect(programs).toEqual(["ft", "ft", "grok"]);
  },
);

test(
  "includes synced bookmark count in /x-reader-check when local cache exists",
  { options: { grok_home: HOME } },
  async ($, on) => {
    const toasts: string[] = [];

    on("env.get", async (_$, event) => ({
      value: event.name === "HOME" ? "/Users/tester" : undefined,
    }));
    on("fs.exists", async (_$, event) => ({
      value: event.path === "/Users/tester/.fieldtheory/bookmarks/bookmarks.db",
    }));
    on("ui.toast", async (_$, event) => {
      toasts.push(event.text);

      return { value: undefined };
    });
    on("process.run", async (_$, event) => {
      if (event.argv[0] === "ft") {
        return {
          value: {
            exitCode: 0,
            stdout: JSON.stringify({ bookmarks: { bookmarkCount: 42 } }),
            stderr: "",
            isStdoutTruncated: false,
            isStderrTruncated: false,
          },
        };
      }

      return {
        value: {
          exitCode: 0,
          stdout: "You are logged in with grok.com.\n",
          stderr: "",
          isStdoutTruncated: false,
          isStderrTruncated: false,
        },
      };
    });

    await $.command.run({ command: "x-reader-check", args: "" });
    expect(toasts.at(-1)).toContain(`X Reader is ready (${HOME}).`);
    expect(toasts.at(-1)).toContain("Local bookmarks: 42 synced.");
  },
);

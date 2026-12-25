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

const CHECK = {
  command: "x-reader-check",
  args: "",
  origin: { kind: "composer" as const },
  presentation: { layout: "main" as const, isFullscreen: false, columns: 80 },
};

const SYNDICATION = "https://cdn.syndication.twimg.com/tweet-result";

function response(status: number, text: string, type = "application/json") {
  return {
    value: {
      status,
      ok: status >= 200 && status < 300,
      headers: { "content-type": type },
      text,
    },
  };
}

// The post as X's public embed endpoint returns it, trimmed to used fields.
const JACK = JSON.stringify({
  __typename: "Tweet",
  id_str: "20",
  text: "just setting up my twttr https://t.co/abc",
  created_at: "2006-03-21T20:50:14.000Z",
  favorite_count: 300000,
  conversation_count: 12,
  user: { screen_name: "jack", name: "jack" },
  entities: {
    urls: [{ url: "https://t.co/abc", expanded_url: "https://example.com/a" }],
  },
  mediaDetails: [
    { type: "photo", media_url_https: "https://pbs.twimg.com/media/a.jpg" },
    { type: "photo", media_url_https: "javascript:alert(1)" },
  ],
});

test("registers search_x only when a signed-in Grok home exists", async ($, on) => {
  const tools: string[] = [];
  let signedIn = false;

  on("session.start", async (_$, event) => ({ cwd: event.cwd }));
  on("tool.register", async (_$, event) => {
    tools.push(event.name);

    return { value: { tool: event.name } };
  });
  on("env.get", async (_$, event) => ({
    value:
      signedIn && event.name === "RAVN_X_READER_GROK_HOME" ? HOME : undefined,
  }));

  const start = {
    cwd: "/work",
    surface: "terminal",
    isInteractive: true,
  } as const;

  await $.session.start(start);
  expect(tools).toEqual(["read_x_post", "search_x_bookmarks"]);

  tools.length = 0;
  signedIn = true;
  await $.session.start(start);
  expect(tools).toEqual(["search_x", "read_x_post", "search_x_bookmarks"]);
});

test("search without a Grok home tells users how to sign in", async ($, on) => {
  on("env.get", async () => ({ value: undefined }));

  const outcome = await $.tool.call({ tool: SEARCH, query: "Ravn" });

  expect(outcome.deny).toContain('GROK_HOME="$HOME/.grok-x-reader"');
  expect(outcome.deny).toContain("grok login --device-auth");
});

test("reads a public post without Grok or a login", async ($, on) => {
  const requested: string[] = [];
  const programs: string[] = [];

  on("env.get", async () => ({ value: undefined }));
  on("clock.now", async () => ({ value: 0 }));
  on("process.run", async (_$, event) => {
    programs.push(event.argv[0] ?? "");

    return { deny: "unexpected process" };
  });
  on("http.fetch", async (_$, event) => {
    requested.push(event.url);

    if (event.url.startsWith(`${SYNDICATION}?id=20&`))
      return response(200, JACK);

    if (event.url === "https://x.com/jack/status/20") {
      return response(
        200,
        '<script>{\\"rest_id\\":\\"20\\"}</script>',
        "text/html",
      );
    }

    return response(404, "{}");
  });

  const found = await $.tool.call({
    tool: READ,
    url: "https://twitter.com/i/web/status/20?s=tracking-example",
  });

  expect(found.result).toContain(`Source: ${POST}`);
  expect(found.result).toContain(
    "just setting up my twttr https://example.com/a",
  );
  expect(found.result).toContain("https://pbs.twimg.com/media/a.jpg");
  expect(found.result).not.toContain("javascript:");
  expect(found.result).not.toContain("tracking-example");
  expect(programs).toEqual([]);
  expect(requested.every((url) => !url.includes("tracking-example"))).toBe(
    true,
  );
});

test("reads the post from FxTwitter when X refuses", async ($, on) => {
  const requested: string[] = [];

  on("env.get", async () => ({ value: undefined }));
  on("clock.now", async () => ({ value: 0 }));
  on("http.fetch", async (_$, event) => {
    requested.push(event.url);

    if (!event.url.startsWith("https://api.fxtwitter.com/")) {
      return response(403, "");
    }

    return response(
      200,
      JSON.stringify({
        status: {
          type: "status",
          id: "20",
          text: "just setting up my twttr",
          author: { screen_name: "jack", name: "jack" },
        },
        thread: [],
        replies: [],
      }),
    );
  });

  const found = await $.tool.call({
    tool: READ,
    url: "https://twitter.com/i/web/status/20?s=tracking-example",
  });

  expect(found.result).toContain("just setting up my twttr");
  expect(found.result).toContain("api.fxtwitter.com");
  expect(requested.at(-1)).toBe("https://api.fxtwitter.com/2/conversation/20");
});

test("rejects a non-X URL before any request", async ($, on) => {
  let requests = 0;

  on("http.fetch", async () => {
    requests++;

    return response(200, JACK);
  });

  const outcome = await $.tool.call({
    tool: READ,
    url: "https://example.org/jack/status/20",
  });

  expect(outcome.deny).toContain("Supply a public HTTPS");
  expect(requests).toBe(0);
});

test("falls back to the local bookmark when the public post is unavailable", async ($, on) => {
  let bookmarked = true;

  on("env.get", async (_$, event) => ({
    value: event.name === "HOME" ? "/Users/tester" : undefined,
  }));
  on("fs.exists", async (_$, event) => ({
    value: event.path === "/Users/tester/.fieldtheory/bookmarks/bookmarks.db",
  }));
  on("clock.now", async () => ({ value: 0 }));
  on("http.fetch", async () => response(404, "{}"));
  on("process.run", async (_$, event) => {
    expect(event.argv).toEqual(["ft", "show", "20", "--json"]);

    return {
      value: {
        exitCode: bookmarked ? 0 : 1,
        stdout: bookmarked
          ? JSON.stringify({
              id: "20",
              url: POST,
              authorHandle: "jack",
              text: "Cached locally from bookmarks.",
            })
          : "",
        stderr: bookmarked ? "" : "Bookmark not found: 20",
        isStdoutTruncated: false,
        isStderrTruncated: false,
      },
    };
  });

  const cached = await $.tool.call({ tool: READ, url: POST });
  expect(cached.result).toContain("Cached locally from bookmarks.");

  bookmarked = false;
  const missing = await $.tool.call({ tool: READ, url: POST });
  expect(missing.deny).toContain("unavailable");
});

test("/x-reader-check reports search as off without a Grok home", async ($, on) => {
  const toasts: string[] = [];

  on("env.get", async () => ({ value: undefined }));
  on("ui.toast", async (_$, event) => {
    toasts.push(event.text);

    return { value: undefined };
  });

  await $.command.run(CHECK);
  expect(toasts.at(-1)).toContain("X search is off");
  expect(toasts.at(-1)).toContain("grok login --device-auth");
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

test(
  "reports distinct search messages for timeout, not signed in, and Grok errors",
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

    await $.command.run(CHECK);
    expect(toasts.at(-1)).toContain(`X search is ready (${HOME}).`);

    stdout = "You are using XAI_API_KEY.\n";
    await $.command.run(CHECK);
    expect(toasts.at(-1)).toContain("not signed in");
    expect(toasts.at(-1)).toContain(
      `GROK_HOME="${HOME}" grok login --device-auth`,
    );
  },
);

test(
  "retries a search once when Grok ends without calling an X tool",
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
              { type: "text", data: "No X tool was called." },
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

      return reply("x_keyword_search", "{}", `Recovered on retry. ${POST}`);
    });

    const outcome = await $.tool.call({ tool: SEARCH, query: "Ravn" });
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

    await $.command.run(CHECK);
    expect(toasts.at(-1)).toContain(`X search is ready (${HOME}).`);
    expect(toasts.at(-1)).toContain("Local bookmarks: 42 synced.");
  },
);

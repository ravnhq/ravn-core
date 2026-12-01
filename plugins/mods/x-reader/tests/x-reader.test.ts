import { expect, test } from "claude-code/testing";

const SEARCH = "mcp__x-reader__search_x";

const READ = "mcp__x-reader__read_x_post";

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

  expect(tools).toEqual(["search_x", "read_x_post"]);

  const outcome = await $.tool.call({ tool: SEARCH, query: "Ravn" });

  expect(outcome.deny).toContain("grok login");
  expect(outcome.deny).toContain("RAVN_X_READER_GROK_HOME");
});

test(
  "uses the OAuth CLI for search and requires evidence of a hosted X call",
  { options: { grok_home: HOME } },
  async ($, on) => {
    let name = "x_keyword_search";

    on("process.run", async (_$, event) => {
      expect(event.argv[0]).toBe("grok");
      expect(event.init?.cwd).toBe(HOME);
      expect(event.init?.env?.GROK_HOME).toBe(HOME);
      expect(event.init?.env?.XAI_API_KEY).toBe("");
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

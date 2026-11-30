import { expect, test } from "claude-code/testing";

const SEARCH = "mcp__x-reader__search_x";

const READ = "mcp__x-reader__read_x_post";

const POST = "https://x.com/jack/status/20";

const HOME = "/work/grok-home";

function reply(name: string, input: string, url: string) {
  const stdout = [
    {
      type: "tool_call_update",
      status: "completed",
      rawOutput: { name, input },
    },
    { type: "text", data: "Fixture summary. " },
    { type: "text", data: url },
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

      return reply(name, "{}", POST);
    });

    const found = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(found.result).toContain("Grok-generated summary");
    expect(found.result).toContain(`Sources\n- ${POST}`);

    name = "web_search";
    const unverified = await $.tool.call({ tool: SEARCH, query: "Ravn" });
    expect(unverified.deny).toContain("did not return a sourced X result");
  },
);

test("reads a post only when the thread fetch matches the requested ID", async ($, on) => {
  let reportedId = "20";
  on("env.get", async (_$, event) => ({
    value: event.name === "RAVN_X_READER_GROK_HOME" ? HOME : undefined,
  }));

  on("process.run", async (_$, event) => {
    expect(event.argv.at(-1)).toContain("x_thread_fetch with post_id 20");
    expect(event.argv.at(-1)).not.toContain("tracking-example");

    return reply(
      "x_thread_fetch",
      JSON.stringify({ post_id: reportedId }),
      POST,
    );
  });

  const found = await $.tool.call({
    tool: READ,
    url: "https://twitter.com/i/web/status/20?s=tracking-example",
  });

  expect(found.result).toContain(`Sources\n- ${POST}`);

  reportedId = "21";
  const unverified = await $.tool.call({ tool: READ, url: POST });
  expect(unverified.deny).toContain("did not return a sourced X result");
});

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

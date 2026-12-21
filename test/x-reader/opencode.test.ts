import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";

test("OpenCode loads the package entry and calls the native X tools", () => {
  const output = execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import plugin from "x-reader";
    const tools = new Map();
    await plugin.setup({
      tool: { transform: register => register({add: tool => tools.set(tool.name, tool)}) },
    });
    const reader = tools.get("read_x_post");
    const context = {signal: new AbortController().signal};
    globalThis.fetch = async url => url.includes("syndication")
      ? Response.json({id_str:"20",text:"OpenCode post",user:{screen_name:"ada",name:"Ada"}})
      : new Response("", {status:404});
    const result = await reader.execute({url:"https://x.com/ada/status/20"}, context);
    console.log(JSON.stringify({names:[...tools.keys()].sort(),required:reader.input.required,content:result.content}));
  `,
    ],
    {
      cwd: join(import.meta.dirname, "../../plugins/agent/x-reader"),
      encoding: "utf8",
    },
  );

  const result = JSON.parse(output);
  assert.deepEqual(result.names, [
    "read_x_post",
    "search_x",
    "search_x_bookmarks",
  ]);
  assert.deepEqual(result.required, ["url"]);
  assert.match(result.content, /OpenCode post/);
});

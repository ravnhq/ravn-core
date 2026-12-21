import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const cli = join(
  import.meta.dirname,
  "../../plugins/agent/x-reader/skills/x-reader/scripts/cli.ts",
);

function run(home: string, tool: string, input: string) {
  return spawnSync(process.execPath, [cli, tool], {
    encoding: "utf8",
    input,
    env: { HOME: home, PATH: home },
  });
}

test("X Reader rejects unknown filters instead of listing private bookmarks", () => {
  const result = run(tmpdir(), "search_x_bookmarks", '{"handle":"someone"}');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
});

test("X Reader passes bookmark filters as literal arguments and renders saved posts", {
  skip: process.platform === "win32",
}, (t) => {
  const home = mkdtempSync(join(tmpdir(), "reader-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const query = "a $(echo b) ' c";
  writeFileSync(
    join(home, "ft"),
    `#!${process.execPath}
const args=process.argv.slice(2);
if (JSON.stringify(args)!==JSON.stringify(["list","--json","--limit","50","--query",${JSON.stringify(query)},"--author","ada"])) process.exit(2);
console.log(JSON.stringify([{id:"123",text:"saved text"}]));
`,
    { mode: 0o755 },
  );

  const result = run(
    home,
    "search_x_bookmarks",
    JSON.stringify({ query, limit: 100, author: "@ada" }),
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /saved text/);
  assert.match(result.stdout, /status\/123/);
});

test("X Reader reads a public post through the Node fetch adapter", (t) => {
  const home = mkdtempSync(join(tmpdir(), "reader-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const preload = join(home, "fetch.mjs");
  writeFileSync(
    preload,
    `globalThis.fetch=async url => url.includes('syndication')
    ? Response.json({id_str:"20",text:"test post",user:{screen_name:"ada",name:"Ada"}})
    : new Response("",{status:404});`,
  );

  const result = spawnSync(
    process.execPath,
    ["--import", preload, cli, "read_x_post"],
    {
      encoding: "utf8",
      input: '{"url":"https://x.com/ada/status/20"}',
      env: { HOME: home },
    },
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /test post/);
});

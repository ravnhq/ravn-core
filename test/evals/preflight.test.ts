import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("invalid eval plans stop before credentials or output creation", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "eval-preflight-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(import.meta.dirname, "../..");

  for (const name of ["evals", "scripts"]) {
    cpSync(join(repo, name), join(dir, name), {
      recursive: true,
      filter: (src) =>
        !["private", "results"].some((d) => src === join(repo, "evals", d)),
    });
  }

  const output = join(dir, "results");

  const run = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [join(dir, "evals/run.ts"), "--results", output, ...args],
      {
        encoding: "utf8",
        env: { HOME: dir, CLAUDE_CODE_OAUTH_TOKEN: "test" },
      },
    );

  for (const args of [
    ["--jobs", "0"],
    ["--jobs", "9"],
    ["--repeat", "2foo"],
    ["--repeat", "0"],
    ["--repeat"],
    ["--repeat", "1", "--repeat=2"],
    ["--codex-descriptions=true"],
    ["--codex-descriptions", "--codex-descriptions"],
    ["--codex-descriptions", "--runners", "claude-code/claude-sonnet-5-5"],
    ["--runners", "codex/gpt-6-luna,codex/gpt-6-luna"],
    ["--arms", ".*"],
    ["--arms", "current,current"],
  ]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(args[0].split("=")[0]), result.stderr);
  }

  const missing = run();
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /eval:fetch/);
  assert.ok(!existsSync(output));
  mkdirSync(output);
  const evidence = join(output, "evidence");
  writeFileSync(evidence, "preserve me");
  const occupied = run("--smoke");
  assert.equal(occupied.status, 1);
  assert.match(occupied.stderr, /--results/);
  assert.equal(readFileSync(evidence, "utf8"), "preserve me");
});

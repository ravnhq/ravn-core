import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";

const runScript = join(import.meta.dirname, "..", "..", "evals", "run.ts");

const run = (args: string[], env: NodeJS.ProcessEnv = process.env) =>
  spawnSync(process.execPath, [runScript, ...args], {
    encoding: "utf8",
    timeout: 30_000,
    env,
  });

test("--name=value options are read like --name value", () => {
  const result = run(["--runners=no-such-runner"]);

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unknown --runners value\(s\): no-such-runner/);
});

test("--smoke rejects --skills instead of ignoring it", () => {
  const result = run(["--smoke", "--skills", "why"]);

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /--skills does not apply to --smoke/);
});

test("skill evals fail fast when isolated grader lacks CLAUDE_CODE_OAUTH_TOKEN", () => {
  const env = { ...process.env };

  delete env.CLAUDE_CODE_OAUTH_TOKEN;
  delete env.RAVN_EVALS_GRADER_ROUTE;

  const result = run(["--skills", "why", "--runners", "codex/gpt-6-luna"], env);

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /CLAUDE_CODE_OAUTH_TOKEN is unset/);
  assert.match(result.stderr, /RAVN_EVALS_GRADER_ROUTE=openrouter/);
});

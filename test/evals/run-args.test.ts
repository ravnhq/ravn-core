import assert from "node:assert/strict";
import { existsSync } from "node:fs";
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

test("the default smoke plan names the five subjects without logging in", {
  skip: !existsSync(join(import.meta.dirname, "../../evals/private/.git")),
}, () => {
  const result = run(["--smoke", "--plan-only", "--repeat", "2"], {
    PATH: process.env.PATH,
  });

  assert.equal(result.status, 0, result.stderr);
  const plan = JSON.parse(result.stdout);
  assert.deepEqual(
    plan.groups.map((g: { runner: string }) => g.runner).sort(),
    [
      "claude-code/claude-fable-5-2",
      "claude-code/claude-opus-5-5",
      "codex/gpt-6-luna",
      "codex/gpt-6-sol",
      "codex/gpt-6.3-astra",
    ],
  );
  assert.equal(plan.baseline, null);

  for (const group of plan.groups) {
    assert.equal(new Set(group.files).size, 2);
    assert.equal(group.cases.length, 3);
  }
});

test("invalid adaptive budgets and competing trial controls fail before login", () => {
  for (const args of [
    ["--max-repeat", "1", "--repeat", "2"],
    ["--max-repeat", "2", "--arms", "current"],
    ["--max-concurrency=2"],
    ["-j2"],
    ["--env-path", "test"],
  ]) {
    const result = run([...args, "--plan-only", "--product"], {
      PATH: process.env.PATH,
    });

    assert.equal(result.status, 1);
    assert.match(result.stderr, /--max-repeat|Unsupported option/);
  }
});

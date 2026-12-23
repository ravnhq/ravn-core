import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { extensionHook } from "../../evals/hooks.ts";
import { arms, provider, runnerName, runners } from "../../evals/skill-eval.ts";

test("each trial starts with only its runner's seed and keeps grader state separate", (t) => {
  const root = mkdtempSync(join(tmpdir(), "trial-homes-"));
  const previous = process.env;

  t.after(() => {
    process.env = previous;
    rmSync(root, { recursive: true, force: true });
  });

  const seed = join(root, "seed");
  const home = join(root, "job");
  const pristine = join(root, "pristine");
  const grader = join(home, ".codex-grader");

  process.env = {
    ...previous,
    OPENROUTER_API_KEY: "example",
    RAVN_EVALS_HOME: home,
    RAVN_EVALS_SEED: seed,
    RAVN_EVALS_PRISTINE: pristine,
    RAVN_EVALS_WORKSPACES: join(root, "workspaces"),
  };

  mkdirSync(pristine);
  mkdirSync(grader, { recursive: true });
  writeFileSync(join(grader, "marker"), "preserve");

  for (const folder of [".codex", ".codex-openrouter", "pi"]) {
    mkdirSync(join(seed, folder), { recursive: true });
    writeFileSync(join(seed, folder, "marker"), "original");
  }

  for (const runner of runners) {
    process.env.RAVN_EVALS_RUNNER = runnerName(runner);

    const homes = arms.map((arm) => {
      const config = provider("sample", arm, runner).config;

      if (config.cli_env) {
        const name = runner.model.startsWith("openrouter/")
          ? ".codex-openrouter"
          : ".codex";

        assert.equal(
          config.cli_env.CODEX_HOME,
          join(config.cli_env.HOME, name),
        );

        return config.cli_env.HOME;
      }

      if (config.env) {
        assert.equal(
          config.env.CLAUDE_CONFIG_DIR,
          join(config.env.HOME, ".claude"),
        );

        return config.env.HOME;
      }

      return config.home;
    });

    assert.equal(new Set(homes).size, arms.length);

    const profiles = [".bash_profile", ".zprofile"];

    const folders =
      runner.harness === "claude-code"
        ? []
        : runner.harness === "pi"
          ? ["pi"]
          : runner.model.startsWith("openrouter/")
            ? [".codex-openrouter"]
            : [".codex"];

    for (let trial = 0; trial < 2; trial++) {
      extensionHook("beforeEach", {});

      for (const path of homes) {
        assert.deepEqual(
          readdirSync(path).sort(),
          [...profiles, ...folders].sort(),
        );
        writeFileSync(join(path, "prior-case"), "discard");

        for (const folder of folders) {
          const marker = join(path, folder, "marker");
          assert.equal(readFileSync(marker, "utf8"), "original");
          writeFileSync(marker, "changed");
          assert.equal(
            readFileSync(join(seed, folder, "marker"), "utf8"),
            "original",
          );
        }
      }

      assert.equal(readFileSync(join(grader, "marker"), "utf8"), "preserve");
    }

    extensionHook("afterEach", {});
    assert.ok(homes.every((path) => existsSync(join(path, "prior-case"))));
  }
});

test("a login shell in a trial home finds the node running the evals", (t) => {
  const root = mkdtempSync(join(tmpdir(), "trial-homes-"));
  const previous = process.env;

  t.after(() => {
    process.env = previous;
    rmSync(root, { recursive: true, force: true });
  });

  const [runner] = runners.filter(({ harness }) => harness === "claude-code");

  assert.ok(runner);

  process.env = {
    ...previous,
    OPENROUTER_API_KEY: "example",
    RAVN_EVALS_HOME: join(root, "job"),
    RAVN_EVALS_SEED: join(root, "seed"),
    RAVN_EVALS_PRISTINE: join(root, "pristine"),
    RAVN_EVALS_WORKSPACES: join(root, "workspaces"),
    RAVN_EVALS_RUNNER: runnerName(runner),
  };

  mkdirSync(join(root, "pristine"));
  extensionHook("beforeEach", {});

  const found = execFileSync("bash", ["-lc", "command -v node"], {
    encoding: "utf8",
    env: {
      HOME: provider("sample", "current", runner).config.env?.HOME,
      PATH: "/usr/bin:/bin",
    },
  });

  assert.equal(found.trim(), join(dirname(process.execPath), "node"));
});

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  exportPluginsAt,
  pluginSkillDirs,
} from "../../evals/workspace-repo.ts";

test("only a valid revision without plugins gives an empty baseline", (t) => {
  const repo = mkdtempSync(join(tmpdir(), "baseline-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));

  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo });
  git("init", "-q");
  git("config", "user.name", "Eval");
  git("config", "user.email", "eval@example.com");
  git("commit", "--no-gpg-sign", "--allow-empty", "-m", "Initial");
  const plugin = join(repo, "plugins", "sample");
  mkdirSync(join(plugin, "skills"), { recursive: true });
  writeFileSync(join(plugin, "plugin.json"), "{}");
  writeFileSync(join(plugin, "skills", "example.md"), "Example");
  git("add", "plugins");
  git("commit", "--no-gpg-sign", "-m", "Add plugin");

  assert.throws(() => exportPluginsAt(repo, "missing", join(repo, "bad")));
  const old = exportPluginsAt(repo, "HEAD^", join(repo, "old"));
  assert.deepEqual(pluginSkillDirs(old), []);
  const baseline = exportPluginsAt(repo, "HEAD", join(repo, "baseline"));
  assert.deepEqual(pluginSkillDirs(baseline), [
    join(baseline, "sample", "skills"),
  ]);
});

test("pluginSkillDirs returns only agent plugin skills", (t) => {
  const pluginsDir = mkdtempSync(join(tmpdir(), "plugins-"));

  t.after(() => rmSync(pluginsDir, { recursive: true, force: true }));

  mkdirSync(join(pluginsDir, "agent-plugin", "skills"), { recursive: true });

  writeFileSync(join(pluginsDir, "agent-plugin", "plugin.json"), "{}");

  mkdirSync(join(pluginsDir, "apps-plugin", ".claude-plugin"), {
    recursive: true,
  });

  mkdirSync(join(pluginsDir, "apps-plugin", "skills"));

  writeFileSync(
    join(pluginsDir, "apps-plugin", ".claude-plugin", "plugin.json"),
    "{}",
  );

  writeFileSync(join(pluginsDir, ".DS_Store"), "");

  assert.deepEqual(pluginSkillDirs(pluginsDir), [
    join(pluginsDir, "agent-plugin", "skills"),
  ]);
});

test("pluginSkillDirs finds agent plugins inside tier folders", (t) => {
  const pluginsDir = mkdtempSync(join(tmpdir(), "plugins-"));

  t.after(() => rmSync(pluginsDir, { recursive: true, force: true }));

  mkdirSync(join(pluginsDir, "agent", "agent-plugin", "skills"), {
    recursive: true,
  });

  writeFileSync(join(pluginsDir, "agent", "agent-plugin", "plugin.json"), "{}");

  writeFileSync(join(pluginsDir, "agent", "AGENTS.md"), "");

  mkdirSync(join(pluginsDir, "apps", "apps-plugin", ".claude-plugin"), {
    recursive: true,
  });

  writeFileSync(
    join(pluginsDir, "apps", "apps-plugin", ".claude-plugin", "plugin.json"),
    "{}",
  );

  assert.deepEqual(pluginSkillDirs(pluginsDir), [
    join(pluginsDir, "agent", "agent-plugin", "skills"),
  ]);
});

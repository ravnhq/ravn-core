import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { changedArtifactPaths } from "../../evals/changed-artifact-paths.ts";
import {
  exportPluginsAt,
  installedManifest,
  installSkills,
  pluginSkillDirs,
} from "../../evals/workspace-repo.ts";

test("installed files keep the tree clean but edits remain observable", (t) => {
  const root = mkdtempSync(join(tmpdir(), "installed-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, "repo");
  execFileSync("git", ["init", "-q", repo]);

  const sources = ["one", "two"].map((name) => {
    const plugin = join(root, name);
    const skills = join(plugin, "skills");
    mkdirSync(join(skills, name, "references"), { recursive: true });
    mkdirSync(join(plugin, "agents"));
    writeFileSync(join(plugin, "agents", `${name}.md`), "review");
    writeFileSync(join(skills, name, "SKILL.md"), "instructions");
    writeFileSync(join(skills, name, "references", "[x].md"), "rules");

    return skills;
  });

  installSkills(repo, sources);

  const status = () =>
    execFileSync("git", ["status", "--porcelain", "-uall"], {
      cwd: repo,
      encoding: "utf8",
    });

  assert.equal(status(), "");
  assert.deepEqual(changedArtifactPaths(repo), []);

  const skill = ".agents/skills/one/SKILL.md";
  const ref = ".claude/skills/two/references/[x].md";
  const agent = ".claude/agents/one.md";

  assert.equal(readFileSync(join(repo, skill), "utf8"), "instructions");
  writeFileSync(join(repo, skill), "changed");
  rmSync(join(repo, agent));
  rmSync(join(repo, ref));
  mkdirSync(join(repo, ref));

  const extra = ".claude/skills/two/references/x.md";

  writeFileSync(join(repo, extra), "unrelated");
  assert.equal(status(), `?? ${extra}\n`);
  assert.deepEqual(
    changedArtifactPaths(repo).sort(),
    [agent, extra, ref, skill].sort(),
  );

  if (process.platform !== "win32") {
    const tool = ".agents/skills/two/SKILL.md";
    chmodSync(join(repo, tool), 0o755);
    assert.ok(changedArtifactPaths(repo).includes(tool));
  }
});

test("a lost inventory cannot turn a managed trial into a clean control", (t) => {
  for (const sources of [
    [],
    [join(import.meta.dirname, "../../evals/smoke/skills")],
  ]) {
    const dir = mkdtempSync(join(tmpdir(), "inventory-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    execFileSync("git", ["init", "-q", dir]);
    assert.deepEqual(changedArtifactPaths(dir), []);
    installSkills(dir, sources);
    assert.deepEqual(changedArtifactPaths(dir), []);
    rmSync(join(dir, installedManifest));
    assert.throws(() => changedArtifactPaths(dir), { code: "ENOENT" });
  }
});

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

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { agentPluginDirs } from "../scripts/plugins.ts";

// Eval cases and fixtures derive from private Ravn code, so they live in a
// private repo that `pnpm eval:fetch` clones here.
export const privateDir = join(import.meta.dirname, "private");

export const fixturesDir = join(privateDir, "fixtures");

const pluginsPath = "plugins";

export const fixtureNames = existsSync(fixturesDir)
  ? readdirSync(fixturesDir)
      .filter((name) => name.endsWith(".git"))
      .map((name) => basename(name, ".git"))
  : [];

export const missingFixtures =
  fixtureNames.length === 0 &&
  "eval configs NOT checked: private evals are not fetched; run pnpm eval:fetch, then pnpm check";

function git(args: string[], cwd: string) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });

  if (result.error) throw result.error;

  if (result.status !== 0) {
    throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  }

  return result.stdout;
}

export function createWorkspaceRepo(workspaceDir: string, fixture: string) {
  git(
    ["clone", "-q", join(fixturesDir, `${fixture}.git`), workspaceDir],
    fixturesDir,
  );

  git(["remote", "remove", "origin"], workspaceDir);
  git(["config", "user.name", "Ravn Eval"], workspaceDir);
  git(["config", "user.email", "noreply@example.com"], workspaceDir);
}

export function applyEdits(
  workspaceDir: string,
  edits: { path: string; find: string; replace: string }[],
) {
  for (const edit of edits) {
    const file = join(workspaceDir, edit.path);

    const content = readFileSync(file, "utf8");

    if (!content.includes(edit.find)) {
      throw new Error(
        `${edit.path} does not contain ${JSON.stringify(edit.find)}`,
      );
    }

    writeFileSync(file, content.replace(edit.find, edit.replace));
  }
}

export function pluginSkillDirs(pluginsDir: string): string[] {
  return agentPluginDirs(pluginsDir)
    .map((dir) => join(dir, "skills"))
    .filter((dir) => existsSync(dir));
}

// Skills go where Claude Code and Codex read project skills. A plugin's
// agents, beside its skills, become Claude Code project agents; Codex reads no
// agents from a plugin, so its skills spawn fresh subagents instead.
export function installSkills(workspaceDir: string, skillDirs: string[]) {
  const installed = new Set<string>();

  function install(source: string, destination: string) {
    cpSync(source, join(workspaceDir, destination), { recursive: true });

    for (const file of readdirSync(source, {
      recursive: true,
      withFileTypes: true,
    })) {
      if (file.isDirectory()) continue;
      const path = relative(source, join(file.parentPath, file.name));
      installed.add(join(destination, path).split(sep).join("/"));
    }
  }

  for (const harnessDir of [".claude", ".agents"]) {
    const destination = join(harnessDir, "skills");
    mkdirSync(join(workspaceDir, destination), { recursive: true });

    for (const skillDir of skillDirs) install(skillDir, destination);
  }

  for (const skillDir of skillDirs) {
    const agentsDir = join(dirname(skillDir), "agents");

    if (existsSync(agentsDir)) install(agentsDir, ".claude/agents");
  }

  recordInstalledFiles(workspaceDir, installed);
}

export const installedManifest = ".git/ravn-installed-files.json";

export function hashInstalledFile(file: string) {
  const mode = lstatSync(file).mode & 0o100;

  return createHash("sha256")
    .update(String(mode))
    .update(readFileSync(file))
    .digest("hex");
}

// Installation must leave a clean tree for workflows that check git status.
// Ignore only the supplied files. Keep detecting edits and deletions ourselves.
function recordInstalledFiles(workspace: string, paths: Set<string>) {
  const hashes: Record<string, string> = {};
  const patterns = [`# ${installedManifest}`];

  for (const path of paths) {
    hashes[path] = hashInstalledFile(join(workspace, path));
    patterns.push("/" + path.replace(/[\\*?[\] ]/g, "\\$&"));
  }

  appendFileSync(
    join(workspace, ".git/info/exclude"),
    "\n" + patterns.join("\n") + "\n",
  );
  writeFileSync(join(workspace, installedManifest), JSON.stringify(hashes));
}

export function exportPluginsAt(
  repoDir: string,
  ref: string,
  exportDir: string,
): string {
  const commit = git(
    ["rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`],
    repoDir,
  ).trim();

  mkdirSync(exportDir, { recursive: true });

  if (!git(["ls-tree", commit, "--", pluginsPath], repoDir)) {
    console.warn(
      `No ${pluginsPath}/ at ${ref}; the baseline arm runs without skills.`,
    );

    return join(exportDir, pluginsPath);
  }

  const archive = spawnSync(
    "git",
    ["archive", "--format=tar", commit, pluginsPath],
    {
      cwd: repoDir,
      maxBuffer: 1 << 30,
    },
  );

  if (archive.error) throw archive.error;

  if (archive.status !== 0) {
    throw new Error(`git archive failed: ${archive.stderr.toString().trim()}`);
  }

  const extract = spawnSync("tar", ["-x", "-C", exportDir], {
    input: archive.stdout,
  });

  if (extract.status !== 0) {
    throw new Error(`tar failed: ${extract.stderr.toString().trim()}`);
  }

  return join(exportDir, pluginsPath);
}

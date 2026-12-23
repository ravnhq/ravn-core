import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { hashInstalledFile, installedManifest } from "./workspace-repo.ts";

const installedFilesSchema = z.record(z.string(), z.string());

export function changedArtifactPaths(workspace: string): string[] {
  const records = execFileSync(
    "git",
    ["status", "--porcelain=v1", "-z", "--untracked-files=all"],
    { cwd: workspace, encoding: "utf8" },
  ).split("\0");

  const paths: string[] = [];

  for (let index = 0; index < records.length; index += 1) {
    const record = records[index];

    if (!record) continue;
    paths.push(record.slice(3));
    const status = record.slice(0, 2);

    if (status.includes("R") || status.includes("C")) index += 1;
  }

  return [...new Set([...paths, ...changedInstalledFiles(workspace)])];
}

// Synthetic product workspaces contain only installed files under these roots.
// In other fixtures, Git handles additions alongside existing project files.
export function changedInstalledFiles(workspace: string, includeNew = false) {
  const path = join(workspace, installedManifest);

  // Standalone Git fixtures can call changedArtifactPaths without installing.
  // A managed trial always has a manifest, even on the without-skill arm.
  if (!includeNew && !existsSync(path)) {
    const exclude = join(workspace, ".git/info/exclude");

    if (
      !existsSync(exclude) ||
      !readFileSync(exclude, "utf8").includes(`# ${installedManifest}`)
    )
      return [];
  }

  const expected = new Map(
    Object.entries(
      installedFilesSchema.parse(JSON.parse(readFileSync(path, "utf8"))),
    ),
  );

  const changed: string[] = [];

  function check(relative: string) {
    const file = join(workspace, relative);
    const stat = lstatSync(file, { throwIfNoEntry: false });

    if (stat?.isDirectory()) {
      for (const child of readdirSync(file)) check(relative + "/" + child);

      return;
    }

    const hash = expected.get(relative);

    if (hash !== undefined) {
      expected.delete(relative);

      if (!stat?.isFile() || hashInstalledFile(file) !== hash)
        changed.push(relative);
    } else if (stat && includeNew) changed.push(relative);
  }

  check(".agents");
  check(".claude");

  return [...changed, ...expected.keys()];
}

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const VERSION = "1.37.0";

// GitHub release archive digest and the digest of stla inside it.
const releases = new Map([
  [
    "linux-arm64",
    {
      name: "stla-linux-arm64.tar.gz",
      archive:
        "1c9d495a094d0bf04eb3c13b59bbaf98b8a26dcfc3139ea796011c10187aea19",
      binary:
        "a9bda9fe79588c0f5ad5a887a8ab11faa65abd93d013b5939ea8ce631056ca1c",
    },
  ],
  [
    "linux-x64",
    {
      name: "stla-linux-x86_64.tar.gz",
      archive:
        "6dfbd57ed75ec8ca6d66978a7cf36c9b1531a06af4d3379bc27c2df0b5b28326",
      binary:
        "fb05e800500e573c900d0da70699359905e5a16b9238f57b459573c026b113be",
    },
  ],
  [
    "darwin-arm64",
    {
      name: "stla-macos-arm64.tar.gz",
      archive:
        "63c6ea7e0f2b49bccdca02c903098c643b0daaca8db3f6efaefd510ddf6c0757",
      binary:
        "b48bc8d528202f08e8cc34bdb4789615ab1ff1cc7332ce7ab692584f65bb1702",
    },
  ],
  [
    "darwin-x64",
    {
      name: "stla-macos-x86_64.tar.gz",
      archive:
        "461721876df42a58d5d75041ebcadfe43c4aff3f024ab178a392921bb3198bd9",
      binary:
        "6ddf7f596ae5a90419c76e18e07a222a55bcae0a82975982c15e00eb279f8efe",
    },
  ],
  [
    "win32-x64",
    {
      name: "stla-windows-x86_64.zip",
      archive:
        "736b4875894116ec27f4dde634fe6eb6418de6f3ea2fd797f3d2affe283c5bb2",
      binary:
        "3d725ad4e7f94450a2ea9040fda8e904764d61ce904249a0679d880aab0794b5",
    },
  ],
]);

function cacheDir(env: NodeJS.ProcessEnv, platform: NodeJS.Platform) {
  const home = os.homedir();

  if (platform === "win32")
    return path.join(
      env.LOCALAPPDATA ?? path.join(home, "AppData", "Local"),
      "ravn-core",
      "Cache",
      "statechart",
    );

  if (platform === "darwin")
    return path.join(home, "Library", "Caches", "ravn-core", "statechart");

  return path.join(
    env.XDG_CACHE_HOME ?? path.join(home, ".cache"),
    "ravn-core",
    "statechart",
  );
}

const sha256 = (data: Uint8Array) =>
  createHash("sha256").update(data).digest("hex");

export async function findStla(env: NodeJS.ProcessEnv) {
  if (env.STLA) return path.resolve(env.STLA);

  const target = process.platform + "-" + process.arch;
  const release = releases.get(target);

  if (!release)
    throw new Error(
      "No pinned sTLA+ build for " +
        target +
        ". Set STLA to a local executable.",
    );

  const cache = cacheDir(env, process.platform);
  const exe = process.platform === "win32" ? "stla.exe" : "stla";
  const file = path.resolve(cache, VERSION + "-" + target + "-" + exe);

  if (fs.existsSync(file) && sha256(fs.readFileSync(file)) === release.binary)
    return file;

  const url =
    "https://github.com/vjeux/stlaplus/releases/download/v" +
    VERSION +
    "/" +
    release.name;

  fs.mkdirSync(cache, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(cache, "install-"));

  try {
    const response = await fetch(url);

    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = new Uint8Array(await response.arrayBuffer());

    if (sha256(data) !== release.archive)
      throw new Error("Archive SHA-256 mismatch");

    fs.writeFileSync(path.join(tmp, release.name), data);
    execFileSync("tar", ["-xf", release.name, "stla/" + exe], {
      cwd: tmp,
      windowsHide: true,
    });
    const binary = path.join(tmp, "stla", exe);

    if (sha256(fs.readFileSync(binary)) !== release.binary)
      throw new Error("Executable SHA-256 mismatch");
    fs.chmodSync(binary, 0o755);
    fs.renameSync(binary, file);

    return file;
  } catch (error) {
    throw new Error(
      "Cannot install sTLA+ from " +
        url +
        ": " +
        (error instanceof Error ? error.message : String(error)) +
        ". Set STLA to a local executable.",
      { cause: error },
    );
  } finally {
    fs.rmSync(tmp, { force: true, recursive: true });
  }
}

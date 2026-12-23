import { spawnSync } from "node:child_process";
import { basename, dirname, join } from "node:path";
import { pluginDirs } from "./plugins.ts";

const repoDir = join(import.meta.dirname, "..");

const pluginsDir = join(repoDir, "plugins");

const plugins = pluginDirs(pluginsDir);

// Agent plugins can also supply hooks. Only mods run Claude's mod tests.
const mods = plugins.filter((dir) => basename(dirname(dir)) === "mods");

const steps = [
  { label: "marketplace", args: ["plugin", "validate", repoDir] },
  ...plugins.map((dir) => ({
    label: `validate ${basename(dir)}`,
    args: ["plugin", "validate", dir],
  })),
  ...mods.map((dir) => ({
    label: `test ${basename(dir)}`,
    args: ["plugin", "test", dir],
  })),
];

const failures = steps.filter(({ label, args }) => {
  console.log(`== ${label}`);

  return spawnSync("claude", args, { stdio: "inherit" }).status !== 0;
});

for (const { label } of failures) {
  console.error(`FAIL ${label}`);
}

process.exitCode = failures.length === 0 ? 0 : 1;

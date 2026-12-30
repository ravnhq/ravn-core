import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { scratch } from "./scratch.ts";

export const here = path.dirname(fileURLToPath(import.meta.url));

export const corpus = path.join(here, "corpus");

export const read = (file: string) => fs.readFileSync(file, "utf8");

export function run(
  dir: string,
  {
    args = [],
    view = path.join(dir, "view.mjs"),
    java = path.join(here, "java.ts"),
    command = [
      process.execPath,
      path.join(
        here,
        "../../../plugins/agent/ravn-core/skills/statechart/scripts/statechart.ts",
      ),
    ],
    env = {},
    timeout,
  }: {
    args?: string[];
    view?: string;
    java?: string;
    command?: string[];
    env?: NodeJS.ProcessEnv;
    timeout?: number;
  } = {},
) {
  const tmp = scratch("statechart-cli-");
  const out = path.join(tmp, "out");
  const log = path.join(tmp, "configs.log");
  const name = path.basename(dir);
  const [file, ...entry] = command;

  const r = spawnSync(
    file,
    [
      ...entry,
      path.join(dir, `${name}.tla`),
      ...(fs.existsSync(view) ? ["--view", view] : []),
      "--out",
      out,
      ...args,
    ],
    {
      encoding: "utf8",
      timeout,
      // SIGTERM leaves spawnSync waiting on a child that cannot handle it.
      killSignal: "SIGKILL",
      env: {
        ...process.env,
        JAVA: java,
        TLA2TOOLS: path.join(here, "java.ts"),
        STATECHART_REPLAY: dir,
        STATECHART_LOG: log,
        ...env,
      },
    },
  );

  const configs: { [name: string]: string } = {};

  if (fs.existsSync(log))
    for (const c of read(log).split(/^## /m))
      if (c) configs[c.slice(0, c.indexOf("\n"))] = c;
  const files = fs.existsSync(out) ? fs.readdirSync(out).sort() : [];

  return {
    ...r,
    out,
    files,
    configs,
    report: files.includes("report.md")
      ? read(path.join(out, "report.md"))
      : "",
  };
}

export function copyCase(name: string, edit: (dir: string) => void = () => {}) {
  const dir = path.join(scratch("statechart-case-"), name);

  fs.cpSync(path.join(corpus, name), dir, { recursive: true });
  edit(dir);

  return dir;
}

export const writeView = (body: string) => {
  const view = path.join(scratch("statechart-view-"), "view.mjs");

  fs.writeFileSync(view, body);

  return view;
};

export async function assertGone(pid: number) {
  for (let i = 0; ; i++) {
    let code: string | undefined;

    try {
      process.kill(pid, 0);
    } catch (error) {
      code =
        error instanceof Error && "code" in error
          ? String(error.code)
          : undefined;

      // macOS gives EPERM for a process group of only zombies, until they are reaped.
      if (code !== "EPERM") {
        assert.equal(code, "ESRCH");

        return;
      }
    }

    assert.ok(
      i < 250,
      `Process ${pid} ${code ? "exited, but it was not reaped" : "is still running"}.`,
    );
    await sleep(20);
  }
}

export async function assertEmpty(dir: string) {
  for (let i = 0; i < 250 && fs.readdirSync(dir).length; i++) await sleep(20);
  assert.deepEqual(fs.readdirSync(dir), []);
}

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { type TestContext, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import {
  assertEmpty,
  assertGone,
  copyCase,
  corpus,
  here,
  read,
  run,
  writeView,
} from "./command.ts";
import { scratch } from "./scratch.ts";

// The command is killed when its test ends, so that no failure or timeout in
// between leaves it keeping the test runner alive.
function startCommand(
  t: TestContext,
  dir: string,
  parent: string,
  {
    java = path.join(here, "java.ts"),
    tmpdir = scratch("statechart-tmpdir-"),
  }: { java?: string; tmpdir?: string } = {},
) {
  const name = path.basename(dir);
  const view = path.join(dir, "view.mjs");

  const child = spawn(
    process.execPath,
    [
      path.join(
        here,
        "../../../plugins/agent/ravn-core/skills/statechart/scripts/statechart.ts",
      ),
      path.join(dir, `${name}.tla`),
      ...(fs.existsSync(view) ? ["--view", view] : []),
      "--out",
      path.join(parent, "out"),
    ],
    {
      env: {
        ...process.env,
        JAVA: java,
        TLA2TOOLS: path.join(here, "java.ts"),
        STATECHART_REPLAY: dir,
        TMPDIR: tmpdir,
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  t.after(() => child.kill("SIGKILL"));

  return child;
}

async function signalWhile<
  T extends { dir: string; reached: (parent: string) => boolean },
>(
  t: TestContext,
  signal: NodeJS.Signals,
  setup: (fakes: string) => T & { java?: string },
) {
  const fakes = scratch("statechart-fakes-");
  const parent = scratch("statechart-parent-");
  const tmpdir = scratch("statechart-tmpdir-");
  const phase = setup(fakes);

  const child = startCommand(t, phase.dir, parent, {
    java: phase.java,
    tmpdir,
  });

  let stderr = "";
  child.stderr.on("data", (chunk: Buffer) => (stderr += chunk));
  const closed = once(child, "close");
  const end = Date.now() + 60_000;

  while (!phase.reached(parent))
    assert.ok(Date.now() < end, "The command did not reach the phase.");
  child.kill(signal);
  const [status] = await closed;
  assert.equal(status, 128 + os.constants.signals[signal]);
  assert.deepEqual(fs.readdirSync(parent), []);
  assert.deepEqual(fs.readdirSync(tmpdir), []);

  return phase;
}

function gridCase(n: number) {
  const dir = path.join(scratch("statechart-case-"), "Grid");

  fs.cpSync(path.join(here, "grid"), dir, { recursive: true });

  for (const run of ["ChartRun.out", "verdict-1.out"])
    fs.copyFileSync(path.join(corpus, "Login", run), path.join(dir, run));
  const id = (x: number, y: number) => String(1_000_000 + x * n + y);
  const lines = ["strict digraph DiskGraph {"];

  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      lines.push(
        `${id(x, y)} [label="/\\\\ x = ${x}\\n/\\\\ y = ${y}"${x + y ? "" : ",style = filled"}]`,
      );

      if (x + 1 < n)
        lines.push(`${id(x, y)} -> ${id(x + 1, y)} [label="IncX"];`);

      if (y + 1 < n)
        lines.push(`${id(x, y)} -> ${id(x, y + 1)} [label="IncY"];`);
    }

  lines.push("}");
  fs.writeFileSync(path.join(dir, "graph.dot"), lines.join("\n"));

  return dir;
}

function sleepyJava(fakes: string) {
  const java = path.join(fakes, "java.mjs");
  const pidFile = path.join(fakes, "java.pid");
  fs.writeFileSync(
    java,
    `#!/usr/bin/env node\nimport fs from "node:fs";\n` +
      `process.on("SIGTERM", () => {});\n` +
      `fs.writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));\n` +
      `setTimeout(() => {}, 60_000);\n`,
    { mode: 0o755 },
  );

  return { java, pidFile };
}

// When a busy macOS is slow to reap, the check's group holds only zombies as the
// command ends it. This java leaves one there: a perl process outside the group
// starts a child inside it and never reaps it.
test("a check whose process group still holds a zombie succeeds", {
  skip: process.platform === "win32" && "Windows has no process groups",
}, (t) => {
  const fakes = scratch("statechart-fakes-");
  const java = path.join(fakes, "java.mjs");
  const holderFile = path.join(fakes, "holder.pid");

  const holder =
    `my $group = getpgrp(0); setpgrp(0, 0);` +
    `if (!fork) { setpgrp(0, $group); exit }` +
    `select(undef, undef, undef, 0.2);` +
    `open(my $f, ">", ${JSON.stringify(`${holderFile}.new`)}); print $f $$; close $f;` +
    `rename(${JSON.stringify(`${holderFile}.new`)}, ${JSON.stringify(holderFile)});` +
    `sleep 60;`;

  fs.writeFileSync(
    java,
    `#!/usr/bin/env node\n` +
      `import { spawn } from "node:child_process";\n` +
      `import fs from "node:fs";\n` +
      `import { setTimeout as sleep } from "node:timers/promises";\n` +
      `const holderFile = ${JSON.stringify(holderFile)};\n` +
      `if (!fs.existsSync(holderFile)) {\n` +
      `  spawn("perl", ["-e", ${JSON.stringify(holder)}], { stdio: "ignore" }).unref();\n` +
      `  while (!fs.existsSync(holderFile)) await sleep(20);\n` +
      `}\n` +
      `await import(${JSON.stringify(pathToFileURL(path.join(here, "java.ts")).href)});\n`,
    { mode: 0o755 },
  );

  t.after(() => process.kill(Number(read(holderFile)), "SIGKILL"));

  const r = run(path.join(corpus, "DieHard"), { java });
  assert.equal(r.stderr, "");
  assert.equal(r.status, 1);
  assert.ok(r.files.includes("report.md"));
});

test("a SIGKILL of the command stops TLC, removes the temporary folder, and writes nothing", {
  timeout: 30_000,
}, async (t) => {
  const fakes = scratch("statechart-fakes-");
  const parent = scratch("statechart-parent-");
  const tmpdir = scratch("statechart-tmpdir-");
  const { java, pidFile } = sleepyJava(fakes);

  const child = startCommand(t, path.join(corpus, "DieHard"), parent, {
    java,
    tmpdir,
  });

  const exited = once(child, "exit");

  while (!fs.existsSync(pidFile) || !read(pidFile))
    await sleep(20, undefined, { signal: t.signal });
  child.kill("SIGKILL");
  await exited;
  await assertGone(Number(read(pidFile)));
  await assertEmpty(parent);
  await assertEmpty(tmpdir);
});

test("a SIGKILL of the command while the view draws the chart leaves no folder behind", {
  timeout: 30_000,
}, async (t) => {
  const fakes = scratch("statechart-fakes-");
  const parent = scratch("statechart-parent-");
  const tmpdir = scratch("statechart-tmpdir-");
  const drawing = path.join(fakes, "drawing");
  const release = path.join(fakes, "release");

  const dir = copyCase("Login", (d) =>
    fs.writeFileSync(
      path.join(d, "view.mjs"),
      `import fs from "node:fs";\n` +
        `export const state = (v) => {\n` +
        `  if (!fs.existsSync(${JSON.stringify(drawing)})) {\n` +
        `    fs.writeFileSync(${JSON.stringify(drawing)}, String(process.pid));\n` +
        `    for (const end = Date.now() + 20_000; Date.now() < end && !fs.existsSync(${JSON.stringify(release)}); );\n` +
        `  }\n` +
        `  return JSON.stringify(v);\n` +
        `};\n`,
    ),
  );

  const child = startCommand(t, dir, parent, { tmpdir });
  const exited = once(child, "exit");

  while (!fs.existsSync(drawing) || !read(drawing))
    await sleep(20, undefined, { signal: t.signal });
  child.kill("SIGKILL");
  await exited;
  fs.writeFileSync(release, "");
  await assertGone(-Number(read(drawing)));
  await assertEmpty(parent);
  await assertEmpty(tmpdir);
});

test("a check killed by a signal stops the command with exit 2, and it writes nothing", {
  timeout: 30_000,
}, async (t) => {
  const fakes = scratch("statechart-fakes-");
  const parent = scratch("statechart-parent-");
  const { java, pidFile } = sleepyJava(fakes);
  const child = startCommand(t, path.join(corpus, "DieHard"), parent, { java });

  let stderr = "";
  child.stderr.on("data", (chunk: Buffer) => (stderr += chunk));
  const closed = once(child, "close");

  while (!fs.existsSync(pidFile) || !read(pidFile))
    await sleep(20, undefined, { signal: t.signal });

  const ps = spawnSync("ps", ["-o", "ppid=", "-p", read(pidFile)], {
    encoding: "utf8",
  });

  process.kill(Number(ps.stdout), "SIGKILL");
  const [status] = await closed;
  assert.equal(status, 2);
  assert.deepEqual(fs.readdirSync(parent), []);
});

for (const signal of ["SIGINT", "SIGTERM"] satisfies NodeJS.Signals[]) {
  test(`${signal} stops TLC, removes the temporary folder, and writes nothing`, {
    timeout: 30_000,
  }, async (t) => {
    const { pidFile } = await signalWhile(t, signal, (fakes) => {
      const fake = sleepyJava(fakes);

      return {
        dir: path.join(corpus, "DieHard"),
        ...fake,
        reached: () => fs.existsSync(fake.pidFile) && read(fake.pidFile) !== "",
      };
    });

    await assertGone(Number(read(pidFile)));
  });

  test(
    `${signal} while the view draws the chart stops the command, and it writes nothing`,
    { timeout: 60_000 },
    (t) =>
      signalWhile(t, signal, (fakes) => {
        const drawing = path.join(fakes, "drawing");

        const dir = copyCase("Login", (d) =>
          fs.writeFileSync(
            path.join(d, "view.mjs"),
            `import fs from "node:fs";\n` +
              `export const state = (v) => {\n` +
              `  if (!fs.existsSync(${JSON.stringify(drawing)})) {\n` +
              `    fs.writeFileSync(${JSON.stringify(drawing)}, "");\n` +
              `    for (const end = Date.now() + 30_000; Date.now() < end; );\n` +
              `  }\n` +
              `  return JSON.stringify(v);\n` +
              `};\n`,
          ),
        );

        return { dir, reached: () => fs.existsSync(drawing) };
      }).then(() => undefined),
  );

  test(
    `${signal} while the command writes its files stops it, and it writes nothing`,
    { timeout: 60_000 },
    (t) =>
      signalWhile(t, signal, () => ({
        dir: gridCase(150),
        reached: (parent) => {
          for (const f of fs.readdirSync(parent, {
            recursive: true,
            encoding: "utf8",
          }))
            if (
              path.basename(f) === "chart.mmd" &&
              fs.statSync(path.join(parent, f), { throwIfNoEntry: false })?.size
            )
              return true;

          return false;
        },
      })).then(() => undefined),
  );
}

for (const signal of ["SIGINT", "SIGTERM"] satisfies NodeJS.Signals[]) {
  test(`${signal} while the command reads TLC's last output stops the check and writes nothing`, () => {
    const tmp = scratch("statechart-late-");
    const java = path.join(tmp, "java.mjs");
    const tmpdir = path.join(tmp, "tmpdir");
    fs.mkdirSync(tmpdir);

    const sendWhileRead = `const fs = require("node:fs");
const [dot, pid, signal, graph] = process.argv.slice(1);
const deadline = setTimeout(() => process.exit(1), 30_000);
fs.open(dot, "w", (error, fd) => {
  if (error) throw error;
  clearTimeout(deadline);
  process.kill(Number(pid), signal);
  fs.writeSync(fd, fs.readFileSync(graph));
  fs.closeSync(fd);
});`;

    fs.writeFileSync(
      java,
      `#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
const args = process.argv.slice(2);
if (args[0] === "-version") {
  process.stderr.write('openjdk version "21"\\n');
  process.exit(0);
}
const dot = args[args.indexOf("-dump") + 2] + ".dot";
spawnSync("mkfifo", [dot]);
const command = spawnSync("ps", ["-o", "ppid=", "-p", String(process.ppid)], { encoding: "utf8" }).stdout.trim();
spawn(process.execPath, ["-e", ${JSON.stringify(sendWhileRead)}, dot, command, ${JSON.stringify(signal)}, ${JSON.stringify(path.join(corpus, "Login", "graph.dot"))}], { detached: true, stdio: "ignore" }).unref();
`,
      { mode: 0o755 },
    );

    const r = run(path.join(corpus, "Login"), {
      java,
      env: { TMPDIR: tmpdir },
    });

    assert.equal(r.status, 128 + os.constants.signals[signal]);
    assert.deepEqual(fs.readdirSync(tmpdir), []);
    assert.equal(fs.existsSync(r.out), false);
  });
}

test("a view that ends the check while TLC runs stops TLC, and the command exits 2 and writes nothing", async () => {
  const { java, pidFile } = sleepyJava(scratch("statechart-fakes-"));

  const r = run(path.join(corpus, "Login"), {
    java,
    view: writeView(
      'import fs from "node:fs";\n' +
        `setInterval(() => fs.existsSync(${JSON.stringify(pidFile)}) && fs.readFileSync(${JSON.stringify(pidFile)}).length && process.exit(1), 20);\n` +
        "export const state = (v) => JSON.stringify(v);\n",
    ),
  });

  assert.equal(r.status, 2);
  assert.deepEqual(r.files, []);
  await assertGone(Number(read(pidFile)));
});

// A report that is larger than the pipe, so the command cannot finish writing it
// until the test reads stdout.
async function startWithPausedReader(t: TestContext) {
  const parent = scratch("statechart-parent-");

  const dir = copyCase("FirstRule", (d) =>
    fs.writeFileSync(
      path.join(d, "view.mjs"),
      'export const state = (v) => "L".repeat(1 << 20) + v.x;\n',
    ),
  );

  const child = startCommand(t, dir, parent);
  child.stdout.pause();
  const end = Date.now() + 60_000;

  while (!fs.existsSync(path.join(parent, "out", "report.md"))) {
    assert.ok(Date.now() < end, "The command wrote no report.");
    await sleep(20);
  }

  return { child, report: path.join(parent, "out", "report.md") };
}

for (const signal of ["SIGINT", "SIGTERM"] satisfies NodeJS.Signals[]) {
  test(`${signal} ends the command while a paused reader holds up its report`, {
    timeout: 90_000,
  }, async (t) => {
    const { child } = await startWithPausedReader(t);
    const exited = once(child, "exit");
    child.kill(signal);

    const [, by] = await Promise.race([
      exited,
      sleep(20_000, [null, "nothing: it still runs"], { ref: false }),
    ]);

    assert.equal(by, signal);
  });
}

test("a slow reader gets the whole report", { timeout: 90_000 }, async (t) => {
  const { child, report } = await startWithPausedReader(t);
  const closed = once(child, "close");
  await sleep(500);
  let stdout = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => (stdout += chunk));
  child.stdout.resume();
  const [status] = await closed;
  assert.equal(status, 1);
  assert.ok(stdout.startsWith(`${read(report)}\nWrote `));
});

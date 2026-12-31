import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { plainText } from "../../../plugins/agent/ravn-core/skills/statechart/scripts/backends/plain-text.ts";
import { readMessages } from "../../../plugins/agent/ravn-core/skills/statechart/scripts/frontends/messages.ts";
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

test("a broken property is named in the report, and its TLC trace is in tlc-NAME.out", () => {
  const dir = path.join(corpus, "MediaPlayerProps");
  const r = run(dir);
  assert.equal(r.status, 1);

  for (const p of ["EventuallyPlays", "QuietWhenStopped"]) {
    assert.match(
      r.report,
      new RegExp(`^## ${p} breaks\n.*tlc-${p}\\.out`, "m"),
    );
    const out = read(path.join(r.out, `tlc-${p}.out`));
    const from: string[] = [];

    for (const name of Object.keys(r.configs)) {
      const tool =
        name.startsWith("verdict-") && read(path.join(dir, `${name}.out`));

      if (tool && out === `${[...plainText(readMessages(tool))].join("")}\n`)
        from.push(name);
    }

    assert.equal(from.length, 1, p);
    assert.match(r.configs[from[0]], new RegExp(`^PROPERTY ${p}$`, "m"));
    assert.match(out, /^TLC2 Version /);
    assert.doesNotMatch(out, /@!@!@/);
  }

  assert.match(
    read(path.join(r.out, "tlc-QuietWhenStopped.out")),
    /^State 2: <YouTurnItUp /m,
  );
  assert.match(
    r.report,
    /^## Rules that hold\n.*\bEventuallyStops\b.*\bStaysTyped\b/m,
  );
});

test("TLC checks the rules and draws the chart with VIEW and SYMMETRY, and the report says an arrow can lead to a representative", () => {
  const dir = copyCase("MediaPlayer", (d) =>
    fs.appendFileSync(
      path.join(d, "MediaPlayer.cfg"),
      "\nVIEW vars\nSYMMETRY Perms\n",
    ),
  );

  const r = run(dir);
  assert.equal(r.status, 1);
  const verdict = r.configs["verdict-1"];
  assert.match(verdict, /^PROPERTY EventuallyStops$/m);

  for (const config of [verdict, r.configs.ChartRun]) {
    assert.match(config, /^VIEW vars$/m);
    assert.match(config, /^SYMMETRY Perms$/m);
  }

  assert.match(
    r.report,
    /^With VIEW and SYMMETRY, TLC keeps one representative for each group of states that it counts as the same\. An arrow can lead to the representative rather than to the state that the step reaches\.$/m,
  );
  assert.doesNotMatch(
    run(path.join(corpus, "MediaPlayer")).report,
    /representative/,
  );
});

const overBudget = (file: string) =>
  fs.writeFileSync(
    file,
    read(file).replace(/\b\d+( distinct states found)/g, "1234$1"),
  );

test("a check above the chart budget skips the drawing run and draws only the bug paths", () => {
  const dir = copyCase("FirstRule", (d) => {
    for (const f of fs.readdirSync(d))
      if (/^verdict-\d+\.out$/.test(f)) overBudget(path.join(d, f));
  });

  const r = run(dir);
  assert.equal(r.status, 1);
  assert.equal(r.configs.ChartRun, undefined);
  assert.ok(r.files.includes("chart.mmd"));
  assert.match(
    r.report,
    /^TLC reached more states than the chart budget of 500, so the chart draws only the bug paths: 4 states and 3 arrows\.$/m,
  );

  for (const rule of ["NotOne", "NotOneOrThree", "AlsoNotOne", "NoDeadlock"])
    assert.match(r.report, new RegExp(`^## ${rule} breaks$`, "m"));
});

test("a passing check above the chart budget writes no chart.mmd and gives the state count", () => {
  const dir = copyCase("Login", (d) =>
    overBudget(path.join(d, "verdict-1.out")),
  );

  const r = run(dir);
  assert.equal(r.status, 0);
  assert.equal(r.configs.ChartRun, undefined);
  assert.deepEqual(r.files, ["report.md", "tlc.out"]);
  assert.match(
    r.report,
    /^TLC reached 1,234 states, more than the chart budget of 500, so the command wrote no chart\.mmd\.$/m,
  );
  assert.match(r.report, /^## Rules that hold\nTypeOK, NoDeadlock$/m);
});

test("a property that INSTANCE actions break above the chart budget draws their qualified names and the loop", () => {
  const dir = copyCase("CounterInstance", (d) =>
    overBudget(path.join(d, "verdict-1.out")),
  );

  const r = run(dir);
  assert.equal(r.status, 1);
  assert.equal(r.configs.ChartRun, undefined);
  assert.match(
    r.report,
    /^1\. C!Up: 1\n2\. C!Up: 2\n3\. C!Back: 1\nThe run loops through "1" and "2" forever\.$/m,
  );
  assert.match(
    read(path.join(r.out, "chart.mmd")),
    /^  s\d+ --> s\d+: C!Back$/m,
  );
});

test("a drawing run that counts more states than the chart budget gives only the bug paths", () => {
  const dir = copyCase("FirstRule", (d) =>
    overBudget(path.join(d, "ChartRun.out")),
  );

  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(r.configs.ChartRun, /^CONSTRAINT ChartBudget$/m);
  assert.match(
    r.report,
    /^TLC reached more states than the chart budget of 500, so the chart draws only the bug paths: 4 states and 3 arrows\.$/m,
  );
});

test("a property with no temporal operator says TLC checked it only in the initial states", () => {
  const r = run(path.join(corpus, "Counter"));
  assert.equal(r.status, 0);
  assert.match(r.report, /^## Rules that hold\nLow, StaysSmall\n/m);
  assert.match(
    r.report,
    /^TLC checked Low only in the initial states, because it has no \[\], <>, or ~>\. List it as an INVARIANT to check every state\.$/m,
  );
  assert.doesNotMatch(r.report, /TLC checked StaysSmall/);
});

test("a property that the config replaces with a state predicate gets the initial-states note", () => {
  const dir = copyCase("Counter", (d) =>
    fs.writeFileSync(
      path.join(d, "Counter.cfg"),
      "SPECIFICATION Spec\nCONSTANT StaysSmall <- Low\nPROPERTY StaysSmall\nCHECK_DEADLOCK FALSE\n",
    ),
  );

  const r = run(dir);
  assert.equal(r.status, 0);
  assert.match(
    r.report,
    /^TLC checked StaysSmall only in the initial states, /m,
  );
});

test("a property that an extended module also defines as LOCAL takes the root definition's level", () => {
  const r = run(path.join(corpus, "Shadow"));
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.report, /TLC checked Shadow/);
  assert.match(r.report, /^TLC checked Shade only in the initial states, /m);
  assert.match(r.report, /^TLC checked Hold only in the initial states, /m);
});

test("a property from an extended module gets the initial-states note too", () => {
  const dir = copyCase("MediaPlayerProps", (d) => {
    fs.appendFileSync(
      path.join(d, "MediaPlayerProps.cfg"),
      "\nPROPERTY TypeOK\n",
    );
    fs.copyFileSync(
      path.join(d, "verdict-6.out"),
      path.join(d, "verdict-7.out"),
    );
  });

  const r = run(dir);
  assert.match(r.report, /^TLC checked TypeOK only in the initial states, /m);
  assert.doesNotMatch(r.report, /TLC checked (EventuallyStops|StaysTyped)/);
});

test("markup inside a SANY comment leaves the chart unchanged", () => {
  const dir = copyCase("Login", (d) => {
    const xml = path.join(d, "sany.out");
    fs.writeFileSync(
      xml,
      read(xml).replace(
        "</UserDefinedOpKind>",
        "<pre-comments><![CDATA[(* <<x, y>> <entry> *)]]></pre-comments>$&",
      ),
    );
  });

  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(
    read(path.join(r.out, "chart.mmd")),
    read(path.join(dir, "chart.mmd")),
  );
});

test("a spec that SANY cannot read stops the command with exit 2", () => {
  const dir = copyCase("MediaPlayer", (d) =>
    fs.writeFileSync(path.join(d, "sany.exit"), "150\n"),
  );

  const r = run(dir);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /MediaPlayer\.tla/);
  assert.deepEqual(r.files, []);
});

test("a first verdict run that TLC cannot finish stops the command with exit 2", () => {
  const dir = copyCase("Login", (d) =>
    fs.writeFileSync(path.join(d, "verdict-1.exit"), "150\n"),
  );

  const r = run(dir);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Login\.tla/);
  assert.deepEqual(r.files, []);
});

test("a later verdict run that TLC cannot finish keeps the exit and leaves its rules not checked", () => {
  const dir = copyCase("CounterJump", (d) =>
    fs.writeFileSync(path.join(d, "verdict-2.exit"), "150\n"),
  );

  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(r.report, /^## NotThree breaks$/m);
  assert.match(
    r.report,
    /^## Rules not checked\nNoDeadlock\nTLC stopped with exit 150 before it checked this rule:$/m,
  );
});

test("a drawing run that TLC cannot finish stops the command with exit 2", () => {
  const dir = copyCase("Login", (d) => {
    fs.rmSync(path.join(d, "graph.dot"));
    fs.writeFileSync(path.join(d, "ChartRun.exit"), "150\n");
  });

  const r = run(dir);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Login\.tla/);
});

test("an unavailable stla executable stops the command with exit 2, names it, and writes nothing", () => {
  const stla = path.join(scratch("statechart-no-stla-"), "stla");

  const r = run(path.join(corpus, "Login"), { stla });

  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes(stla), r.stderr);
  assert.equal(fs.existsSync(r.out), false);
});

const statechart = path.join(
  here,
  "../../../plugins/agent/ravn-core/skills/statechart/scripts/statechart.ts",
);

// This V8 flag and slow thread pool job make process.exit() deadlock in most runs
// (nodejs/node#54918). The timeout turns that hang into a failure.
test("the command ends when V8 wants a garbage collection as the check finishes", async () => {
  const worker = path.join(scratch("statechart-worker-"), "pid");
  const tmpdir = scratch("statechart-tmpdir-");

  const view = writeView(
    'import { pbkdf2 } from "node:crypto";\n' +
      'import fs from "node:fs";\n' +
      `fs.writeFileSync(${JSON.stringify(worker)}, String(process.pid));\n` +
      'pbkdf2("a", "b", 2_000_000, 64, "sha512", () => {});\n' +
      "export const state = (v) => JSON.stringify(v);\n",
  );

  const r = run(path.join(corpus, "Login"), {
    view,
    command: [process.execPath, "--stress-concurrent-allocation", statechart],
    env: { TMPDIR: tmpdir },
    timeout: 60_000,
  });

  // Also after a timeout: the janitor ends the worker and removes its folders.
  await assertGone(-Number(read(worker)));
  await assertEmpty(tmpdir);
  assert.deepEqual(
    fs.readdirSync(path.dirname(r.out)).filter((f) => f.startsWith(".")),
    [],
  );
  assert.equal(r.error, undefined);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.files.includes("report.md"));
});

test("a view that holds up stdout does not keep the check from ending", () => {
  const view = writeView(
    "process.stdout.cork();\n" +
      "setInterval(() => {}, 1000);\n" +
      "export const state = (v) => JSON.stringify(v);\n",
  );

  const r = run(path.join(corpus, "Login"), { view, timeout: 30_000 });

  assert.equal(r.error, undefined);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.files.includes("report.md"));
});

// A folder with a file in it and mode 000 cannot be removed, except by root. The
// view makes one in the stage, its worker's first argument, or in the temporary
// folder.
for (const [where, parent] of [
  ["the stage", "process.argv[2]"],
  ["the temporary folder", "os.tmpdir()"],
]) {
  test(`the command ends with exit 2 when it cannot remove ${where}`, {
    skip:
      (process.platform === "win32" || process.getuid?.() === 0) &&
      "needs a folder that this user cannot remove",
  }, (t) => {
    const record = path.join(scratch("statechart-locked-"), "path");
    const tmpdir = scratch("statechart-tmpdir-");

    const view = writeView(
      'import fs from "node:fs";\n' +
        'import os from "node:os";\n' +
        'import path from "node:path";\n' +
        `const locked = path.join(${parent}, "locked");\n` +
        "fs.mkdirSync(locked);\n" +
        'fs.writeFileSync(path.join(locked, "file"), "");\n' +
        "fs.chmodSync(locked, 0);\n" +
        `fs.writeFileSync(${JSON.stringify(record)}, locked);\n` +
        "export const state = (v) => JSON.stringify(v);\n",
    );

    // The command renames nothing that holds the locked folder, so its path
    // stays until the test unlocks it.
    t.after(() => {
      if (fs.existsSync(read(record))) fs.chmodSync(read(record), 0o700);
    });

    const r = run(path.join(corpus, "Login"), {
      view,
      env: { TMPDIR: tmpdir },
      timeout: 30_000,
    });

    assert.equal(r.error, undefined);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /EACCES|ENOTEMPTY|EPERM/);

    // A stage that stays does not keep the temporary folder from going.
    if (where === "the stage") assert.deepEqual(fs.readdirSync(tmpdir), []);
  });
}

test("the command ends with exit 2 when the check cannot record that it failed", {
  skip:
    (process.platform === "win32" || process.getuid?.() === 0) &&
    "needs a folder that this user cannot write",
}, (t) => {
  const record = path.join(scratch("statechart-stage-"), "path");
  const tmpdir = scratch("statechart-tmpdir-");

  // The handler and the timer would keep the check alive after an uncaught error.
  const view = writeView(
    'import fs from "node:fs";\n' +
      'process.on("uncaughtException", console.error);\n' +
      "setInterval(() => {}, 1000);\n" +
      `fs.writeFileSync(${JSON.stringify(record)}, process.argv[2]);\n` +
      "fs.chmodSync(process.argv[2], 0o500);\n" +
      'throw new Error("view failed");\n',
  );

  t.after(() => {
    if (fs.existsSync(read(record))) fs.chmodSync(read(record), 0o700);
  });

  const r = run(path.join(corpus, "Login"), {
    view,
    env: { TMPDIR: tmpdir },
    timeout: 30_000,
  });

  assert.equal(r.error, undefined);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /view failed/);
});

test("a janitor that the command cannot kill does not keep it from ending", async () => {
  const dir = scratch("statechart-preload-");
  const preload = path.join(dir, "preload.mjs");
  const pid = path.join(dir, "pid");
  const tmpdir = scratch("statechart-tmpdir-");

  fs.writeFileSync(
    preload,
    'import { ChildProcess } from "node:child_process";\n' +
      'import fs from "node:fs";\n' +
      "const kill = ChildProcess.prototype.kill;\n" +
      "ChildProcess.prototype.kill = function (signal) {\n" +
      '  if (!this.spawnargs.some((a) => a.endsWith("janitor.ts")))\n' +
      "    return kill.call(this, signal);\n" +
      `  fs.writeFileSync(${JSON.stringify(pid)}, String(this.pid));\n` +
      "  return false;\n" +
      "};\n",
  );

  const r = run(path.join(corpus, "Login"), {
    command: [
      process.execPath,
      "--import",
      pathToFileURL(preload).href,
      statechart,
    ],
    env: { TMPDIR: tmpdir },
    timeout: 30_000,
  });

  assert.equal(r.error, undefined);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.files.includes("report.md"));

  // It ends by itself once its stdin closes.
  await assertGone(Number(read(pid)));
  await assertEmpty(tmpdir);
});

// The command reads process.execPath once for the check and once for the janitor.
for (const [what, failing] of [
  ["the check", 1],
  ["the janitor", 2],
] satisfies [string, number][]) {
  test(`the command ends with exit 2 when it cannot start ${what}`, () => {
    const preload = path.join(scratch("statechart-preload-"), "preload.mjs");

    fs.writeFileSync(
      preload,
      "const node = process.execPath;\n" +
        "let reads = 0;\n" +
        'Object.defineProperty(process, "execPath", {\n' +
        `  get: () => (++reads === ${failing} ? "/nonexistent/node" : node),\n` +
        "});\n",
    );

    // This view never returns, so the command must end the check itself.
    const r = run(path.join(corpus, "Login"), {
      view: writeView("for (;;);\n"),
      command: [
        process.execPath,
        "--import",
        pathToFileURL(preload).href,
        statechart,
      ],
      timeout: 30_000,
    });

    assert.equal(r.error, undefined);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /^Cannot start the check with /);
  });
}

for (const [what, args] of [
  ["an unknown option", ["--bogus"]],
  ["a second spec", ["Other.tla"]],
  ["a config that does not exist", ["--config", "Missing.cfg"]],
] satisfies [string, string[]][]) {
  test(`${what} stops the command with exit 2 before TLC runs`, () => {
    const r = run(path.join(corpus, "Login"), { args });
    assert.equal(r.status, 2);
    assert.deepEqual(r.configs, {});
  });
}

const contents = (p: string) => {
  const stat = fs.lstatSync(p);

  if (stat.isSymbolicLink()) return fs.readlinkSync(p);

  if (!stat.isDirectory()) return read(p);
  const files: { [name: string]: string } = {};

  for (const f of fs.readdirSync(p)) files[f] = read(path.join(p, f));

  return files;
};

const newPath = () => path.join(scratch("statechart-out-"), "out");

for (const [what, make] of [
  [
    "a folder of the user's files",
    (out) => {
      fs.mkdirSync(out);
      fs.writeFileSync(path.join(out, ".bashrc"), "export PATH\n");
      fs.writeFileSync(path.join(out, "report.md"), "# My quarterly report\n");
      fs.writeFileSync(path.join(out, "tlc-Build.out"), "build log\n");
    },
  ],
  [
    "a folder that holds only a dotfile",
    (out) => {
      fs.mkdirSync(out);
      fs.writeFileSync(path.join(out, ".bashrc"), "export PATH\n");
    },
  ],
  [
    "the folder of an earlier run",
    (out) =>
      assert.equal(
        run(path.join(corpus, "MediaPlayerProps"), { args: ["--out", out] })
          .status,
        1,
      ),
  ],
  ["a file", (out) => fs.writeFileSync(out, "keep me\n")],
  [
    "a broken link",
    (out) => fs.symlinkSync(path.join(path.dirname(out), "gone"), out),
  ],
] satisfies [string, (out: string) => void][]) {
  test(`an --out that is ${what} stops the command with exit 2 before TLC runs, and keeps what is there`, () => {
    const out = newPath();
    make(out);
    const before = contents(out);
    const r = run(path.join(corpus, "Login"), { args: ["--out", out] });
    assert.equal(r.status, 2);
    assert.ok(r.stderr.includes(out), r.stderr);
    assert.deepEqual(r.configs, {});
    assert.deepEqual(contents(out), before);
  });
}

test("a file that appears in --out while TLC runs is kept, and the command stops with exit 2", () => {
  const out = newPath();
  const mine = path.join(out, "report.md");
  const stla = path.join(path.dirname(out), "stla.sh");
  fs.writeFileSync(
    stla,
    `#!/bin/sh\nmkdir -p ${JSON.stringify(out)}\n` +
      `[ -e ${JSON.stringify(mine)} ] || echo mine > ${JSON.stringify(mine)}\n` +
      `exec ${JSON.stringify(path.join(here, "stla.ts"))} "$@"\n`,
    { mode: 0o755 },
  );
  const r = run(path.join(corpus, "Login"), { args: ["--out", out], stla });
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes(mine), r.stderr);
  assert.equal(read(mine), "mine\n");
});

test("an empty --out folder gets the chart and the report", () => {
  const out = newPath();
  fs.mkdirSync(out);
  const r = run(path.join(corpus, "Login"), { args: ["--out", out] });
  assert.equal(r.stderr, "");
  assert.equal(
    read(path.join(out, "report.md")),
    read(path.join(corpus, "Login", "report.md")),
  );
  assert.deepEqual(fs.readdirSync(out).sort(), [
    "chart.mmd",
    "report.md",
    "tlc.out",
  ]);
});

for (const [what, config] of [
  [
    "a misspelled first keyword",
    "\\* The rules\nINVARIENT NeverLocked\nSPECIFICATION Spec\n",
  ],
  [
    "a CHECK_DEADLOCK value in lower case",
    "SPECIFICATION Spec\nINVARIANT TypeOK\nCHECK_DEADLOCK false\n",
  ],
  [
    "an ALIAS line",
    "SPECIFICATION Spec\nINVARIANT TypeOK\nVIEW vars\nALIAS Pretty\n",
  ],
  [
    "a comma between invariants",
    "SPECIFICATION Spec\nINVARIANT TypeOK, NeverLocked\n",
  ],
  [
    "a keyword two times",
    "SPECIFICATION Spec\nINVARIANT TypeOK\nSPECIFICATION Spec\n",
  ],
  [
    "a constant value that TLC cannot read",
    "CONSTANT N = -1\nSPECIFICATION Spec\n",
  ],
  [
    "both SPECIFICATION and NEXT",
    "SPECIFICATION Spec\nNEXT Next\nINVARIANT TypeOK\n",
  ],
  ["no SPECIFICATION and no INIT", "\\* The rules\nINVARIANT TypeOK\n"],
  [
    "an operator constant with no arguments",
    "CONSTANT f() = 1\nSPECIFICATION Spec\n",
  ],
  [
    "operator arguments with no closing parenthesis",
    "SPECIFICATION Spec\n\nCONSTANT f(1, 2 = 3\n",
  ],
  [
    "a CONSTANT keyword on its own line before operator arguments with no closing parenthesis",
    "SPECIFICATION Spec\nCONSTANT\nf(1, 2\n= 3\n",
  ],
  [
    "a comma invariant before a CHECK_DEADLOCK value in lower case",
    "SPECIFICATION Spec\nINVARIANT ,\nCHECK_DEADLOCK false\n",
  ],
  [
    "a comment that does not end",
    "SPECIFICATION Spec\nINVARIANT TypeOK\n(* The view\nVIEW vars\n",
  ],
  [
    "CHECK_DEADLOCK FALSE in a comment that does not end",
    "INVARIANT TypeOK\nSPECIFICATION Spec\n(* CHECK_DEADLOCK FALSE\n",
  ],
  [
    "a no-break space before CHECK_DEADLOCK FALSE",
    "SPECIFICATION Spec\nINVARIANT TypeOK\n\u00a0CHECK_DEADLOCK FALSE\n",
  ],
  [
    "a line separator before CHECK_DEADLOCK FALSE",
    "SPECIFICATION Spec\nINVARIANT TypeOK\u2028CHECK_DEADLOCK FALSE\n",
  ],
  ["a byte order mark", "\uFEFFSPECIFICATION Spec\nINVARIANT TypeOK\n"],
] satisfies [string, string][]) {
  test(`a config with ${what} stops the command with exit 2 before TLC runs`, () => {
    const dir = copyCase("Login", (d) =>
      fs.writeFileSync(path.join(d, "Login.cfg"), config),
    );

    const r = run(dir);
    assert.equal(r.status, 2);
    assert.deepEqual(r.configs, {});
    assert.deepEqual(r.files, []);
  });
}

test("a nested comment hides all of its text, as in TLC", () => {
  const dir = copyCase("Login", (d) => {
    const file = path.join(d, "Login.cfg");
    fs.writeFileSync(
      file,
      `(* Off: (* old *) CHECK_DEADLOCK FALSE *)\n${read(file)}`,
    );
  });

  const r = run(dir);
  assert.equal(r.status, 0);
  assert.equal(r.report, read(path.join(corpus, "Login", "report.md")));
});

test("a string constant keeps the keywords and comment markers in it", () => {
  const dir = copyCase("TwoPhase", (d) =>
    fs.writeFileSync(
      path.join(d, "TwoPhase.cfg"),
      'CONSTANT RM = {"INVARIANT (*", "\\\\* r2"}\nSPECIFICATION TPSpec\nINVARIANT TPTypeOK TCConsistent\n',
    ),
  );

  const r = run(dir);
  assert.equal(r.status, 1);
  assert.equal(r.report, read(path.join(corpus, "TwoPhase", "report.md")));
  assert.match(
    r.configs.ChartRun,
    /^CONSTANT RM = .*"INVARIANT \(\*".*"\\\\\* r2"/m,
  );
  assert.deepEqual(r.configs.ChartRun.match(/^INVARIANT.*$/gm), [
    "INVARIANT ChartMark",
  ]);
});

test("TYPE and TYPE_CONSTRAINT are config keywords, as in TLC", () => {
  const dir = copyCase("Login", (d) =>
    fs.writeFileSync(
      path.join(d, "Login.cfg"),
      "SPECIFICATION Spec\nINVARIANT TypeOK\nTYPE TypeOK\nTYPE_CONSTRAINT TypeOK\nVIEW vars\n",
    ),
  );

  const r = run(dir);
  assert.equal(r.status, 0);
  assert.equal(r.report, read(path.join(corpus, "Login", "report.md")));
  assert.match(r.configs.ChartRun, /^TYPE TypeOK$/m);
  assert.match(r.configs.ChartRun, /^TYPE_CONSTRAINT TypeOK$/m);
});

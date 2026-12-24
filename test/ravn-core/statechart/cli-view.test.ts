import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { copyCase, corpus, read, run, writeView } from "./command.ts";
import { drawn } from "./drawn.ts";
import { scratch } from "./scratch.ts";

test("a step hidden by the view is not drawn, and the report counts it", () => {
  const dir = path.join(corpus, "MediaPlayer");

  const hidden = new Set(
    read(path.join(dir, "graph.dot")).match(/^.* -> .*label="ACallComesIn"/gm),
  ).size;

  const view = path.join(scratch("statechart-view-"), "view.mjs");

  fs.writeFileSync(
    view,
    `export * from ${JSON.stringify(path.join(dir, "view.mjs"))};\n` +
      `import { step as words } from ${JSON.stringify(path.join(dir, "view.mjs"))};\n` +
      `export const step = (action, from, to) => action === "ACallComesIn" ? null : words(action, from, to);\n`,
  );
  const r = run(dir, { view });
  assert.equal(r.status, 1);
  assert.match(
    r.report,
    new RegExp(
      `^The view hides ${hidden} steps, so the chart does not draw them\\.$`,
      "m",
    ),
  );
  assert.doesNotMatch(read(path.join(r.out, "chart.mmd")), /a call comes in/);
  assert.match(
    r.report,
    /^1\. you turn it up: Playback Stopped, Volume Loud$/m,
  );
});

test("a view that hides a step of a bug path stops the command with exit 2", () => {
  const dir = path.join(corpus, "MediaPlayer");

  const view = path.join(scratch("statechart-view-"), "view.mjs");

  fs.writeFileSync(
    view,
    `export * from ${JSON.stringify(path.join(dir, "view.mjs"))};\n` +
      `export const step = (action) => (action === "YouTurnItUp" ? null : action);\n`,
  );
  const r = run(dir, { view });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /LoudWhenStopped/);
  assert.deepEqual(r.files, []);
});

for (const [what, body] of [
  ["state() returns a number", "export const state = (v) => 7;"],
  [
    "state() reads a missing variable",
    "export const state = (v) => `${v.nope}`;",
  ],
  ["step() returns an empty label", 'export const step = () => "";'],
  [
    "group() names no color",
    'export const group = () => "Busy";\nexport const colors = {};',
  ],
] satisfies [string, string][]) {
  test(`a view whose ${what} stops the command with exit 2`, () => {
    const view = path.join(scratch("statechart-view-"), "view.mjs");

    fs.writeFileSync(view, body);
    const r = run(path.join(corpus, "Login"), { view });
    assert.equal(r.status, 2);
  });
}

for (const [what, body] of [
  [
    "gives a group a mark class as its color",
    'export const group = () => "Working";\nexport const colors = { Working: "breaks" };',
  ],
  [
    "gives a group a color outside the theme",
    'export const group = () => "Lost";\nexport const colors = { Lost: "red" };',
  ],
  [
    "exports colors as a Map",
    'export const colors = new Map([["Busy", "blue"]]);',
  ],
  ["exports group() but no colors", 'export const group = () => "Working";'],
  [
    "misspells an export",
    "export const state = (v) => v.main;\nexport const steps = (a) => a;",
  ],
  ["has a default export", "export default { state: (v) => v.main };"],
  ["exports colors as a string", 'export const colors = "blue";'],
  ["exports a number as its title", "export const title = 7;"],
] satisfies [string, string][]) {
  test(`a view that ${what} stops the command with exit 2 before TLC runs`, () => {
    const r = run(path.join(corpus, "Login"), { view: writeView(body) });
    assert.equal(r.status, 2);
    assert.deepEqual(r.files, []);
    assert.deepEqual(r.configs, {});
  });
}

test("a view module that throws null stops the command with exit 2 and no stack trace", () => {
  const r = run(path.join(corpus, "Login"), {
    view: writeView("throw null;\n"),
  });

  assert.equal(r.status, 2);
  assert.equal(r.stderr, "null\n");
  assert.deepEqual(r.files, []);
  assert.deepEqual(r.configs, {});
});

test("a view module that throws an object with no prototype stops the command with exit 2", () => {
  const r = run(path.join(corpus, "Login"), {
    view: writeView("throw Object.create(null);\n"),
  });

  assert.equal(r.status, 2);
  assert.equal(r.stderr, "[Object: null prototype] {}\n");
  assert.deepEqual(r.files, []);
  assert.deepEqual(r.configs, {});
});

test("a view module that throws a plain object with a message prints the message", () => {
  const r = run(path.join(corpus, "Login"), {
    view: writeView('throw { message: "The view has no states." };\n'),
  });

  assert.equal(r.status, 2);
  assert.equal(r.stderr, "The view has no states.\n");
  assert.deepEqual(r.files, []);
  assert.deepEqual(r.configs, {});
});

test("a group that only a mixed chart state gets still needs a color", () => {
  const view = writeView(
    'export const state = (v) => v.main.split(".")[0];\n' +
      'export const group = (v) => v.main.includes("Checking") ? "Checking" : v.main.includes("Wrong") ? "Waiting" : undefined;\n' +
      'export const colors = { Waiting: "blue" };\n',
  );

  const r = run(path.join(corpus, "Login"), { view });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /group\(\) returned "Checking"/);
  assert.deepEqual(r.files, []);
});

test("a view with a group in a theme color draws that color and names the group in the Legend", () => {
  const view = writeView(
    'export const state = (v) => v.main.split(".");\n' +
      'export const group = (v) => (v.main === "Signed in" ? "Done" : undefined);\n' +
      'export const colors = { Done: "teal" };\n' +
      'export const title = "Login";\n',
  );

  const r = run(path.join(corpus, "Login"), { view });
  assert.equal(r.stderr, "");
  assert.equal(r.status, 0);
  const chart = read(path.join(r.out, "chart.mmd"));
  assert.match(chart, /^title: "Login"$/m);
  const id = chart.match(/^ {2}(s\d+): Signed in$/m)?.[1];
  assert.match(chart, new RegExp(`^ {2}class ${id} teal$`, "m"));
  const legend = chart.match(/^ {4}(lg\d+): Done$/m)?.[1];
  assert.match(chart, new RegExp(`^ {2}class ${legend} teal$`, "m"));
});

const byX = (labels: unknown[]) =>
  `export const state = (v) => ${JSON.stringify(labels)}[v.x];\n`;

const fanOut = (n: number) => {
  const lines = [
    "strict digraph DiskGraph {",
    '0 [label="x = 0",style = filled]',
  ];

  for (let i = 1; i <= n; i++)
    lines.push(
      `${i} [label="x = ${i}"];`,
      `0 -> ${i} [label="Inc",color="black",fontcolor="black"];`,
    );

  return [...lines, "}"].join("\n");
};

test("a flat view names a label with U+0000 as written when a loop cannot take a step out of it", () => {
  const view = writeView(
    `export const state = (v) => (v.playback === "Stopped" || v.volume === "Muted" ? ${JSON.stringify("a\0b")} : v.playback);\n`,
  );

  const r = run(path.join(corpus, "MediaPlayerProps"), { view });
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes("a\0b"), r.stderr);
  assert.deepEqual(r.files, []);
});

for (const [what, c] of [
  [
    "a parent-state view keeps a label with U+0000 apart from the parent path it spells",
    {
      base: "Counter",
      view: byX([["a\0b"], ["a", "b"], ["c"], ["d"]]),
      status: 0,
      states: ["ab", "a", "b", "c", "d"],
      arrows: [
        "a start --> b",
        "ab --> a: Inc",
        "b --> c: Inc",
        "c --> d: Inc",
      ],
      says: /^TLC reached 4 states and 3 steps\. The chart draws 4 states and 3 arrows\.$/m,
    },
  ],
  [
    "a regions view keeps a label with U+0000 apart from the parent path it spells, and the report names it as written",
    {
      base: "Counter",
      fanOut: 2,
      view: byX([
        { R: "f", S: "p" },
        { R: ["a\0b"], S: "q" },
        { R: ["a", "b"], S: "r" },
      ]),
      status: 0,
      states: ["R f", "S p", "R ab", "S q", "R a", "R b", "S r"],
      arrows: [
        "R f start --> S p",
        "R ab start --> S q",
        "R b start --> S r",
        "R a start --> R b",
        "S p --> R ab: Inc",
        "S p --> R a: Inc",
      ],
      says: /^The regions chart lets R f, S p go to R a\0b, S r by Inc, which the model never does\. So the chart draws parent states in place of regions\.$/m,
    },
  ],
  [
    "a flat view with U+0001 in a label draws each arrow between the states it joins",
    {
      base: "Counter",
      view: byX(["a\u0001b", "a", "b", "c"]),
      status: 0,
      states: ["a\u0001b", "a", "b", "c"],
      arrows: ["a\u0001b --> a: Inc", "a --> b: Inc", "b --> c: Inc"],
      says: /^TLC reached 4 states and 3 steps\. The chart draws 4 states and 3 arrows\.$/m,
    },
  ],
  [
    "a parent-state view with U+0001 in a label draws the chart",
    {
      base: "Counter",
      view: byX([["a\u0001b"], ["a", "b"], ["c"], ["d"]]),
      status: 0,
      states: ["a\u0001b", "a", "b", "c", "d"],
      arrows: [
        "a start --> b",
        "a\u0001b --> a: Inc",
        "b --> c: Inc",
        "c --> d: Inc",
      ],
      says: /^TLC reached 4 states and 3 steps\. The chart draws 4 states and 3 arrows\.$/m,
    },
  ],
  [
    "a regions view with U+0001 in a label draws the chart",
    {
      base: "Counter",
      view: byX([
        { R: "a\u0001b", S: "p" },
        { R: "c", S: "p" },
        { R: "d", S: "p" },
        { R: "e", S: "p" },
      ]),
      status: 0,
      states: ["a\u0001b", "c", "d", "e", "p"],
      arrows: ["a\u0001b --> c: Inc", "c --> d: Inc", "d --> e: Inc"],
      says: /^TLC reached 4 states and 3 steps\. The chart draws 5 states and 3 arrows\.$/m,
    },
  ],
  [
    "a flat view reports a state with U+0002 in its label that breaks a rule",
    {
      base: "FirstRule",
      view: byX(["a", "b\u0002c", "d", "e"]),
      status: 1,
      states: ["a", "b\u0002c", "d", "e"],
      arrows: ["a --> b\u0002c: Next", "b\u0002c --> d: Next", "d --> e: Next"],
      says: /^## NotOne breaks\nThe shortest path has 1 step:\n0\. a\n1\. Next: b\cBc$/m,
    },
  ],
  [
    "a parent-state view reports a state with U+0002 in its label that breaks a rule",
    {
      base: "FirstRule",
      view: byX([["a"], ["P", "b\u0002c"], ["d"], ["e"]]),
      status: 1,
      states: ["a", "P", "b\u0002c", "d", "e"],
      arrows: [
        "P start --> b\u0002c",
        "a --> P: Next",
        "b\u0002c --> d: Next",
        "d --> e: Next",
      ],
      says: /^## NotOne breaks\nThe shortest path has 1 step:\n0\. a\n1\. Next: P \/ b\cBc$/m,
    },
  ],
  [
    "a regions view reports a state with U+0002 in its label that breaks a rule",
    {
      base: "FirstRule",
      view: byX([
        { R: "a", S: "p" },
        { R: "b\u0002c", S: "p" },
        { R: "d", S: "p" },
        { R: "e", S: "p" },
      ]),
      status: 1,
      states: ["a", "b\u0002c", "d", "e", "p"],
      arrows: ["a --> b\u0002c: Next", "b\u0002c --> d: Next", "d --> e: Next"],
      says: /^## NotOne breaks\nThe shortest path has 1 step:\n0\. R a, S p\n1\. Next: R b\cBc, S p$/m,
    },
  ],
  [
    "a regions view with U+0003 in labels draws parent states when the regions chart would invent a move",
    {
      base: "Counter",
      fanOut: 4,
      view:
        byX([
          { R: "f", S: "p" },
          { R: "a", S: "r" },
          { R: "b", S: "q" },
          { R: "X\u0003a", S: "q" },
          { R: "X\u0003b", S: "r" },
        ]) +
        `export const step = (action, from, to) => (to.x <= 2 ? ${JSON.stringify("Go\u0003X")} : "Go");\n`,
      status: 0,
      states: [
        "R f",
        "S p",
        "R a",
        "S r",
        "R b",
        "S q",
        "R X\u0003a",
        "S q",
        "R X\u0003b",
        "S r",
      ],
      arrows: [
        "R f start --> S p",
        "R a start --> S r",
        "R b start --> S q",
        "R X\u0003a start --> S q",
        "R X\u0003b start --> S r",
        "S p --> R a: Go\u0003X",
        "S p --> R b: Go\u0003X",
        "S p --> R X\u0003a: Go",
        "S p --> R X\u0003b: Go",
      ],
      says: /^The regions chart lets R f, S p go to R a, S q by Go\cCX, which the model never does\. So the chart draws parent states in place of regions\.$/m,
    },
  ],
] satisfies [
  string,
  {
    base: string;
    fanOut?: number;
    view: string;
    status: number;
    states: string[];
    arrows: string[];
    says: RegExp;
  },
][]) {
  test(what, () => {
    const width = c.fanOut;

    const dir = width
      ? copyCase(c.base, (d) =>
          fs.writeFileSync(path.join(d, "graph.dot"), fanOut(width)),
        )
      : path.join(corpus, c.base);

    const r = run(dir, { view: writeView(c.view) });
    assert.equal(r.stderr, "");
    assert.equal(r.status, c.status);
    assert.deepEqual(drawn(read(path.join(r.out, "chart.mmd"))), {
      states: c.states,
      arrows: c.arrows,
    });
    assert.match(r.report, c.says);
  });
}

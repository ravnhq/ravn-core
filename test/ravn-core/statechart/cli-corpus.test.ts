import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { copyCase, corpus, read, run } from "./command.ts";

const named = (report: string) => {
  const files: string[] = [];

  for (const [file] of report.matchAll(/\btlc-\w+\.out\b/g))
    if (!files.includes(file)) files.push(file);

  return files;
};

for (const name of fs.readdirSync(corpus)) {
  test(`${name} writes the committed chart and report from TLC's output`, () => {
    const dir = path.join(corpus, name);
    const r = run(dir);
    assert.equal(r.stderr, "");
    const first = path.join(dir, "verdict-1.exit");
    const plain = fs.existsSync(first) ? Number(read(first)) : 0;
    assert.equal(
      r.status,
      plain === 0 ? 0 : [11, 12, 13].includes(plain) ? 1 : 2,
    );
    assert.equal(r.report, read(path.join(dir, "report.md")));
    assert.equal(
      read(path.join(r.out, "chart.mmd")),
      read(path.join(dir, "chart.mmd")),
    );
    assert.deepEqual(
      r.files,
      ["chart.mmd", "report.md", "tlc.out", ...named(r.report)].sort(),
    );

    for (const f of r.files)
      assert.doesNotMatch(read(path.join(r.out, f)), /@!@!@/, f);
    assert.match(r.configs.ChartRun, /^INVARIANT ChartMark$/m);
    assert.match(r.configs.ChartRun, /^CONSTRAINT ChartBudget$/m);
  });
}

test("the order of TLC's dump and its state IDs do not change the chart or the report", () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

  for (const name of ["DieHard", "LoginParallel", "TwoPhase"]) {
    const dir = copyCase(name, (d) => {
      const file = path.join(d, "graph.dot");
      const ids = new Map<string, string>();

      const id = (n: string) =>
        ids.get(n) ?? ids.set(n, String(9000 - ids.size * 17)).get(n);

      const lines: string[] = [];

      for (const l of read(file).split("\n"))
        if (/^-?\d+ (\[|->)/.test(l))
          lines.push(
            l.replace(
              /^(-?\d+)(?: -> (-?\d+))?/,
              (_: string, a: string, b: string | undefined) =>
                id(a) + (b ? ` -> ${id(b)}` : ""),
            ),
          );

      for (let i = lines.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [lines[i], lines[j]] = [lines[j], lines[i]];
      }

      fs.writeFileSync(
        file,
        ["strict digraph DiskGraph {", ...lines, "}"].join("\n"),
      );
    });

    const r = run(dir);
    assert.equal(r.report, read(path.join(corpus, name, "report.md")), name);
    assert.equal(
      read(path.join(r.out, "chart.mmd")),
      read(path.join(corpus, name, "chart.mmd")),
      name,
    );
  }
});

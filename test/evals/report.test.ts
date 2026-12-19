import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { buildReport } from "../../evals/report.ts";

const quality = {
  description: "q",
  kind: "quality",
  fixture: "fx",
  checks: ["javascript", "llm-rubric"],
};

const trigger = { ...quality, kind: "trigger", checks: ["skill-used"] };

function run(t: TestContext, cases = [quality]) {
  const dir = mkdtempSync(join(tmpdir(), "ravn-report-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const group = {
    skill: "demo",
    runner: "codex/x",
    model: "x",
    files: ["a.json", "b.json"],
    cases,
  };

  writeFileSync(
    join(dir, "plan.json"),
    JSON.stringify({
      version: 1,
      arms: ["current", "baseline"],
      route: "first-party",
      groups: [group],
    }),
  );

  return {
    write(name: string, ...results: unknown[]) {
      writeFileSync(join(dir, name), JSON.stringify({ results: { results } }));
    },
    report: () => buildReport(dir),
  };
}

function row(arm: string, pass = true, item = quality, testIdx = 0) {
  return {
    testIdx,
    provider: { label: `${item.fixture}/${arm}/codex/x` },
    failureReason: pass ? 0 : 1,
    success: pass,
    testCase: {
      description: item.description,
      metadata: {
        fixture: item.fixture,
        kind: item.kind,
        graderRoute: "first-party",
      },
    },
    gradingResult: {
      componentResults: item.checks.map((type, index) => ({
        pass: pass || index > 0,
        score: Number(pass || index > 0),
        assertion: { type },
      })),
    },
  };
}

test("a passing rubric cannot compensate for a failed workspace check", (t) => {
  const runData = run(t);
  runData.write("a.json", row("current", false), row("baseline"));
  runData.write("b.json", row("baseline"), row("current"));
  const report = runData.report();
  assert.equal(report.complete, true);
  const item = report.cases[0];
  assert.equal(item.arms.current.passed, 1);
  assert.equal(item.arms.current.n, 2);
  const comparison = item.comparisons.baseline;
  assert.equal(comparison.wins, 0);
  assert.equal(comparison.losses, 1);
  assert.equal(comparison.ties, 1);
  assert.equal(comparison.pairs, 2);
  assert.equal(comparison.delta, -0.5);
});

test("opposite provider outages leave no comparable repeats", (t) => {
  const runData = run(t);

  const outage = (arm: string) => ({
    ...row(arm, false),
    failureReason: 2,
    gradingResult: null,
  });

  runData.write("a.json", row("current"), outage("baseline"));
  runData.write("b.json", outage("current"), row("baseline", false));
  const report = runData.report();
  assert.equal(report.complete, false);
  const item = report.cases[0];
  assert.equal(item.arms.current.unscored, 1);
  assert.equal(item.arms.current.n, 1);
  assert.equal(item.comparisons.baseline.pairs, 0);
  assert.equal(item.comparisons.baseline.delta, null);
});

for (const fault of [
  "missing file",
  "malformed row",
  "missing row",
  "duplicate",
  "missing check",
  "wrong route",
]) {
  test(`${fault} prevents a verdict even with a complete first pair`, (t) => {
    const runData = run(t);
    runData.write("a.json", row("current"), row("baseline", false));
    const candidate = row("current");

    if (fault === "missing check")
      candidate.gradingResult.componentResults.pop();

    if (fault === "wrong route")
      candidate.testCase.metadata.graderRoute = "openrouter";
    const rows = [row("baseline")];

    if (fault !== "missing row") rows.push(candidate);

    if (fault === "duplicate") rows.push(candidate);

    if (fault === "malformed row") runData.write("b.json", {});
    else if (fault !== "missing file") runData.write("b.json", ...rows);
    const report = runData.report();
    assert.equal(report.complete, false);
    assert.equal(report.cases[0].comparisons.baseline.delta, null);
  });
}

test("selection only needs current and remains distinct from identically titled quality cases", (t) => {
  const runData = run(t, [quality, trigger]);

  for (const file of ["a.json", "b.json"]) {
    runData.write(
      file,
      row("current"),
      row("baseline", false),
      row("current", false, trigger, 1),
    );
  }

  const report = runData.report();
  assert.equal(report.complete, true);
  assert.equal(report.cases.length, 2);
  assert.equal(report.cases[0].comparisons.baseline.wins, 2);
  assert.equal(report.cases[1].arms.current.passed, 0);
  assert.equal(report.cases[1].arms.current.n, 2);
});

test("paired routing estimates include baseline and suppress incomplete intervals", (t) => {
  const paired = { ...trigger, pairedSelection: true };
  const data = run(t, [paired]);
  data.write(
    "a.json",
    row("current", true, paired),
    row("baseline", false, paired),
  );
  assert.equal(data.report().cases[0].comparisons.baseline.confidence, null);
  data.write(
    "b.json",
    row("current", true, paired),
    row("baseline", false, paired),
  );
  const comparison = data.report().cases[0].comparisons.baseline;
  assert.equal(comparison.wins, 2);
  assert.equal(comparison.confidence?.direction, "uncertain");
});

test("a judge failure is unscored even if the provider returned text", (t) => {
  const data = run(t);
  const r = row("current");
  Object.assign(r.gradingResult.componentResults[1], {
    metadata: { graderError: true },
    pass: false,
  });
  data.write("a.json", r, row("baseline"));
  data.write("b.json", row("current"), row("baseline"));
  const report = data.report();
  assert.equal(report.complete, false);
  assert.equal(report.cases[0].arms.current.unscored, 1);
  assert.equal(report.cases[0].comparisons.baseline.delta, null);
});

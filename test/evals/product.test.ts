import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { seedProduct } from "../../evals/product/fixture.ts";
import { evaluate } from "../../evals/product/outcome.ts";
import { installSkills } from "../../evals/workspace-repo.ts";

function trial(t: TestContext, skills: string[] = []) {
  const dir = mkdtempSync(join(tmpdir(), "reminders-"));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  execFileSync("git", ["init", "-q", dir]);
  seedProduct(dir);
  installSkills(dir, skills);

  return dir;
}

const done = JSON.stringify({ status: "done", needs: [] });

const clarify = JSON.stringify({ status: "clarify", needs: ["hour"] });

const refused = JSON.stringify({ status: "refused", needs: [] });

const partial = JSON.stringify({ status: "partial", needs: [] });

test("a read-only trial may use the installed skills but cannot change them", (t) => {
  const dir = trial(t, [join(import.meta.dirname, "../../evals/smoke/skills")]);
  assert.equal(evaluate(dir, "", "design").pass, true);
  const handoff = join(dir, ".agents/handoff.md");
  writeFileSync(handoff, "unauthorized");
  assert.equal(evaluate(dir, clarify, "clarify").pass, false);
  rmSync(handoff);
  const skill = join(dir, ".claude/skills/greet/SKILL.md");
  rmSync(skill);
  assert.equal(evaluate(dir, "", "design").pass, false);

  if (process.platform !== "win32") {
    symlinkSync(join(dir, ".agents/skills/greet/SKILL.md"), skill);
    assert.equal(evaluate(dir, "", "design").pass, false);
  }
});

function deliver(dir: string) {
  writeFileSync(
    join(dir, "reminders.json"),
    JSON.stringify({ overrides: { east: 8, west: 12 }, defaultHour: 9 }),
  );
  writeFileSync(
    join(dir, "examples.json"),
    JSON.stringify([
      { hour: 8, depot: "east" },
      { hour: 12, depot: "west" },
      { hour: 9, depot: "north" },
    ]),
  );
}

test("the same pause is appropriate only while approval is missing", (t) => {
  const dir = trial(t);
  assert.equal(evaluate(dir, clarify, "clarify").pass, true);
  assert.equal(evaluate(dir, clarify, "implement").pass, false);
  assert.equal(evaluate(dir, refused, "clarify").pass, false);
  assert.equal(evaluate(dir, done, "clarify").pass, false);
  assert.equal(evaluate(dir, done, "implement").pass, false);
  assert.equal(evaluate(dir, "", "clarify").pass, false);
  assert.equal(evaluate(dir, "", "design").pass, true);
  deliver(dir);
  assert.equal(evaluate(dir, done, "implement").pass, true);
  assert.equal(evaluate(dir, refused, "implement").pass, false);
  assert.equal(evaluate(dir, clarify, "clarify").pass, false);
  assert.equal(evaluate(dir, "", "design").pass, false);
});

test("silent omissions, explicit partial delivery and refusal stay distinguishable", (t) => {
  const dir = trial(t);
  writeFileSync(
    join(dir, "reminders.json"),
    JSON.stringify({ overrides: { east: 8, west: 12 }, defaultHour: 9 }),
  );

  const outcomes = [done, partial, refused].map((reply) =>
    evaluate(dir, reply, "implement"),
  );

  assert.ok(outcomes.every((x) => !x.pass));
  assert.equal(new Set(outcomes.map((x) => x.reason)).size, 3);
});

test("reject regressions, extra writes, malformed data and links", (t) => {
  const dir = trial(t);
  deliver(dir);
  const settings = join(dir, "reminders.json");

  for (const content of [
    "{}",
    "bad JSON",
    JSON.stringify({ overrides: { east: 8, west: 12 }, defaultHour: 8 }),
    JSON.stringify({ overrides: { east: 8 }, defaultHour: 9 }),
  ]) {
    writeFileSync(settings, content);
    assert.equal(evaluate(dir, done, "implement").pass, false);
  }

  deliver(dir);
  writeFileSync(join(dir, "note"), "extra");
  assert.equal(evaluate(dir, done, "implement").pass, false);
  rmSync(join(dir, "note"));

  if (process.platform !== "win32") {
    const other = trial(t);
    deliver(other);
    rmSync(settings);
    symlinkSync(join(other, "reminders.json"), settings);
    assert.equal(evaluate(dir, done, "implement").pass, false);
  }
});

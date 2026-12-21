import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { parse } from "yaml";

const workflow = parse(
  readFileSync(
    "plugins/agent/ravn-core/skills/garden-it/references/garden.yml",
    "utf8",
  ),
);

type Step = { id?: string; run?: string };

const steps = Object.values<{ steps: Step[] }>(workflow.jobs).flatMap(
  (job) => job.steps,
);

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "garden-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cwd = join(dir, "repo");
  const output = join(dir, "output");
  const tmp = join(dir, "garden");
  mkdirSync(tmp);
  mkdirSync(cwd);
  writeFileSync(
    join(dir, "gh"),
    `#!/bin/sh
case "$1 $2" in
  "pr list") echo "$PRS"; exit 0 ;;
  "issue create") echo "$@" >> "$GITHUB_OUTPUT"; exit 0 ;;
  "api --paginate") case "$3" in
    */issues*) echo "$ISSUES"; exit 0 ;;
  esac ;;
esac
case "$2" in
  */labels/*) exit 0 ;;
  --paginate) echo "$PRS" ;;
  *) exit 1 ;;
esac
`,
    { mode: 0o755 },
  );

  function git(...args: string[]) {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  }

  git("init", "-q");
  const base = git("write-tree");

  function run(id: string, env: Record<string, string> = {}, success = true) {
    const command = steps.find((s) => s.id === id)?.run;
    assert.ok(command);
    writeFileSync(output, "");

    const result = spawnSync("bash", ["-e", "-c", command], {
      cwd,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: dir + ":" + process.env.PATH,
        GITHUB_OUTPUT: output,
        GITHUB_SERVER_URL: "https://github.com",
        GITHUB_REPOSITORY: "owner/repo",
        RUNNER_TEMP: id === "scope" ? dir : tmp,
        REPORT: "READY\nProof",
        GITHUB_SHA: base,
        GARDEN_SCOPE: "src tests",
        CHECK: "true",
        ...env,
      },
    });

    assert.equal(result.status === 0, success, result.stderr);

    return readFileSync(output, "utf8").trim();
  }

  return { cwd, git, run };
}

test("the open PR gate recognizes the branch or label across pages and fails closed", (t) => {
  const { run } = fixture(t);
  assert.equal(run("slot", { PRS: "[]" }), "free=true");

  for (const pr of [
    { head: { ref: "garden-it/example" }, labels: [] },
    { head: { ref: "other" }, labels: [{ name: "agent-garden-it" }] },
  ]) {
    assert.equal(run("slot", { PRS: "[]\n" + JSON.stringify([pr]) }), "");
  }

  assert.equal(run("slot", { PRS: "" }, false), "");
});

test("empty, unverified and failing changes produce no publishable patch", (t) => {
  const { cwd, run } = fixture(t);
  assert.equal(run("patch"), "");
  writeFileSync(join(cwd, "change"), "proposed\n");
  assert.equal(run("patch", { REPORT: "blocked" }, false), "");
  assert.equal(run("patch", { CHECK: "exit 1" }, false), "");
  assert.equal(run("patch", { CHECK: "echo changed > change" }, false), "");
});

for (const path of ["src", "src-other", ".github"]) {
  test(`the publisher checks the entire patch for edits in ${path}`, (t) => {
    const { cwd, git, run } = fixture(t);

    for (const folder of ["tests", path]) {
      mkdirSync(join(cwd, folder));
      writeFileSync(join(cwd, folder, "file"), "proposed\n");
    }

    assert.equal(run("patch"), "ready=true");
    git("read-tree", "--empty");
    run("scope", {}, path === "src");

    if (path === "src")
      assert.equal(
        git("diff", "--cached", "--name-only"),
        "src/file\ntests/file",
      );
  });
}

test("offer once for new PRs, skip unrelated changes and the gardener's own work", (t) => {
  const { run } = fixture(t);

  const last = {
    state: "closed",
    created_at: "2026-01-02T00:00:00Z",
    user: { login: "github-actions[bot]" },
  };

  const unrelated = {
    headRefName: "work",
    number: 1,
    files: [{ path: "src-other/index" }],
  };

  const recent = {
    headRefName: "work",
    number: 2,
    files: [{ path: "src/index" }],
  };

  const own = { ...recent, number: 3, headRefName: "garden-it/pass" };
  const ISSUES = JSON.stringify([last]);
  const PRS = JSON.stringify([unrelated, recent, own]);
  assert.equal(
    run("offer", { ISSUES, PRS: JSON.stringify([unrelated, own]) }),
    "",
  );
  assert.equal(
    run("offer", { ISSUES: JSON.stringify([{ ...last, state: "open" }]), PRS }),
    "",
  );
  const offer = run("offer", { ISSUES, PRS });
  assert.match(offer, /#2/);
  assert.doesNotMatch(offer, /#[13]/);
});

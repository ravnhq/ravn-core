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
case "$2" in
  */labels/*) exit "\${LABEL_EXIT:-0}" ;;
  --paginate) case "$3" in
    */pulls/*/files*) echo "$FILES" ;;
    */pulls*) echo 1 ;;
    *) exit 1 ;;
  esac ;;
  *) exit 1 ;;
esac
`,
    { mode: 0o755 },
  );

  function git(...args: string[]) {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  }

  git("init", "-q");

  const base = git(
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=test@example.org",
    "commit-tree",
    git("write-tree"),
    "-m",
    "base",
  );

  git("update-ref", "HEAD", base);
  writeFileSync(join(tmp, "open.json"), "[]");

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
        GITHUB_REPOSITORY: "owner/repo",
        RUNNER_TEMP: tmp,
        FIX: "0",
        GITHUB_EVENT_NAME: "schedule",
        VERIFY_WORKERS: workflow.env.VERIFY_WORKERS,
        SETUP: "true",
        REPORT: report(),
        GITHUB_SHA: base,
        GARDEN_SCOPE: "src tests",
        CHECK: "true",
        ...env,
      },
    });

    assert.equal(result.status === 0, success, result.stderr);

    return readFileSync(output, "utf8").trim();
  }

  return { cwd, git, run, tmp };
}

function report(...paths: string[][]) {
  return JSON.stringify({
    fixes: paths.map((files, index) => ({
      title: "Fix " + index,
      body: "Proof",
      paths: files,
    })),
  });
}

test("a missing gardening label stops the run before model execution", (t) => {
  const { run } = fixture(t);
  assert.equal(run("overlap", { LABEL_EXIT: "1" }, false), "");
});

test("empty, unverified and failing changes produce no publishable patch", (t) => {
  const { cwd, run } = fixture(t);
  assert.equal(run("patch"), "");
  assert.equal(run("patch", { REPORT: "" }, false), "");
  writeFileSync(join(cwd, "change"), "proposed\n");
  assert.equal(run("patch", { REPORT: "blocked" }, false), "");
  const REPORT = report(["change"]);
  assert.equal(run("patch", { REPORT, CHECK: "exit 1" }, false), "");
  assert.equal(
    run("patch", { REPORT, CHECK: "echo changed > change" }, false),
    "",
  );
});

for (const path of ["src", "src-other", ".github"]) {
  test(`the publisher checks the entire patch for edits in ${path}`, (t) => {
    const { cwd, git, run } = fixture(t);

    for (const folder of ["tests", path]) {
      mkdirSync(join(cwd, folder));
      writeFileSync(join(cwd, folder, "file"), "proposed\n");
    }

    assert.equal(
      run("patch", { REPORT: report(["tests/file", path + "/file"]) }),
      "fixes=[0]",
    );
    git("read-tree", "--empty");
    run("scope", {}, path === "src");

    if (path === "src")
      assert.equal(
        git("diff", "--cached", "--name-only"),
        "src/file\ntests/file",
      );
  });
}

for (const GITHUB_EVENT_NAME of ["schedule", "workflow_dispatch"]) {
  test(`${GITHUB_EVENT_NAME} verifies and stages independent fixes around failed and overlapping work`, (t) => {
    const { cwd, git, run, tmp } = fixture(t);
    const names = ["first", "second", "third", "busy"];
    mkdirSync(join(cwd, "src"));

    for (const name of names)
      writeFileSync(join(cwd, "src", name), name + "\n");
    run("overlap", { FILES: JSON.stringify([{ filename: "src/busy" }]) });
    const REPORT = report(...names.map((name) => ["src/" + name]));
    const CHECK = 'test ! -e src/second && test "$(ls src | wc -l)" -eq 1';
    assert.equal(
      run("patch", { REPORT, GITHUB_EVENT_NAME, CHECK }),
      "fixes=[0, 2]",
    );

    for (const FIX of ["0", "2"]) {
      git("read-tree", "--empty");
      run("scope", { FIX, GITHUB_EVENT_NAME });
      assert.equal(
        git("diff", "--cached", "--name-only"),
        "src/" + names[Number(FIX)],
      );
      assert.equal(
        readFileSync(join(tmp, "verified", FIX, "title"), "utf8"),
        "Fix " + FIX,
      );
    }
  });
}

test("overlapping paths and unclaimed edits stay out of publication", (t) => {
  const { cwd, run } = fixture(t);
  writeFileSync(join(cwd, "old"), "proposed\n");
  assert.equal(run("patch", {}, false), "");
  run("overlap", {
    FILES: JSON.stringify([{ filename: "new", previous_filename: "old" }]),
  });
  assert.equal(run("patch", { REPORT: report(["old"]) }), "");
});

test("default checks overlap and report fixes in input order", (t) => {
  const { cwd, run } = fixture(t);

  for (const file of ["first", "second"])
    writeFileSync(join(cwd, file), file + "\n");

  const CHECK = `
    if test -e first; then
      touch "$RUNNER_TEMP/first"
      for i in {1..200}; do
        if test -e "$RUNNER_TEMP/second"; then exit 0; fi
        sleep 0.025
      done
      exit 1
    fi
    for i in {1..200}; do
      if test -e "$RUNNER_TEMP/first"; then touch "$RUNNER_TEMP/second"; exit 0; fi
      sleep 0.025
    done
    exit 1
  `;

  assert.equal(
    run("patch", { REPORT: report(["first"], ["second"]), CHECK }),
    "fixes=[0, 1]",
  );
});

test("one worker completes setup and checks before starting the next fix", (t) => {
  const { cwd, run } = fixture(t);

  for (const file of ["first", "second"])
    writeFileSync(join(cwd, file), file + "\n");
  const REPORT = report(["first"], ["second"]);
  assert.equal(run("patch", { REPORT, VERIFY_WORKERS: "3" }, false), "");
  const SETUP = 'mkdir "$RUNNER_TEMP/exclusive"';
  const CHECK = 'rmdir "$RUNNER_TEMP/exclusive"';
  assert.equal(
    run("patch", { REPORT, SETUP, CHECK, VERIFY_WORKERS: "1" }),
    "fixes=[0, 1]",
  );
});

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
case "$1:$2" in
  auth:setup-git) exit 0 ;;
  pr:create) echo "$5" >> "$RUNNER_TEMP/drafts"; exit "\${PR_EXIT:-0}" ;;
  api:*/labels/*) exit "\${LABEL_EXIT:-0}" ;;
  api:--paginate) case "$4" in
    */issues*) echo "$HOLDS" ;;
    */pulls/*/files*) echo "[$FILES]" ;;
    */pulls?state=all*) echo "$HISTORY" ;;
    */pulls?state=open*) echo "$PULLS" ;;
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
  git("update-ref", "refs/heads/main", base);
  git("remote", "add", "origin", cwd);
  writeFileSync(join(tmp, "drafts"), "");

  function run(id: string, env: Record<string, string> = {}, success = true) {
    const command = steps.find((s) => s.id === id)?.run;
    assert.ok(command);
    writeFileSync(output, "");

    const result = spawnSync("bash", ["-e", "-c", command], {
      cwd,
      encoding: "utf8",
      env: {
        ...process.env,
        // A startup file can reorder PATH and hide the gh stub.
        BASH_ENV: undefined,
        PATH: dir + ":" + process.env.PATH,
        GITHUB_OUTPUT: output,
        GITHUB_REPOSITORY: "owner/repo",
        RUNNER_TEMP: tmp,
        FIXES: "[0]",
        MAX_OPEN: workflow.env.MAX_OPEN,
        SLOTS: "1",
        GITHUB_RUN_ATTEMPT: "1",
        GITHUB_REF_NAME: "main",
        HOLDS: "[[]]",
        HISTORY: "[[]]",
        FILES: "[]",
        PULLS: JSON.stringify([[pull("unrelated")]]),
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

  run("overlap");

  const drafts = () =>
    readFileSync(join(tmp, "drafts"), "utf8").split("\n").filter(Boolean);

  return { cwd, git, run, tmp, drafts };
}

function pull(ref: string, labels: string[] = [], number = 1) {
  return {
    number,
    head: { ref, repo: { full_name: "owner/repo" } },
    labels: labels.map((name) => ({ name })),
  };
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
      run("scope", { FIXES: "[" + FIX + "]", GITHUB_EVENT_NAME });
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

test("capacity counts labelled and same-repo gardening PRs across pages, even on hold", (t) => {
  const { run } = fixture(t);

  const PULLS = JSON.stringify([
    [pull("garden-it/a", ["agent-garden-it"])],
    [pull("garden-it/b", [], 2), pull("other", ["agent-garden-it"], 3)],
  ]);

  assert.equal(run("overlap", { PULLS, MAX_OPEN: "4" }), "slots=1");
  assert.equal(run("overlap", { PULLS }), "slots=0");
  assert.equal(
    run("overlap", { HOLDS: JSON.stringify([[{ pull_request: {} }]]) }),
    "slots=0",
  );
  run("overlap", { MAX_OPEN: "0" }, false);
  run("overlap", { PULLS: "[]" }, false);
  run("overlap", { GITHUB_RUN_ATTEMPT: "2" }, false);
});

test("publication refreshes capacity, holds, history and renamed paths, then spends at most the original slots", (t) => {
  const { cwd, run, drafts } = fixture(t);
  mkdirSync(join(cwd, "src"));

  for (const file of ["a", "b", "c"])
    writeFileSync(join(cwd, "src", file), file);
  const REPORT = report(["src/a"], ["src/b"], ["src/c"]);
  const FIXES = run("patch", { REPORT }).slice("fixes=".length);
  run("scope", { FIXES, PULLS: JSON.stringify([[pull("garden-it/full")]]) });
  run("scope", { FIXES, HOLDS: JSON.stringify([[{ pull_request: {} }]]) });
  run("scope", { FIXES, HISTORY: "[[{}]]" });
  assert.deepEqual(drafts(), []);
  run("scope", {
    FIXES,
    FILES: JSON.stringify([
      { filename: "src/new", previous_filename: "src/a" },
    ]),
  });
  assert.equal(drafts().length, 1);
  run("scope", { FIXES: "[1]" }, false);
  assert.equal(drafts().length, 1);
});

test("a partial push or a protected instruction cannot create another draft", (t) => {
  const { cwd, run, drafts } = fixture(t);
  mkdirSync(join(cwd, "src"));
  writeFileSync(join(cwd, "src/a"), "text");
  writeFileSync(join(cwd, "src/AGENTS.md"), "instructions");
  run("patch", { REPORT: report(["src/a"], ["src/AGENTS.md"]) });
  run("scope", { FIXES: "[1]" }, false);
  run("scope", { PR_EXIT: "1" }, false);
  run("scope", {}, false);
  assert.equal(drafts().length, 1);
});

function focused(t: TestContext) {
  const repo = fixture(t);
  const path = "plugins/agent/ravn-core/skills/garden-it/scripts";
  const dest = join(repo.tmp, "ravn-core", path);
  mkdirSync(dest, { recursive: true });
  writeFileSync(
    join(dest, "measure.ts"),
    readFileSync(join(path, "measure.ts")),
  );

  return repo;
}

test("new installs require dispatch and a clean focused target skips the agent", (t) => {
  const { run } = focused(t);
  assert.deepEqual(Object.keys(workflow.on), ["workflow_dispatch"]);
  assert.equal(run("measure", { MEASURE: "" }), "work=true");
  assert.equal(run("measure", { MEASURE: "echo '[]'" }), "");

  for (const MEASURE of [
    "exit 1",
    "echo '[]'; exit 1",
    "echo invalid",
    "echo '[1]'",
    "echo '[\" \"]'",
    'echo \'["x","x"]\'',
  ]) {
    assert.equal(run("measure", { MEASURE }, false), "");
  }
});

for (const [name, after, pass] of [
  ["fewer findings", ["b"], true],
  ["target reached", [], true],
  ["no progress", ["a", "b"], false],
  ["lower count with a new finding", ["c"], false],
  ["malformed result", [null], false],
] as const) {
  test("focused patch with " + name, (t) => {
    const { run, cwd } = focused(t);
    const MEASURE = `if test -f change; then echo '${JSON.stringify(after)}'; else echo '["b","a"]'; fi`;
    const baseline = run("measure", { MEASURE });
    const BASELINE_SHA = baseline.split("\n")[0].slice("digest=".length);
    writeFileSync(join(cwd, "change"), "fix");

    const output = run(
      "patch",
      { MEASURE, BASELINE_SHA, REPORT: report(["change"]) },
      pass,
    );

    assert.equal(output, pass ? "fixes=[0]" : "");
  });
}

test("a moved default branch stops publication before any draft", (t) => {
  const { cwd, git, run, drafts } = fixture(t);
  mkdirSync(join(cwd, "src"));
  writeFileSync(join(cwd, "src/change"), "fix");
  run("patch", { REPORT: report(["src/change"]) });

  const moved = git(
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=test@example.org",
    "commit-tree",
    git("write-tree"),
    "-m",
    "moved",
  );

  git("update-ref", "refs/heads/main", moved);
  run("scope", {}, false);
  assert.deepEqual(drafts(), []);
});

test("a focused pass cannot substitute a baseline or split into several drafts", (t) => {
  const { cwd, run, tmp } = focused(t);
  const MEASURE = `if test -f a; then echo '[]'; else echo '["a","b"]'; fi`;

  const BASELINE_SHA = run("measure", { MEASURE })
    .split("\n")[0]
    .slice("digest=".length);

  writeFileSync(join(cwd, "a"), "fix");
  writeFileSync(join(cwd, "b"), "fix");
  run("patch", { MEASURE, BASELINE_SHA, REPORT: report(["a"], ["b"]) }, false);
  writeFileSync(join(tmp, "baseline.json"), '["other"]');
  run("patch", { MEASURE, BASELINE_SHA, REPORT: report(["a", "b"]) }, false);
});

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";

const script = resolve(
  "plugins/agent/ravn-core/skills/worktree-cleanup/scripts/audit.ts",
);

const root = realpathSync(mkdtempSync(join(tmpdir(), "worktree-audit-")));

const repo = join(root, "app");

const home = join(root, "home");

const bin = join(root, "bin");

const env = {
  ...process.env,
  HOME: home,
  CLAUDE_CONFIG_DIR: join(home, ".claude"),
  CODEX_HOME: join(home, ".codex"),
  PATH: `${bin}:${process.env.PATH}`,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};

function git(cwd: string, ...args: string[]) {
  const result = spawnSync("git", args, { cwd, env, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);

  return result.stdout;
}

function addWorktree(name: string, committed: boolean) {
  const path = join(root, name);
  git(repo, "worktree", "add", "-q", "-b", name, path);

  if (committed) {
    writeFileSync(join(path, `${name}.txt`), name);
    git(path, "add", ".");
    git(path, "commit", "-qm", name);
  }

  return path;
}

function audit(...args: string[]) {
  return spawnSync(process.execPath, [script, ...args], {
    env,
    encoding: "utf8",
  });
}

function transcript(path: string, mention: string, ageDays: number) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, `{"text":"edited ${mention}/file.ts"}\n`);
  const time = Date.now() / 1000 - ageDays * 86_400;
  utimesSync(path, time, time);
}

function rowsByName(stdout: string) {
  return new Map(
    stdout
      .trim()
      .split("\n")
      .slice(2)
      .map((line) => {
        const cells = line.split("\t");

        return [(cells[8] ?? "").slice(root.length + 1), cells] as const;
      }),
  );
}

before(() => {
  for (const dir of [repo, home, bin]) mkdirSync(dir);

  git(root, "init", "-q", "--bare", "-b", "main", "origin.git");
  git(repo, "init", "-q", "-b", "main");
  git(repo, "remote", "add", "origin", join(root, "origin.git"));
  writeFileSync(join(repo, "a.txt"), "a");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "first");
  git(repo, "push", "-q", "origin", "main");

  addWorktree("merged", false);
  addWorktree("squashed", true);
  addWorktree("open", true);
  addWorktree("closed-pr", true);
  addWorktree("teammate-open", true);
  addWorktree("unknown", true);
  const detached = join(root, "detached-unmerged");
  git(repo, "worktree", "add", "-q", "--detach", detached);
  writeFileSync(join(detached, "detached.txt"), "detached");
  git(detached, "add", ".");
  git(detached, "commit", "-qm", "detached");
  writeFileSync(join(addWorktree("edited", false), "a.txt"), "changed");
  writeFileSync(join(addWorktree("scratch", false), "note.txt"), "note");
  addWorktree("chat", false);
  addWorktree("chat-old", false);

  const project = `-${root.slice(1).replace(/[^A-Za-z0-9]/g, "-")}-app`;

  transcript(
    join(home, ".claude/projects", project, "session.jsonl"),
    join(root, "chat"),
    1,
  );
  transcript(
    join(home, ".codex/sessions/2026/01/01/rollout.jsonl"),
    join(root, "chat-old"),
    30,
  );
  transcript(
    join(home, ".claude/projects/-some-other-project/session.jsonl"),
    join(root, "merged"),
    1,
  );

  writeFileSync(
    join(bin, "gh"),
    `#!/bin/sh
if printf '%s\\n' "$@" | grep -qx -- '--author'; then
  echo '[{"number":7,"state":"MERGED","headRefName":"squashed"},{"number":8,"state":"OPEN","headRefName":"open"},{"number":9,"state":"CLOSED","headRefName":"closed-pr"}]'
else
  echo '[{"number":8,"state":"OPEN","headRefName":"open"},{"number":10,"state":"OPEN","headRefName":"teammate-open"}]'
fi
`,
  );
  chmodSync(join(bin, "gh"), 0o755);
});

after(() => rmSync(root, { recursive: true, force: true }));

test("each worktree gets the bucket its state calls for", () => {
  const { status, stdout, stderr } = audit(repo);
  assert.equal(status, 0, stderr);

  const buckets = [...rowsByName(stdout)].map(([name, cells]) => [
    name,
    cells[7],
  ]);

  assert.deepEqual(Object.fromEntries(buckets), {
    merged: "safe",
    squashed: "safe",
    open: "hold-open-pr",
    "closed-pr": "review",
    "teammate-open": "hold-open-pr",
    unknown: "review",
    "detached-unmerged": "review",
    edited: "hold-wip",
    scratch: "safe",
    chat: "verify-recent-chat",
    "chat-old": "safe",
  });
});

test("rows report the merge, edit, PR, and chat evidence", () => {
  const rows = rowsByName(audit("-b", "origin/main", repo).stdout);

  assert.equal(rows.get("merged")?.[2], "YES");
  assert.equal(rows.get("squashed")?.[2], "no");
  assert.equal(rows.get("squashed")?.[5], "#7/merged");
  assert.equal(rows.get("closed-pr")?.[5], "#9/closed");
  assert.equal(rows.get("teammate-open")?.[5], "#10/open");
  assert.equal(rows.get("detached-unmerged")?.[4], "detached");
  assert.equal(rows.get("edited")?.[3], "wip:1");
  assert.equal(rows.get("scratch")?.[3], "scratch:1");
  assert.match(rows.get("chat-old")?.[6] ?? "", /^\d{4}-\d\d-\d\d$/);
  assert.equal(rows.get("merged")?.[6], "-");
});

test("falls back to Node sizing when du is unavailable", () => {
  const noDuBin = join(root, "bin-no-du");
  mkdirSync(noDuBin, { recursive: true });
  writeFileSync(join(noDuBin, "du"), "#!/bin/sh\nexit 127\n");
  chmodSync(join(noDuBin, "du"), 0o755);

  const result = spawnSync(process.execPath, [script, repo], {
    env: { ...env, PATH: `${noDuBin}:${env.PATH}` },
    encoding: "utf8",
  });

  assert.equal(result.status, 0, result.stderr);

  for (const [, cells] of rowsByName(result.stdout)) {
    assert.match(cells[0] ?? "", /^\d+(\.\d+)?[MG]$/);
  }
});

test("falls back to local main when no origin ref exists", () => {
  const localOnly = join(root, "local-only");
  mkdirSync(localOnly, { recursive: true });
  git(localOnly, "init", "-q", "-b", "main");
  writeFileSync(join(localOnly, "a.txt"), "a");
  git(localOnly, "add", ".");
  git(localOnly, "commit", "-qm", "init");

  const result = audit(localOnly);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^# base: main\n/);
});

test("the audit leaves worktrees and files as they were", () => {
  const list = git(repo, "worktree", "list");
  audit(repo);

  assert.equal(git(repo, "worktree", "list"), list);
  assert.match(git(join(root, "edited"), "status", "--porcelain"), /a\.txt/);
  assert.match(git(join(root, "scratch"), "status", "--porcelain"), /note/);
});

test("bad input exits non-zero", () => {
  assert.equal(audit("--nope").status, 2);
  assert.equal(audit(root).status, 1);
  assert.equal(audit("-b", "origin/missing", repo).status, 1);
});

#!/usr/bin/env node
// Read-only audit of a repo's git worktrees. Prints a tab-separated table,
// largest first, with a suggested bucket for each worktree. Never deletes.
//
// Adapted from pstack worktree-audit.sh, MIT License, Copyright (c) 2026
// Lauren Tan. See ../LICENSE.txt.
import { spawnSync } from "node:child_process";
import {
  closeSync,
  lstatSync,
  openSync,
  readdirSync,
  readSync,
  realpathSync,
  statSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const usage = `Usage: audit.ts [-b|--base <ref>] [repo-path]
  repo-path  defaults to the current repo
  -b         ref the MERGED column checks against, such as origin/integration.
             Defaults to origin/HEAD, origin/main, origin/master, then local
             main or master. Pass it when PRs merge into another branch.`;

const dayMs = 86_400_000;

const recentDays = 4;

type Worktree = { worktree: string; locked: boolean };

type PullRequest = { number: number; state: string; headRefName: string };

function fail(message: string, code: number): never {
  console.error(message);
  process.exit(code);
}

function run(command: string, args: string[], cwd?: string) {
  const { status, stdout } = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });

  return { ok: status === 0, out: (stdout ?? "").trimEnd() };
}

function options() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        base: { type: "string", short: "b" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    return fail(
      `error: ${error instanceof Error ? error.message : error}\n${usage}`,
      2,
    );
  }
}

function resolveBase(repo: string, requested: string | undefined) {
  const resolves = (ref: string) =>
    run("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], repo)
      .ok;

  const originHead = run(
    "git",
    ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"],
    repo,
  ).out;

  const base =
    requested ??
    [originHead, "origin/main", "origin/master", "main", "master"].find(
      (ref) => ref !== "" && resolves(ref),
    );

  if (base === undefined) {
    return fail(
      "error: no base ref (origin/HEAD, origin/main, origin/master all missing); pass -b <ref>",
      1,
    );
  }

  if (requested === undefined) {
    console.error(`warn: no -b given; MERGED checks against ${base}`);
  }

  // Best effort: a stale base is fine for a first pass. The explicit refspec
  // creates the ref even in a single-branch clone.
  if (base.startsWith("origin/")) {
    const branch = base.slice("origin/".length);

    const fetched = run(
      "git",
      [
        "fetch",
        "--quiet",
        "origin",
        `+refs/heads/${branch}:refs/remotes/${base}`,
      ],
      repo,
    );

    if (!fetched.ok) {
      console.error(
        `warn: could not fetch ${base}; merged column may be stale`,
      );
    }
  }

  return resolves(base) ? base : fail(`error: base ref not found: ${base}`, 1);
}

function pullRequests(repo: string): PullRequest[] {
  const fields = "number,state,headRefName";

  const open = run(
    "gh",
    ["pr", "list", "--state", "open", "--limit", "1000", "--json", fields],
    repo,
  );

  const mine = run(
    "gh",
    [
      "pr",
      "list",
      "--author",
      "@me",
      "--state",
      "all",
      "--limit",
      "1000",
      "--json",
      fields,
    ],
    repo,
  );

  if (!open.ok && !mine.ok) {
    console.error("warn: gh could not list PRs; the PR column is empty");

    return [];
  }

  if (!open.ok || !mine.ok) {
    console.error(
      "warn: gh PR list was partial; the PR column may be incomplete",
    );
  }

  const parsed = (result: { ok: boolean; out: string }): PullRequest[] =>
    result.ok && result.out !== "" ? JSON.parse(result.out) : [];

  // The first list adds open PRs by other authors, the second your merged and
  // closed ones. A PR in both is harmless: inspect picks one match by state.
  return [...parsed(open), ...parsed(mine)];
}

function dirBytes(dir: string): number {
  let total = 0;

  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);

      try {
        total += entry.isDirectory() ? dirBytes(full) : lstatSync(full).size;
      } catch {
        // Ignore vanished or unreadable entries while sizing.
      }
    }
  } catch {
    return 0;
  }

  return total;
}

function sizeKib(worktree: string): number {
  const du = run("du", ["-sk", worktree]);

  if (du.ok) {
    const parsed = Number(du.out.split("\t")[0]);

    if (Number.isFinite(parsed)) return parsed;
  }

  return Math.ceil(dirBytes(worktree) / 1024);
}

function filesUnder(dir: string): string[] {
  try {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(jsonl?|txt)$/.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name));
  } catch {
    return [];
  }
}

// Claude Code, Pi, and Cursor name a session folder after its working
// directory. Read only this repo's folders, not chats from other projects.
// Codex files sessions by date, so all of them are searched.
function transcripts(paths: string[]) {
  const slug = (path: string) =>
    path.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const slugs = paths.map(slug);

  const projectDirs = (root: string) => {
    try {
      return readdirSync(root)
        .filter((name) => slugs.some((prefix) => slug(name).startsWith(prefix)))
        .map((name) => join(root, name));
    } catch {
      return [];
    }
  };

  const home = homedir();
  const claude = process.env.CLAUDE_CONFIG_DIR ?? join(home, ".claude");
  const codex = process.env.CODEX_HOME ?? join(home, ".codex");

  return [
    ...projectDirs(join(claude, "projects")),
    ...projectDirs(join(home, ".pi", "agent", "sessions")),
    ...projectDirs(join(home, ".cursor", "projects")),
    join(codex, "sessions"),
  ]
    .flatMap(filesUnder)
    .map((file) => ({ file, mtime: statSync(file).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
}

// Longest text before a path that includesPath reads, such as a quoted cd target.
const leadBytes = 8;

// A path counts as used when a slash or closing quote follows it, or when it is
// the target of cd or -C. A bare path does not: git worktree list prints every
// one. The next byte also keeps app-482 from matching app-482-r37.
function includesPath(window: Buffer, path: Buffer) {
  for (
    let at = window.indexOf(path);
    at !== -1;
    at = window.indexOf(path, at + 1)
  ) {
    const end = at + path.length;
    const next = window.toString("latin1", end, end + 1);

    if (next === "/" || next === '"') return true;

    const lead = window.toString("latin1", Math.max(0, at - leadBytes), at);

    // Quotes are escaped (\x22, \x27) so SkillSpector can parse this file.
    if (/^[^\w.-]$/.test(next) && /(?:cd|-C) +\\?[\x22\x27]?$/.test(lead))
      return true;
  }

  return false;
}

function mentioned(file: string, worktrees: string[]) {
  const needles = worktrees.map((worktree) => ({
    worktree,
    patterns: [worktree, JSON.stringify(worktree).slice(1, -1)].map((pattern) =>
      Buffer.from(pattern),
    ),
  }));

  // A path cut off by the end of a chunk is read again with the text around it.
  const overlap =
    leadBytes +
    1 +
    Math.max(
      ...needles.flatMap(({ patterns }) => patterns.map((p) => p.length)),
    );

  const found = new Set<string>();
  const chunk = Buffer.alloc(4 * 1024 * 1024 + overlap);
  const fd = openSync(file, "r");
  let kept = 0;

  try {
    for (;;) {
      const read = readSync(fd, chunk, kept, chunk.length - kept, null);

      if (read === 0) break;

      const window = chunk.subarray(0, kept + read);

      for (const { worktree, patterns } of needles) {
        if (patterns.some((pattern) => includesPath(window, pattern)))
          found.add(worktree);
      }

      kept = Math.min(overlap, window.length);
      window.copyWithin(0, window.length - kept);
    }
  } finally {
    closeSync(fd);
  }

  return found;
}

function lastChats(mainWorktree: string, worktrees: string[]) {
  const last = new Map<string, number>();

  for (const { file, mtime } of transcripts([mainWorktree, ...worktrees])) {
    const missing = worktrees.filter((worktree) => !last.has(worktree));

    if (missing.length === 0) break;

    for (const worktree of mentioned(file, missing)) last.set(worktree, mtime);
  }

  return last;
}

// String concatenation in places: SkillSpector reads some template literals as
// shell backticks and then reports this file as only partly scanned.
function inspect(
  { worktree, locked }: Worktree,
  base: string,
  prs: PullRequest[],
  lastChat: number | undefined,
) {
  const git = (...args: string[]) => run("git", args, worktree);
  const head = git("rev-parse", "HEAD").out;
  const committed = Number(git("log", "-1", "--format=%ct", "HEAD").out);
  const kib = sizeKib(worktree);

  // A squash-merged branch is not an ancestor of the base, so PR state is the
  // real signal. This catches only fast-forward and rebase merges.
  const merged = git("merge-base", "--is-ancestor", head, base).ok;

  const result = git("status", "--porcelain", "--untracked-files=normal");
  const status = result.out.split("\n").filter((line) => line !== "");

  const tracked = status.filter((line) => !line.startsWith("??")).length;

  const dirty = !result.ok
    ? "wip:?"
    : status.length === 0
      ? "clean"
      : tracked > 0
        ? `wip:${tracked}`
        : "scratch:" + status.length;

  const branch = git("symbolic-ref", "--quiet", "--short", "HEAD").out;

  const upstream = git(
    "rev-parse",
    "--verify",
    `refs/remotes/origin/${branch}`,
  );

  const ahead = upstream.ok
    ? Number(git("rev-list", "--count", upstream.out + "..HEAD").out)
    : 0;

  const remote =
    branch === ""
      ? "detached"
      : !upstream.ok
        ? "no-remote"
        : upstream.out === head
          ? "pushed"
          : ahead > 0
            ? `ahead${ahead}`
            : "behind";

  const branchPrs =
    branch === ""
      ? []
      : prs.filter(({ headRefName }) => headRefName === branch);

  const pr =
    branchPrs.find(({ state }) => state.toLowerCase() === "open") ??
    branchPrs.find(({ state }) => state.toLowerCase() === "merged") ??
    branchPrs[0];

  const state = pr?.state.toLowerCase();

  const recent =
    lastChat !== undefined &&
    Math.floor((Date.now() - lastChat) / dayMs) <= recentDays;

  const bucket = locked
    ? "hold-locked"
    : dirty.startsWith("wip:")
      ? "hold-wip"
      : state === "open"
        ? "hold-open-pr"
        : recent
          ? "verify-recent-chat"
          : merged || state === "merged"
            ? "safe"
            : "review";

  return {
    kib,
    row: [
      kib >= 1024 * 1024
        ? (kib / 1024 / 1024).toFixed(1) + "G"
        : Math.ceil(kib / 1024) + "M",
      committed > 0
        ? Math.floor((Date.now() - committed * 1000) / dayMs) + "d"
        : "?",
      merged ? "YES" : "no",
      dirty,
      remote,
      pr === undefined ? "-" : `#${pr.number}/${state}`,
      lastChat === undefined
        ? "-"
        : new Date(lastChat).toISOString().slice(0, 10),
      bucket,
      worktree,
    ],
  };
}

const { values, positionals } = options();

if (values.help) {
  console.log(usage);
  process.exit(0);
}

const requested = positionals[0] ?? process.cwd();

const top = run("git", ["-C", requested, "rev-parse", "--show-toplevel"]);

if (!top.ok) fail("error: not a git repo: " + requested, 1);

const repo = realpathSync(top.out);

const base = resolveBase(repo, values.base);

// The first entry is the main worktree. Everything else is a candidate.
const [main, ...worktrees] = run(
  "git",
  ["worktree", "list", "--porcelain"],
  repo,
)
  .out.split("\n\n")
  .map((entry): Worktree => {
    const [first = "", ...attributes] = entry.split("\n");

    return {
      worktree: first.slice("worktree ".length),
      locked: attributes.some((line) => /^locked( |$)/.test(line)),
    };
  });

const prs = pullRequests(repo);

const chats = lastChats(
  main?.worktree || repo,
  worktrees.map(({ worktree }) => worktree),
);

console.log("# base: " + base);

console.log(
  "SIZE\tAGE\tMERGED\tDIRTY\tREMOTE\tPR\tLAST_CHAT\tBUCKET\tWORKTREE",
);

const rows = worktrees
  .map((entry) => inspect(entry, base, prs, chats.get(entry.worktree)))
  .sort((a, b) => b.kib - a.kib);

for (const { row } of rows) console.log(row.join("\t"));

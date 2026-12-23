// Runs one headless Claude Code turn against this checkout's ravn-core skills
// and fails when the installed plugin was used instead. Ravn's managed settings
// force the released plugin on, and no flag, --plugin-dir included, replaces it.
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";

const usage = `usage: live-claude.ts <scratch-repo> <prompt> [--resume <session-id>] [--model <model>] [--allowed-tools <list>]`;

function fail(message: string, code = 1): never {
  console.error(message);
  process.exit(code);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    resume: { type: "string" },
    model: { type: "string" },
    "allowed-tools": {
      type: "string",
      default: "Bash Read Write Edit Glob Grep Skill Agent WebFetch WebSearch",
    },
  },
});

const [target, request] = positionals;

if (target === undefined || request === undefined) fail(usage, 64);

const plugin = join(import.meta.dirname, "../../../../plugins/agent/ravn-core");

const git = (...args: string[]) =>
  spawnSync("git", ["-C", target, ...args], { encoding: "utf8" }).stdout.trim();

const top = git("rev-parse", "--show-toplevel");

if (top === "") fail(`not a git repo: ${target}`, 64);

const work = realpathSync(top);

if (realpathSync(plugin).startsWith(work + sep))
  fail(`refusing to install skills into the checkout under test: ${work}`, 64);

// Skills and agents go in as project files, which load beside the installed
// plugin under their bare names.
const excludes = resolve(
  target,
  git("rev-parse", "--git-path", "info/exclude"),
);

mkdirSync(dirname(excludes), { recursive: true });

for (const kind of ["skills", "agents"]) {
  for (const name of readdirSync(join(plugin, kind))) {
    const path = join(".claude", kind, name);
    rmSync(join(work, path), { recursive: true, force: true });
    cpSync(join(plugin, kind, name), join(work, path), { recursive: true });

    if (git("check-ignore", path) === "")
      appendFileSync(excludes, `\n/.claude/${kind}/${name}\n`);
  }
}

// The user's form, /ravn-core:<skill>, would run the installed copy.
const prompt = request.replace(/^\/ravn-core:/, "/");

const asked = /^\/([\w-]+)/.exec(prompt)?.[1];

const agents = readdirSync(join(plugin, "agents")).map((file) =>
  basename(file, ".md"),
);

const run = spawnSync(
  "claude",
  [
    "-p",
    "--setting-sources",
    "project",
    "--output-format",
    "stream-json",
    "--verbose",
    ...(values.resume === undefined ? [] : ["--resume", values.resume]),
    ...(values.model === undefined ? [] : ["--model", values.model]),
    "--disallowedTools",
    "Skill(ravn-core:*)",
    ...agents.map((name) => `Agent(ravn-core:${name})`),
    "--allowedTools",
    values["allowed-tools"],
  ],
  {
    cwd: work,
    // --allowedTools takes every argument after it, so the prompt goes on stdin.
    input: prompt,
    encoding: "utf8",
    maxBuffer: Number.POSITIVE_INFINITY,
  },
);

process.stdout.write(run.stdout ?? "");

process.stderr.write(run.stderr ?? "");

if (run.error) fail(`could not run claude: ${run.error.message}`);

if (run.status !== 0) fail(`claude exited ${run.status}`, run.status ?? 1);

const event = z.object({ session_id: z.string().optional() });

const session = run.stdout
  .split("\n")
  .filter((line) => line !== "")
  .map((line) => event.parse(JSON.parse(line)).session_id)
  .findLast((id) => id !== undefined);

// Only the saved session records which folder each skill came from. The output
// stream leaves it out for a skill the prompt named.
const projects = join(
  process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"),
  "projects/*",
);

const [saved, ...subagents] = [
  ...globSync(join(projects, `${session}.jsonl`)),
  ...globSync(join(projects, `${session}`, "subagents/*.jsonl")),
];

if (saved === undefined)
  fail(`INVALID: no saved session ${session}, so nothing shows what loaded`);

// Tool output can quote the same words. Only a real load is a meta message.
const skillLoad = z.object({
  type: z.literal("user"),
  isMeta: z.literal(true),
  message: z.object({ content: z.array(z.object({ text: z.string() })) }),
});

const loaded = [
  ...new Set(
    [saved, ...subagents]
      .flatMap((file) => readFileSync(file, "utf8").split("\n"))
      .filter((line) => line.includes("Base directory for this skill: "))
      .flatMap((line) => {
        const text = skillLoad.safeParse(JSON.parse(line)).data?.message
          .content[0]?.text;

        return (
          /^Base directory for this skill: (.+)/.exec(text ?? "")?.[1] ?? []
        );
      }),
  ),
];

const outside = loaded.filter((path) => !path.startsWith(work + sep));

if (outside.length > 0)
  fail(`INVALID: a skill loaded from outside ${work}:\n${outside.join("\n")}`);

if (
  asked !== undefined &&
  !loaded.includes(join(work, ".claude/skills", asked))
)
  fail(`INVALID: /${asked} did not load from this checkout`);

console.error(
  `VALID session ${session}; skills loaded from this checkout: ${loaded.map((path) => basename(path)).join(", ") || "none"}`,
);

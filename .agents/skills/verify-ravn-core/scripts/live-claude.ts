// Runs one headless Claude Code turn against this checkout's ravn-core skills
// and fails when the installed plugin was used instead. Ravn's managed settings
// force the released plugin on, and no flag, --plugin-dir included, replaces it.
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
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

// Managed plugins still run their hooks. Inject the checkout's reminder only
// when absent, and refuse to mix two versions of it in the same comparison.
const sources = ["--setting-sources", "project"];

const hookFile = join("hooks", "hooks.json");

const localHooks = join(plugin, hookFile);

const onStart = (path: string) =>
  z
    .array(z.json())
    .optional()
    .parse(JSON.parse(readFileSync(path, "utf8")).hooks?.SessionStart);

function hookSettings() {
  const list = spawnSync("claude", [...sources, "plugin", "list", "--json"], {
    cwd: work,
    encoding: "utf8",
  });

  if (list.status !== 0) fail("INVALID: could not list Claude plugins");

  const installed = z.object({
    id: z.string().startsWith("ravn-core@"),
    enabled: z.literal(true),
    installPath: z.string(),
    readFromFolder: z.string().nullish(),
  });

  let found = false;

  for (const entry of JSON.parse(list.stdout)) {
    const match = installed.safeParse(entry).data;

    if (!match) continue;

    const path = join(match.readFromFolder ?? match.installPath, hookFile);

    const active = existsSync(path) && onStart(path);

    if (!active) continue;

    if (found || !isDeepStrictEqual(active, onStart(localHooks)))
      fail("INVALID: conflicting installed ravn-core SessionStart hooks");

    found = true;
  }

  return found ? [] : ["--settings", localHooks];
}

const run = spawnSync(
  "claude",
  [
    "-p",
    ...sources,
    ...hookSettings(),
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

const lines = [saved, ...subagents].flatMap((file) =>
  readFileSync(file, "utf8").split("\n"),
);

// A blocked Skill call can fall back to reading the released files directly.
// Reject lookups in tool inputs, including a subagent's. Quoted output is safe.
const cachePath = /plugins\/cache\/[^/\s]+\/ravn-core(?:\/|["'\s]|$)/;

const lookup = z.object({
  type: z.literal("tool_use"),
  name: z.enum(["Bash", "Read", "Glob", "Grep"]),
  input: z.object({
    command: z.string().optional(),
    file_path: z.string().optional(),
    pattern: z.string().optional(),
    path: z.string().optional(),
  }),
});

const assistant = z.object({
  type: z.literal("assistant"),
  message: z.object({ content: z.array(z.unknown()) }),
});

for (const line of lines) {
  if (!line.includes("plugins/cache/")) continue;
  const blocks = assistant.safeParse(JSON.parse(line)).data?.message.content;

  for (const block of blocks ?? []) {
    const call = lookup.safeParse(block).data;

    if (!call) continue;
    const { command, file_path, pattern, path } = call.input;
    const targets = [command, file_path, path];

    if (call.name === "Glob") targets.push(pattern);

    if (targets.some((value) => cachePath.test(value ?? "")))
      fail("INVALID: tool targeted the installed ravn-core cache");
  }
}

// Tool output can quote the same words. Only a real load is a meta message.
const skillLoad = z.object({
  type: z.literal("user"),
  isMeta: z.literal(true),
  message: z.object({ content: z.array(z.object({ text: z.string() })) }),
});

const loaded = [
  ...new Set(
    lines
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

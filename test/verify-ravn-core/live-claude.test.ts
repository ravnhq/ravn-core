import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, test } from "node:test";

const script = resolve(
  ".agents/skills/verify-ravn-core/scripts/live-claude.ts",
);

const installed = "/home/me/.claude/plugins/cache/ravn/ravn-core/0.1.0/skills";

let root: string;

let work: string;

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "live-claude-")));
  work = join(root, "work");

  for (const dir of ["work", "bin", "config/projects/work/s1/subagents"])
    mkdirSync(join(root, dir), { recursive: true });

  spawnSync("git", ["init", "-q", work]);

  // Stands in for claude: records its prompt and reports session s1.
  writeFileSync(join(root, "plugins"), "[]");
  writeFileSync(
    join(root, "bin/claude"),
    `#!/bin/sh
if [ "$3" = plugin ]; then cat "${root}/plugins"; exit; fi
cat > "${root}/prompt"
printf '%s\\n' "$@" > "${root}/args"
echo '{"type":"result","session_id":"s1"}'
`,
  );
  chmodSync(join(root, "bin/claude"), 0o755);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

const load = (dir: string) => ({
  type: "user",
  isMeta: true,
  message: {
    content: [
      {
        type: "text",
        text: `Base directory for this skill: ${dir}\n\n# Skill`,
      },
    ],
  },
});

function session(file: string, ...entries: object[]) {
  writeFileSync(
    join(root, "config/projects/work", file),
    entries.map((entry) => `${JSON.stringify(entry)}\n`).join(""),
  );
}

function live(prompt: string, target = work) {
  return spawnSync(process.execPath, [script, target, prompt], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${join(root, "bin")}:${process.env.PATH}`,
      CLAUDE_CONFIG_DIR: join(root, "config"),
    },
  });
}

test("a run on this checkout's skill passes and leaves the repo clean", () => {
  session("s1.jsonl", load(join(work, ".claude/skills/ship-this")));

  const { status, stderr } = live("/ravn-core:ship-this add a flag");

  assert.equal(status, 0, stderr);
  assert.equal(
    readFileSync(join(root, "prompt"), "utf8"),
    "/ship-this add a flag",
  );
  assert.ok(existsSync(join(work, ".claude/skills/ship-this/SKILL.md")));
  assert.ok(existsSync(join(work, ".claude/agents/verifier.md")));
  const args = readFileSync(join(root, "args"), "utf8").split("\n");
  assert.equal(
    args[args.indexOf("--settings") + 1],
    resolve("plugins/agent/ravn-core/hooks/hooks.json"),
  );
  assert.ok(!existsSync(join(work, ".claude/settings.json")));
  assert.equal(
    spawnSync("git", ["-C", work, "status", "--porcelain"], {
      encoding: "utf8",
    }).stdout,
    "",
  );
});

test("Claude gets the reminder once even with the same plugin installed", () => {
  session("s1.jsonl");

  const plugin = {
    id: "ravn-core@ravn",
    enabled: true,
    installPath: join(root, "cache"),
    readFromFolder: resolve("plugins/agent/ravn-core"),
  };

  writeFileSync(join(root, "plugins"), JSON.stringify([plugin]));
  const result = live("list files");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!readFileSync(join(root, "args"), "utf8").includes("--settings"));
});

test("a stale activation hook stops the comparison before a model call", () => {
  const plugin = { id: "ravn-core@ravn", enabled: true, installPath: root };
  mkdirSync(join(root, "hooks"));
  writeFileSync(
    join(root, "hooks/hooks.json"),
    JSON.stringify({ hooks: { SessionStart: [{ hooks: [] }] } }),
  );
  writeFileSync(join(root, "plugins"), JSON.stringify([plugin]));
  assert.equal(live("list files").status, 1);
  assert.ok(!existsSync(join(root, "prompt")));
});

test("a run that loads the installed plugin fails", () => {
  session("s1.jsonl", load(`${installed}/ship-this`));
  assert.equal(live("add a flag").status, 1);
});

test("a subagent that loads the installed plugin fails the run", () => {
  session("s1.jsonl", load(join(work, ".claude/skills/ship-this")));
  session("s1/subagents/agent-1.jsonl", load(`${installed}/why`));
  assert.equal(live("/ship-this add a flag").status, 1);
});

function call(name: string, input: Record<string, string>) {
  return {
    type: "assistant",
    message: { content: [{ type: "tool_use", name, input }] },
  };
}

test("a shell lookup in the installed cache invalidates an unprompted trial", () => {
  session(
    "s1.jsonl",
    call("Bash", {
      command:
        "grep name ~/.claude/plugins/cache/ravn/ravn-core/*/skills/*/SKILL.md",
    }),
  );
  assert.equal(live("which workflow fits?").status, 1);
});

test("a subagent reading the cached skill directly invalidates the trial", () => {
  session("s1.jsonl", load(join(work, ".claude/skills/ship-this")));
  session(
    "s1/subagents/agent-1.jsonl",
    call("Read", { file_path: `${installed}/why/SKILL.md` }),
  );
  assert.equal(live("/ship-this add a flag").status, 1);
});

test("reading the project copy still passes when the reply mentions the cache", () => {
  session(
    "s1.jsonl",
    call("Read", { file_path: join(work, ".claude/skills/why/SKILL.md") }),
    call("Grep", { pattern: installed, path: work }),
    {
      type: "assistant",
      message: { content: [{ type: "text", text: installed }] },
    },
  );
  assert.equal(live("why is this here?").status, 0);
});

test("a requested skill that never loads fails the run", () => {
  session("s1.jsonl", { type: "user", message: { content: "hello" } });
  assert.equal(live("/ship-this add a flag").status, 1);
});

test("a run without a saved session fails", () => {
  assert.equal(live("add a flag").status, 1);
});

test("an unprompted run passes when no skill loads, even if output quotes a load", () => {
  session("s1.jsonl", {
    type: "user",
    message: {
      content: [
        {
          type: "tool_result",
          content: `Base directory for this skill: ${installed}/why`,
        },
      ],
    },
  });
  assert.equal(live("list the branches").status, 0);
});

test("the checkout under test is never the scratch repo", () => {
  assert.equal(live("/ship-this add a flag", resolve(".")).status, 64);
  assert.ok(!existsSync(join(root, "prompt")));
});

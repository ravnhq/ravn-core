import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { parse } from "yaml";
import plugin from "../../plugins/agent/ravn-core/bb/server.ts";
import { activationReminder } from "../../plugins/agent/ravn-core/hooks/activation.ts";

const skillsDir = join(
  import.meta.dirname,
  "../../plugins/agent/ravn-core/skills",
);

const shipped = readdirSync(skillsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name)
  .sort();

type Agents = BbPluginApi["agents"];

type Configure = Parameters<Agents["configure"]>[0];

type Tool = Parameters<Agents["registerTool"]>[0];

type Picker = Parameters<BbPluginApi["ui"]["registerMentionProvider"]>[0];

function start(threadProvider = "bb-harness") {
  const configured: Configure[] = [];
  const tools: Tool[] = [];
  const pickers: Picker[] = [];

  const host = {
    agents: {
      configure: (callback: Configure) => configured.push(callback),
      registerTool: (tool: Tool) => tools.push(tool),
    },
    ui: { registerMentionProvider: (picker: Picker) => pickers.push(picker) },
    sdk: { threads: { get: async () => ({ providerId: threadProvider }) } },
  };

  // SAFETY: the plugin uses only the members stubbed above.
  plugin(host as never);

  return { configure: configured[0], tool: tools[0], picker: pickers[0] };
}

const configure = (id: string) =>
  // SAFETY: the plugin reads only the provider ID from the context.
  start().configure({ provider: { id } } as never);

test("a bb harness thread is told every skill and which ones need a request", () => {
  const { instructions = "", tools } = configure("bb-harness");

  assert.deepEqual(tools, ["ravn_core_skill"]);
  assert.equal(instructions.split(activationReminder).length, 2);

  const [automatic, onRequest] = instructions.split("Load these only when");

  const named = (text: string) =>
    [...text.matchAll(/^- ([a-z-]+): \S/gm)].map(([, name]) => name);

  assert.deepEqual([...named(automatic), ...named(onRequest)].sort(), shipped);

  for (const name of named(onRequest)) {
    const source = readFileSync(join(skillsDir, name, "SKILL.md"), "utf8");
    const header = parse(source.split(/^---$/m)[1]);
    assert.equal(header["disable-model-invocation"], true, name);
  }

  assert.ok(named(automatic).includes("how"));
  assert.ok(named(onRequest).includes("ship-this"));
});

test("other agents in bb get nothing from the plugin", () => {
  for (const id of ["claude-code", "codex", "pi", "acp-grok"]) {
    const { instructions, skills, tools } = configure(id);
    assert.deepEqual({ skills, tools }, { skills: [], tools: [] }, id);
    assert.ok(!instructions, id);
  }

  const manifest = JSON.parse(
    readFileSync(join(skillsDir, "../package.json"), "utf8"),
  );

  // bb would list manifest skills in every agent's slash menu.
  assert.deepEqual(manifest.bb.skills, []);
});

test("the skill tool reads a skill and its references, and nothing outside it", async () => {
  const { tool } = start();

  const read = async (input: { name: string; file?: string }) =>
    // SAFETY: the tool ignores the call context.
    String(
      await tool.execute({ file: "SKILL.md", ...input }, undefined as never),
    );

  const skill = await read({ name: "bug-fix" });
  assert.match(skill, /# Bug Fix/);
  assert.ok(skill.includes(join("skills", "bug-fix")));

  assert.match(
    await read({ name: "bad-test-terminator", file: "references/prune.md" }),
    /\w/,
  );

  for (const input of [
    { name: "missing" },
    { name: ".." },
    { name: "bug-fix", file: "../how/SKILL.md" },
    { name: "bug-fix", file: "/etc/hosts" },
  ]) {
    await assert.rejects(read(input), JSON.stringify(input));
  }
});

test("the $ picker offers skills in bb harness threads and attaches the whole skill", async () => {
  const search = async (provider: string, threadId: string | null) => {
    const { picker } = start(provider);
    assert.deepEqual(picker.triggers, ["$"]);

    return picker.search({
      trigger: "$",
      query: "ship",
      projectId: null,
      threadId,
      experimental_signal: new AbortController().signal,
    });
  };

  const ids = (items: { id: string }[]) => items.map(({ id }) => id);
  assert.deepEqual(ids(await search("bb-harness", "thr_1")), ["ship-this"]);
  assert.deepEqual(ids(await search("bb-harness", null)), ["ship-this"]);
  assert.deepEqual(await search("codex", "thr_1"), []);

  const { picker } = start();
  const { context } = await picker.resolve("ship-this");

  const source = readFileSync(join(skillsDir, "ship-this", "SKILL.md"), "utf8");
  assert.ok(context.includes(source));
  await assert.rejects(async () => picker.resolve("../how"));
});

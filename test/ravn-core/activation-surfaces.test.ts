import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";

function runPlugin(script: string) {
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import assert from "node:assert/strict";
       import { activationReminder } from "./hooks/activation.ts";
       ${script}`,
    ],
    { cwd: join(import.meta.dirname, "../../plugins/agent/ravn-core") },
  );
}

test("Pi preserves the prompt and adds one reminder only for usable skills", () => {
  runPlugin(`
    import activate from "./pi/activation.ts";
    const hooks = new Map();
    activate({ on: (name, handler) => hooks.set(name, handler) });
    const start = hooks.get("before_agent_start");
    const run = async (overrides, messageType = "user") => {
      const options = {
        appendSystemPrompt: "Existing",
        selectedTools: ["read"],
        skills: [{ disableModelInvocation: false }],
        ...overrides,
      };
      const event = {
        messageType,
        get systemPrompt() { return options.sections?.addendum || options.appendSystemPrompt; },
        systemPromptOptions: options,
      };
      assert.equal(await start(event), undefined);
      assert.equal(await start(event), undefined);
      return event.systemPrompt;
    };
    const expected = "Existing\\n\\n" + activationReminder;
    assert.equal(await run({}), expected);
    assert.equal(await run({ sections: { addendum: "Other extension" } }),
      "Other extension\\n\\n" + activationReminder);
    assert.equal(await run({ sections: { addendum: activationReminder } }), activationReminder);
    assert.equal(await run({ appendSystemPrompt: "" }), activationReminder);
    assert.equal(await run({ selectedTools: ["bash"] }), expected);
    assert.equal(await run({ selectedTools: [] }), "Existing");
    assert.equal(await run({ skills: [] }), "Existing");
    assert.equal(await run({ skills: [{ disableModelInvocation: true }] }), "Existing");
    assert.equal(await run({ forceSystemPrompt: "Custom" }), "Existing");
    assert.equal(await run({}, "custom"), "Existing");
    assert.equal(await start({ messageType: "user", systemPrompt: "Legacy" }), undefined);
  `);
});

test("OpenCode reminds ordinary sessions once and skips Promptify and disabled skills", () => {
  runPlugin(`
    import plugin from "ravn-core";
    const hooks = new Map();
    const skills = new Map();
    const commands = new Map();
    const child = Promise.withResolvers();
    let transformSkills;
    const editor = {
      get: id => skills.get(id),
      add: skill => skills.set(skill.id, skill),
      list: () => [...skills.values()],
    };
    await plugin.setup({
      skill: { transform(fn) { transformSkills = fn; fn(editor); } },
      command: { transform: fn => fn({ add: cmd => commands.set(cmd.name, cmd) }) },
      tool: { hook() {} },
      rpc: { register() {} },
      session: {
        hook: (name, fn) => hooks.set(name, fn),
        get: async () => ({}),
        context: async () => [],
        create: async () => ({ id: "helper" }),
        async prompt({ sessionID }) { child.resolve(render(sessionID)); },
        async wait() {},
        async interrupt() {},
        async remove() {},
      },
    });
    async function render(sessionID, tools = { skill: {} }) {
      const system = [{ type: "text", text: "Existing" }];
      const context = hooks.get("context");
      await context({ sessionID, system, tools });
      await context({ sessionID, system, tools });
      return system.map(part => part.text);
    }
    assert.deepEqual(await render("parent"), ["Existing", activationReminder]);
    assert.deepEqual(await render("parent", {}), ["Existing"]);
    assert.equal(skills.get("promptify").autoinvoke, false);
    await commands.get("promptify").execute({ sessionID: "parent", prompt: { text: "Plan" } });
    assert.deepEqual(await child.promise, ["Existing"]);
    for (const skill of skills.values()) skill.autoinvoke = false;
    transformSkills(editor);
    assert.deepEqual(await render("parent"), ["Existing"]);
  `);
});

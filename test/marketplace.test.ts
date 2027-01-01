import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  globSync,
  statSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { isBuiltin } from "node:module";
import { isStringLiteral } from "typescript/unstable/ast";
import { API } from "typescript/unstable/sync";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { test } from "node:test";
import MarkdownIt from "markdown-it";
import { parse } from "yaml";
import { z } from "zod";
import { activationReminder } from "../plugins/agent/ravn-core/hooks/activation.ts";
import { runtimeSkillsDirectory } from "../plugins/agent/ravn-core/opencode/skill-directory.ts";
import { pluginDirs, tiers } from "../scripts/plugins.ts";

const repoDir = join(import.meta.dirname, "..");

const pluginsDir = join(repoDir, "plugins");

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

const marketplace = readJson(
  join(repoDir, ".claude-plugin", "marketplace.json"),
);

const plugins = pluginDirs(pluginsDir);

const pluginNames = plugins.map((dir) => basename(dir));

const ravnCoreDir = join(pluginsDir, "agent", "ravn-core");

test("the Claude Code marketplace lists every plugin", () => {
  const listed = marketplace.plugins
    .map((entry: { name: string }) => entry.name)
    .sort();

  assert.deepEqual(listed, pluginNames);
});

test("the Claude Code marketplace points every entry at its plugin directory", () => {
  for (const dir of plugins) {
    const entry = marketplace.plugins.find(
      (candidate: { name: string }) => candidate.name === basename(dir),
    );

    assert.equal(entry.source, `./${relative(repoDir, dir)}`);
  }
});

const tierOf = (dir: string) => {
  if (existsSync(join(dir, "plugin.json"))) {
    return "agent";
  }

  return existsSync(join(dir, "hooks", "hooks.json")) ? "mods" : "no tier";
};

test("every plugin sits in the tier folder its manifest implies", () => {
  for (const dir of plugins) {
    assert.equal(relative(pluginsDir, dir), join(tierOf(dir), basename(dir)));
  }

  assert.deepEqual(
    readdirSync(pluginsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort(),
    [...tiers],
  );
});

const agentPlugins = plugins.filter((dir) =>
  existsSync(join(dir, "plugin.json")),
);

for (const dir of agentPlugins) {
  const name = basename(dir);

  test(`the ${name} marketplace entry matches its plugin.json`, () => {
    const manifest = readJson(join(dir, "plugin.json"));

    const entry = marketplace.plugins.find(
      (candidate: { name: string }) => candidate.name === name,
    );

    for (const field of [
      "name",
      "version",
      "description",
      "author",
      "homepage",
      "repository",
      "license",
      "keywords",
    ]) {
      assert.deepEqual(entry[field], manifest[field], field);
    }
  });
}

test("the ravn-core Pi package version matches plugin.json and the Claude marketplace", () => {
  const manifest = readJson(join(ravnCoreDir, "plugin.json"));
  const piPackage = readJson(join(ravnCoreDir, "package.json"));

  const entry = marketplace.plugins.find(
    (candidate: { name: string }) => candidate.name === "ravn-core",
  );

  assert.equal(piPackage.name, "ravn-core");
  assert.equal(piPackage.private, true);
  assert.equal(piPackage.type, "module");
  assert.deepEqual(piPackage.keywords, ["pi-package"]);
  assert.deepEqual(piPackage.pi, {
    skills: ["./skills"],
    extensions: ["./pi/activation.ts", "./pi/promptify.ts"],
  });
  assert.equal(piPackage.version, manifest.version);
  assert.equal(piPackage.version, entry.version);
});

test("a Pi install of the repo root loads the same skills and extensions", () => {
  const rootPackage = readJson(join(repoDir, "package.json"));

  assert.deepEqual(rootPackage.pi, {
    skills: [`./${relative(repoDir, join(ravnCoreDir, "skills"))}`],
    extensions: [
      `./${relative(repoDir, join(ravnCoreDir, "pi/activation.ts"))}`,
      `./${relative(repoDir, join(ravnCoreDir, "pi/promptify.ts"))}`,
    ],
  });
});

test("the plugin supplies the activation reminder once at session start", () => {
  const manifest = readJson(join(ravnCoreDir, "plugin.json"));
  const path = manifest.extensions["com.openai"].hooks;
  assert.equal(path, "./hooks/hooks.json");
  const { hooks } = readJson(join(ravnCoreDir, path));
  const { command } = hooks.SessionStart[0].hooks[0];
  assert.deepEqual(hooks, {
    SessionStart: [{ hooks: [{ type: "command", command }] }],
  });
  assert.equal(command, `echo '${activationReminder}'`);

  const result = spawnSync(command, {
    shell: process.platform === "win32" ? "powershell.exe" : true,
    encoding: "utf8",
    input: JSON.stringify({
      hook_event_name: "SessionStart",
      source: "startup",
    }),
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), activationReminder);
});

test("an OpenCode package install includes the server, skills, and their assets", () => {
  const manifest = z
    .object({ exports: z.object({ ".": z.string().startsWith("./") }) })
    .parse(readJson(join(ravnCoreDir, "package.json")));

  const output = execFileSync(
    "npm",
    ["pack", "--dry-run", "--json", "--ignore-scripts"],
    {
      cwd: ravnCoreDir,
      encoding: "utf8",
      shell: process.platform === "win32",
    },
  );

  const [pack] = z
    .tuple([z.object({ files: z.array(z.object({ path: z.string() })) })])
    .parse(JSON.parse(output));

  const paths = new Set(pack.files.map((file) => file.path));

  assert.ok(paths.has(manifest.exports["."].slice(2)), "server entry point");
  assert.ok(paths.has("opencode/promptify-gui.cjs"), "desktop bundle");
  assert.ok(paths.has("hooks/activation.ts"), "shared reminder");
  assert.ok(paths.has("hooks/hooks.json"), "session hook");
  assert.ok(paths.has("pi/activation.ts"), "Pi reminder extension");
  assert.ok(paths.has("bb/server.ts"), "bb plugin");
  assert.ok(paths.has("LICENSE"), "MIT license");

  const skillsDir = join(ravnCoreDir, "skills");

  for (const skill of readdirSync(skillsDir, { withFileTypes: true })) {
    if (skill.isDirectory()) {
      assert.ok(paths.has(`skills/${skill.name}/SKILL.md`), skill.name);
    }
  }

  for (const file of [
    "assets/config/oxlint-bad-test-terminator.json",
    "references/prune.md",
    "scripts/install.ts",
  ]) {
    assert.ok(paths.has(`skills/bad-test-terminator/${file}`), file);
  }
});

test("Node can run a skill helper from an installed OpenCode package", async () => {
  const dir = mkdtempSync(join(tmpdir(), "opencode-ravn-core-"));

  try {
    const installed = join(dir, "node_modules", "ravn-core", "skills");
    const skill = "bad-test-terminator";

    cpSync(join(ravnCoreDir, "skills", skill), join(installed, skill), {
      recursive: true,
    });

    const [first, second] = await Promise.all([
      runtimeSkillsDirectory(installed),
      runtimeSkillsDirectory(installed),
    ]);

    assert.equal(first, second);
    assert.ok(existsSync(join(first, skill, "references", "prune.md")));

    execFileSync(
      process.execPath,
      [
        "--no-experimental-detect-module",
        join(first, skill, "scripts", "install.ts"),
      ],
      {
        cwd: dir,
      },
    );

    const guard = "index.ts";

    assert.deepEqual(
      readFileSync(join(dir, "tools", "oxlint", skill, guard)),
      readFileSync(join(installed, skill, "assets", skill, guard)),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync-versions --check accepts the current tree", () => {
  const result = spawnSync(
    process.execPath,
    [join(repoDir, "scripts/sync-versions.ts"), "--check"],
    { cwd: repoDir, encoding: "utf8" },
  );

  assert.equal(result.status, 0);
});

test("sync-versions changes only the version lines it syncs", () => {
  const dir = mkdtempSync(join(tmpdir(), "sync-versions-"));

  try {
    for (const path of [
      "scripts",
      "plugins",
      ".claude-plugin",
      "biome.json",
      ".gitignore",
    ]) {
      cpSync(join(repoDir, path), join(dir, path), { recursive: true });
    }

    symlinkSync(join(repoDir, "node_modules"), join(dir, "node_modules"));

    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: dir, encoding: "utf8" });

    git("init", "-q");
    git("add", "-A");
    git(
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.com",
      "commit",
      "-qm",
      "base",
    );

    const manifestPath = join(
      dir,
      relative(repoDir, ravnCoreDir),
      "plugin.json",
    );

    const manifest = readFileSync(manifestPath, "utf8");

    const { version } = JSON.parse(manifest);

    writeFileSync(
      manifestPath,
      manifest.replace(`"version": "${version}"`, '"version": "99.0.0"'),
    );

    const result = spawnSync(
      process.execPath,
      [join(dir, "scripts/sync-versions.ts")],
      { cwd: dir, encoding: "utf8" },
    );

    assert.equal(result.status, 0, result.stderr);

    const changed = git("diff", "--numstat").trim().split("\n").sort();

    assert.deepEqual(changed, [
      "1\t1\t.claude-plugin/marketplace.json",
      "1\t1\tplugins/agent/ravn-core/.cursor-plugin/plugin.json",
      "1\t1\tplugins/agent/ravn-core/package.json",
      "1\t1\tplugins/agent/ravn-core/plugin.json",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the ravn-core Cursor manifest matches plugin.json", () => {
  const manifest = readJson(join(ravnCoreDir, "plugin.json"));

  const cursor = readJson(join(ravnCoreDir, ".cursor-plugin", "plugin.json"));

  for (const field of [
    "name",
    "version",
    "description",
    "author",
    "homepage",
    "repository",
    "license",
    "keywords",
  ]) {
    assert.deepEqual(cursor[field], manifest[field], field);
  }
});

test("the Cursor marketplace lists only ravn-core", () => {
  const catalogPath = join(repoDir, ".cursor-plugin", "marketplace.json");

  assert.equal(existsSync(catalogPath), true);

  const catalog = readJson(catalogPath);

  assert.deepEqual(
    catalog.plugins.map((entry: { name: string }) => entry.name),
    ["ravn-core"],
  );
  assert.equal(catalog.plugins[0].source, "plugins/agent/ravn-core");
});

test("the Codex marketplace points to each agent plugin", () => {
  const catalogPath = join(repoDir, ".agents", "plugins", "marketplace.json");

  assert.equal(existsSync(catalogPath), true);

  const catalog = readJson(catalogPath);

  assert.deepEqual(
    catalog.plugins
      .map((entry: { name: string; source: { path: string } }) => [
        entry.name,
        entry.source.path,
      ])
      .sort(),
    agentPlugins.map((dir) => [basename(dir), `./${relative(repoDir, dir)}`]),
  );
});

test("ask-ravn links to every other skill, including explicit commands", () => {
  const skills = join(ravnCoreDir, "skills");
  const router = join(skills, "ask-ravn");
  const source = readFileSync(join(router, "SKILL.md"), "utf8");
  const linked = new Set<string>();

  for (const token of new MarkdownIt().parse(source, {})) {
    for (const child of token.children ?? []) {
      const href = child.type === "link_open" && child.attrGet("href");

      if (href) linked.add(resolve(router, href.split(/[?#]/)[0]));
    }
  }

  for (const path of globSync("*/SKILL.md", { cwd: skills })) {
    const target = join(skills, path);

    if (target === join(router, "SKILL.md")) continue;
    assert.ok(linked.has(target), `ask-ravn does not link to ${path}`);
  }
});

test("Codex picker entries describe each skill and match its invocation policy", () => {
  const skills = join(ravnCoreDir, "skills");

  const metadata = z.object({
    interface: z.object({
      display_name: z.string().trim().min(1),
      short_description: z.string().trim().min(25).max(64),
    }),
    policy: z.object({ allow_implicit_invocation: z.boolean() }).optional(),
  });

  for (const path of globSync("*/SKILL.md", { cwd: skills })) {
    const skill = readFileSync(join(skills, path), "utf8");
    const header = parse(skill.split(/^---$/m)[1]);
    const entry = join(skills, dirname(path), "agents", "openai.yaml");
    const config = metadata.safeParse(parse(readFileSync(entry, "utf8")));
    assert.ok(config.success, `${path}: ${config.error}`);

    assert.equal(
      config.data.policy?.allow_implicit_invocation ?? true,
      !header["disable-model-invocation"],
      path,
    );
  }
});

for (const dir of plugins) {
  const name = basename(dir);

  test(`the ${name} marketplace entry carries its plugin version`, () => {
    const manifestPath = [
      join(dir, ".claude-plugin", "plugin.json"),
      join(dir, "plugin.json"),
    ].find((path) => existsSync(path));

    assert.ok(manifestPath, "plugin manifest");

    const entry = marketplace.plugins.find(
      (candidate: { name: string }) => candidate.name === name,
    );

    assert.equal(entry?.version, readJson(manifestPath).version);
  });
}

test("bundled scripts import only explicit Node built-ins and relative modules", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "bundled-imports-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fixture = join(dir, "probe.ts");
  writeFileSync(
    fixture,
    `
    import "fs";
    import type { X } from "external";
    export { x } from "node:missing";
    export * from "../local.ts";
    void import("dynamic");
    void import("./local.ts");
    import "node:fs";
  `,
  );

  const scripts = globSync("plugins/agent/*/skills/**/scripts/**/*.ts", {
    cwd: repoDir,
  }).map((path) => join(repoDir, path));

  assert.ok(scripts.length > 0);
  const config = join(dir, "tsconfig.json");
  writeFileSync(
    config,
    JSON.stringify({
      compilerOptions: { noResolve: true },
      files: [fixture, ...scripts],
    }),
  );
  const api = new API();
  t.after(() => api.close());

  const project = api
    .updateSnapshot({ openProjects: [config] })
    .getProject(config);

  assert.ok(project);

  function violations(path: string) {
    const source = project?.program.getSourceFile(path);
    assert.ok(source, path);

    return source.imports
      .filter(isStringLiteral)
      .map((node) => node.text)
      .filter(
        (name) =>
          !(name.startsWith("node:") && isBuiltin(name)) &&
          !name.startsWith("./") &&
          !name.startsWith("../"),
      );
  }

  assert.deepEqual(violations(fixture).sort(), [
    "dynamic",
    "external",
    "fs",
    "node:missing",
  ]);

  for (const path of scripts) assert.deepEqual(violations(path), [], path);
});

function checkHookModule(hooksDir: string) {
  const manifest = join(hooksDir, "hooks.json");

  const { modules } = z
    .object({ modules: z.tuple([z.string()]) })
    .parse(readJson(manifest));

  assert.ok(statSync(join(hooksDir, modules[0])).isFile(), manifest);
}

test("each mod registers one existing hook module", () => {
  for (const entry of readdirSync(join(pluginsDir, "mods"), {
    withFileTypes: true,
  })) {
    if (entry.isDirectory())
      checkHookModule(join(pluginsDir, "mods", entry.name, "hooks"));
  }
});

test("rejects missing hook manifests, invalid module lists and missing files", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "hook-module-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "register.ts"), "");
  assert.throws(() => checkHookModule(dir));

  for (const modules of [
    undefined,
    "./register.ts",
    [],
    ["register.ts", "register.ts"],
    ["missing.ts"],
  ]) {
    writeFileSync(join(dir, "hooks.json"), JSON.stringify({ modules }));
    assert.throws(() => checkHookModule(dir));
  }
});

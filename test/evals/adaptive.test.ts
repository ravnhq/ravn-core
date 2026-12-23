import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";
import { buildReport } from "../../evals/report.ts";

test("the runner plans complete batches before dispatch and stops at the paired budget", {
  skip: process.platform === "win32",
}, (t) => {
  const repo = join(import.meta.dirname, "../..");
  const root = mkdtempSync(join(tmpdir(), "adaptive-eval-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root });
  git("init", "-q");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.com",
    "-c",
    "core.hooksPath=/dev/null",
    "commit",
    "-qm",
    "initial",
    "--allow-empty",
    "--no-gpg-sign",
  );

  for (const folder of ["evals", "scripts"]) {
    cpSync(join(repo, folder), join(root, folder), {
      recursive: true,
      filter: (src) =>
        !["private", "results"].some(
          (name) => src === join(repo, "evals", name),
        ),
    });
  }

  symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  writeFileSync(join(root, "package.json"), '{"type":"module"}');
  mkdirSync(join(root, ".codex"));
  const seed = join(root, ".codex/auth.json");
  writeFileSync(seed, "{}");
  // Stand in for Promptfoo at the process boundary. Each arm passes every check.
  writeFileSync(
    join(root, "promptfoo"),
    `#!/usr/bin/env node
 import {existsSync,readFileSync,writeFileSync} from "node:fs";
 import {basename,dirname,join} from "node:path";
 const file=process.argv[process.argv.indexOf("-o")+1];
 const dir=dirname(file);
 const plan=JSON.parse(readFileSync(join(dir,"plan.json")));
 const group=plan.groups[0];
 if(!group.files.includes(basename(file))||process.env.OPENAI_API_KEY)process.exit(2);
 const config=join(process.env.RAVN_EVALS_SEED,".codex","config.toml");
 if (plan.codexDescriptions) {
   if (!readFileSync(config,"utf8").includes("omit_skill_descriptions = false")) process.exit(3);
 } else if (existsSync(config)) process.exit(4);
 const results=group.cases.flatMap((c,testIdx)=>plan.arms.map(arm=>({
  testIdx,provider:{label:[c.fixture,arm,group.runner].join("/")},failureReason:0,
  testCase:{description:c.description,metadata:{...c,graderRoute:plan.route,
    codexDescriptions:process.env.RAVN_EVALS_CODEX_DESCRIPTIONS==="1"}},
  gradingResult:{componentResults:c.checks.map(type=>({pass:true,assertion:{type}}))}
 })));
 writeFileSync(file,JSON.stringify({results:{results}}));
 `,
    { mode: 0o700 },
  );

  const run = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [
        "evals/run.ts",
        "--product",
        "--objective-only",
        "--runners",
        "codex/gpt-6-luna",
        "--arms",
        "current,without-skill",
        ...args,
      ],
      {
        cwd: root,
        encoding: "utf8",
        env: {
          PATH: root + delimiter + process.env.PATH,
          HOME: root,
          OPENAI_API_KEY: "ambient-test-value",
        },
        timeout: 30000,
      },
    );

  const result = run("--max-repeat", "3");
  assert.equal(result.status, 0, result.stderr);

  const report = JSON.parse(
    readFileSync(join(root, "evals/results/report.json"), "utf8"),
  );

  assert.equal(report.complete, true);
  assert.equal(report.codexDescriptions, false);
  assert.equal(report.cases.length, 2);

  for (const c of report.cases) {
    assert.equal(c.comparisons["without-skill"].ties, 3);
    assert.equal(
      c.comparisons["without-skill"].confidence.direction,
      "uncertain",
    );
  }

  const out = join(root, "descriptions");
  const optedIn = run("--codex-descriptions", "--results", out);
  assert.equal(optedIn.status, 0, optedIn.stderr);
  assert.equal(
    JSON.parse(readFileSync(join(out, "report.json"), "utf8"))
      .codexDescriptions,
    true,
  );
  assert.equal(readFileSync(seed, "utf8"), "{}");

  const firstFile = (dir: string) =>
    join(
      dir,
      JSON.parse(readFileSync(join(dir, "plan.json"), "utf8")).groups[0]
        .files[0],
    );

  cpSync(firstFile(join(root, "evals/results")), firstFile(out));
  assert.equal(buildReport(out).complete, false);
});

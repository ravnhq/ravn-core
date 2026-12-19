import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { skillEval, skillRequest } from "../../evals/skill-eval.ts";

test("compare renders the command each arm can handle and scores outcomes only", async () => {
  process.env.RAVN_EVALS_WORKSPACES = "/workspaces";
  process.env.RAVN_EVALS_HOME = "/home";
  process.env.RAVN_EVALS_RUNNER = "claude-code/claude-sonnet-5-5";

  const config = () =>
    skillEval("verification-skill", [
      {
        kind: "quality",
        fixture: "example",
        description: "creates a verification guide",
        invoked: true,
        request: "create a guide for the CLI",
        baselineInvocation: {
          skill: "create-verification-skill",
          request: "write a guide for the CLI",
        },
        references: ["verification-skill/references/create.md"],
        metric: "guide",
        rubric: "The guide drives the real CLI.",
      },
    ]);

  process.env.RAVN_EVALS_COMPARE = "0";
  const current = config().tests?.[0];
  assert.ok(current);
  assert.deepEqual(
    current.assert?.map(({ type }) => type),
    ["javascript", "llm-rubric"],
  );

  process.env.RAVN_EVALS_COMPARE = "1";
  const compare = config().tests?.[0];
  assert.ok(compare);
  assert.deepEqual(
    compare.assert?.map(({ type }) => type),
    ["llm-rubric"],
  );

  for (const [arm, expected] of [
    ["current", "/verification-skill create a guide for the CLI"],
    ["baseline", "/create-verification-skill write a guide for the CLI"],
    ["without-skill", "write a guide for the CLI"],
  ]) {
    const provider = {
      id: () => "test",
      callApi: async () => ({}),
      label: `example/${arm}/claude-code/model`,
    };

    assert.equal(
      await skillRequest({ provider, vars: compare.vars ?? {} }),
      expected,
    );
  }
});

test("judge-free evaluation retains whole executable cases and drops mixed cases", async () => {
  const script = `
    import {skillEval} from "./evals/skill-eval.ts";
    const base={kind:"quality",fixture:"fx",request:"check the file"};
    const check={type:"javascript",value:"true"};
    const config=skillEval("demo",[
      {...base,description:"state",assert:[check]},
      {...base,description:"mixed",assert:[check,{type:"llm-rubric",value:"correct"}]},
      {...base,description:"review",rubric:"correct",metric:"result"},
      {...base,description:"command",kind:"trigger",invoked:true}
    ]);
    console.log(JSON.stringify({
      cases:config.tests.map(t=>t.description),
      grader:config.defaultTest.options?.provider,
      route:config.defaultTest.metadata.graderRoute,
    }));
  `;

  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", script],
    {
      encoding: "utf8",
      env: {
        RAVN_EVALS_RUNNER: "codex/gpt-6.3-astra",
        RAVN_EVALS_HOME: "/home",
        RAVN_EVALS_WORKSPACES: "/workspaces",
        RAVN_EVALS_COMPARE: "1",
        RAVN_EVALS_OBJECTIVE_ONLY: "1",
        RAVN_EVALS_GRADER_ROUTE: "openrouter",
      },
    },
  );

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    cases: ["state"],
    route: "none",
  });
});

test("selection requires the target, sibling and disclosed files in the baseline", (t) => {
  const previous = process.env;
  t.after(() => {
    process.env = previous;
  });
  process.env = {
    ...previous,
    RAVN_EVALS_WORKSPACES: "/workspaces",
    RAVN_EVALS_HOME: "/home",
    RAVN_EVALS_RUNNER: "codex/gpt-6-sol",
    RAVN_EVALS_COMPARE: "1",
    RAVN_EVALS_BASELINE_FILES: "demo/SKILL.md\nsibling/SKILL.md",
  };
  const base = { fixture: "sample", request: "help", description: "routing" };

  const tests = skillEval("demo", [
    { ...base, kind: "route", to: "sibling" },
    { ...base, kind: "route", to: "new" },
    { ...base, kind: "trigger", references: ["demo/new.md"] },
    { ...base, kind: "stay-out", skills: ["demo"] },
  ]).tests;

  assert.deepEqual(
    tests.map((t) => t.providers),
    [
      ["sample/current/*", "sample/baseline/*"],
      ["sample/current/*"],
      ["sample/current/*"],
      ["sample/current/*", "sample/baseline/*"],
    ],
  );
});

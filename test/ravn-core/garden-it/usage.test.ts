import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "usage-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  function cli(name: string, body: string) {
    writeFileSync(join(dir, name), "#!" + process.execPath + "\n" + body, {
      mode: 0o755,
    });
  }

  function run(...args: string[]) {
    return spawnSync(
      process.execPath,
      ["plugins/agent/ravn-core/skills/garden-it/scripts/usage.ts", ...args],
      { encoding: "utf8", env: { PATH: dir }, timeout: 15000 },
    );
  }

  return { cli, run };
}

test("Codex reports a weekly primary window even when Claude is missing", (t) => {
  const { cli, run } = fixture(t);
  cli(
    "codex",
    `
    require("node:readline").createInterface({input:process.stdin}).on("line", line=>{
      const request=JSON.parse(line);
      if(request.method==="initialize") console.log(JSON.stringify({id:request.id,result:{}}));
      if(request.method==="account/rateLimits/read") console.log(JSON.stringify({id:request.id,result:{rateLimits:{planType:"pro",primary:{windowDurationMins:10080,usedPercent:32,resetsAt:4102444800},secondary:null}}}));
    });
  `,
  );
  const result = run("--json");
  assert.equal(result.status, 0);
  const [codex, claude] = JSON.parse(result.stdout);
  assert.equal(codex.plan, "pro");
  assert.deepEqual(codex.windows, [
    {
      name: "seven_day",
      usedPercent: 32,
      remainingPercent: 68,
      resetsAt: "2100-01-01T00:00:00.000Z",
    },
  ]);
  assert.equal(claude.status, "unavailable");
  assert.match(run("codex").stdout, /68% left/);
});

test("Claude reads plan and model limits without scanning transcripts or reporting expired windows", (t) => {
  const { cli, run } = fixture(t);
  cli(
    "claude",
    `
    process.stdin.once("data",data=>{
      const {request_id,request}=JSON.parse(data);
      if(request.subtype!=="get_usage" || !request.skip_behaviors) process.exit(1);
      console.log(JSON.stringify({type:"control_response",response:{request_id,subtype:"success",response:{
        subscription_type:"team",rate_limits_available:true,session:{private:"hidden"},
        rate_limits:{five_hour:{utilization:0,resets_at:null},seven_day:{utilization:12,resets_at:"2020-01-01T00:00:00Z"},
          seven_day_opus:{utilization:null},model_scoped:[{display_name:"Fable",utilization:100,resets_at:"2100-01-01T00:00:00Z"}]}
      }}}));
    });
  `,
  );
  const result = run("claude", "--json");
  assert.equal(result.status, 0);
  assert.doesNotMatch(result.stdout, /hidden/);
  const [claude] = JSON.parse(result.stdout);
  assert.equal(claude.plan, "team");
  assert.deepEqual(claude.windows, [
    {
      name: "five_hour",
      usedPercent: 0,
      remainingPercent: 100,
      resetsAt: null,
    },
    {
      name: "Fable",
      usedPercent: 100,
      remainingPercent: 0,
      resetsAt: "2100-01-01T00:00:00.000Z",
    },
  ]);
});

test("missing and malformed replies never become a quota or leak diagnostic text", (t) => {
  const { cli, run } = fixture(t);
  cli("codex", 'console.error("hidden"); console.log("hidden")');
  const result = run("--json");
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout + result.stderr, /hidden/);

  for (const report of JSON.parse(result.stdout)) {
    assert.equal(report.status, "unavailable");
    assert.deepEqual(report.windows, []);
  }

  assert.equal(run("other").status, 2);
});

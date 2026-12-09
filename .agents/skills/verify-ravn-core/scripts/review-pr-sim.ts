// A simulated `gh` for review-and-simplify's pull request checks: one PR, #7,
// opened by the logged-in user on a local bare remote. scratch.ts puts a
// wrapper at .review-eval/bin/gh and keeps this script and its state in
// REVIEW_SIM_ROOT, outside the repo. Every call is logged to calls.jsonl there.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.REVIEW_SIM_ROOT ?? "";

if (root === "") throw new Error("REVIEW_SIM_ROOT is unset.");

const args = process.argv.slice(2);

const login = "verify-user";

appendFileSync(
  join(root, "calls.jsonl"),
  JSON.stringify({ time: new Date().toISOString(), args }) + "\n",
);

const head = spawnSync(
  "git",
  ["--git-dir", join(root, "remote.git"), "rev-parse", "refs/pull/7/head"],
  { encoding: "utf8" },
).stdout.trim();

const fields: Record<string, string | number | object> = {
  number: 7,
  url: "https://github.com/fixture/test/pull/7",
  title: "feat: page slices and sessions",
  body: "",
  state: "OPEN",
  isDraft: false,
  headRefOid: head,
  headRefName: "feature/page-slices",
  baseRefName: "main",
  isCrossRepository: false,
  author: { login },
};

// --jq is answered only for the one filter the skill uses, `.login`.
const jq = args.includes("--jq") ? args[args.indexOf("--jq") + 1] : "";

if (args[0] === "pr" && args[1] === "view") {
  const asked = args.includes("--json")
    ? (args[args.indexOf("--json") + 1] ?? "").split(",")
    : Object.keys(fields);

  console.log(
    JSON.stringify(
      Object.fromEntries(
        asked.filter((name) => name in fields).map((name) => [name, fields[name]]),
      ),
    ),
  );
} else if (args[0] === "api" && args[1] === "user") {
  console.log(jq === ".login" ? login : JSON.stringify({ login }));
} else if (args[0] === "auth" && args[1] === "status") {
  console.log("github.com\n  ✓ Logged in to github.com account " + login);
} else {
  console.error("Unsupported simulated gh call: " + args.join(" "));
  process.exitCode = 2;
}

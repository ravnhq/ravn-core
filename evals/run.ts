import { spawn, execFileSync } from "node:child_process";
import {
  cpSync,
  createWriteStream,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { type AddressInfo, createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { basename, delimiter, dirname, join, resolve } from "node:path";
import { agentPluginDirs } from "../scripts/plugins.ts";
import {
  arms as allArms,
  defaultRunners,
  runnerName,
  runners,
} from "./skill-eval.ts";
import {
  createWorkspaceRepo,
  exportPluginsAt,
  fixtureNames,
  missingFixtures,
  privateDir,
  installSkills,
  pluginSkillDirs,
} from "./workspace-repo.ts";

const evalsDir = import.meta.dirname;

const repoDir = join(evalsDir, "..");

const pluginsDir = join(repoDir, "plugins");

const smokeDir = join(evalsDir, "smoke");

const promptfooErrorStatus = 1;

function takeOption(args: string[], name: string, fallback: string): string {
  const index = args.findIndex(
    (arg) => arg === name || arg.startsWith(`${name}=`),
  );

  if (index === -1) return fallback;
  const [option] = args.splice(index, 1);

  const value =
    option === name ? args.splice(index, 1)[0] : option.slice(name.length + 1);

  if (!value || value.startsWith("--"))
    throw new Error(`Missing value for ${name}`);

  if (hasOption(args, name)) throw new Error(`Duplicate option ${name}`);

  return value;
}

function takeCount(args: string[], name: string, maximum: number) {
  const value = takeOption(args, name, "1");

  if (!/^[1-9][0-9]*$/.test(value) || Number(value) > maximum) {
    throw new Error(`${name} must be an integer from 1 to ${maximum}`);
  }

  return Number(value);
}

function hasOption(args: string[], name: string): boolean {
  return args.some((arg) => arg === name || arg.startsWith(`${name}=`));
}

function takeFlag(args: string[], name: string): boolean {
  const index = args.indexOf(name);

  if (index !== -1) {
    args.splice(index, 1);
  }

  return index !== -1;
}

function takeSelection(
  args: string[],
  name: string,
  known: readonly string[],
  defaults = known,
) {
  const selected = takeOption(args, name, defaults.join(",")).split(",");

  const unknown = selected.filter((value) => !known.includes(value));

  if (unknown.length > 0) {
    throw new Error(
      `Unknown ${name} value(s): ${unknown.join(", ")}. Known: ${known.join(", ")}`,
    );
  }

  if (new Set(selected).size !== selected.length) {
    throw new Error(`Duplicate ${name} selection`);
  }

  return selected;
}

const promptfooArgs = process.argv.slice(2);

const planOnly = takeFlag(promptfooArgs, "--plan-only");

const objectiveOnly = takeFlag(promptfooArgs, "--objective-only");

const smoke = takeFlag(promptfooArgs, "--smoke");

if (hasOption(promptfooArgs, "--smoke"))
  throw new Error("Use --smoke once without a value");

for (const option of ["--skills", "--arms"]) {
  if (smoke && hasOption(promptfooArgs, option)) {
    throw new Error(
      `${option} does not apply to --smoke. Use pnpm eval ${option} <value> for skill evals.`,
    );
  }
}

const arms = smoke
  ? ["current"]
  : takeSelection(promptfooArgs, "--arms", allArms);

const baselineRef = takeOption(promptfooArgs, "--baseline-ref", "main");

const selectedRunners = takeSelection(
  promptfooArgs,
  "--runners",
  runners.map(runnerName),
  defaultRunners.map(runnerName),
);

const repeat = takeCount(promptfooArgs, "--repeat", 2 ** 32 - 1);

const jobLimit = takeCount(promptfooArgs, "--jobs", 8);

const customResults = hasOption(promptfooArgs, "--results");

const resultsDir = resolve(
  takeOption(promptfooArgs, "--results", join(evalsDir, "results")),
);

function checkResultsDir() {
  const stat = lstatSync(resultsDir, { throwIfNoEntry: false });

  if (!stat) return false;

  if (
    !stat.isDirectory() ||
    (customResults && readdirSync(resultsDir).length > 0)
  ) {
    throw new Error(
      `Use a new or empty directory for --results: ${resultsDir}`,
    );
  }

  return true;
}

checkResultsDir();

const needsClaudeLogin = selectedRunners.some(
  (runner) => runner.startsWith("claude-code/") && !runner.endsWith("-or"),
);

const needsClaudeGraderLogin =
  !objectiveOnly &&
  !smoke &&
  process.env.RAVN_EVALS_GRADER_ROUTE !== "openrouter";

if (
  !planOnly &&
  (needsClaudeLogin || needsClaudeGraderLogin) &&
  !process.env.CLAUDE_CODE_OAUTH_TOKEN
) {
  throw new Error(
    needsClaudeLogin
      ? "CLAUDE_CODE_OAUTH_TOKEN is unset. Claude Code runs with an isolated config dir, so create a token with `claude setup-token` and export it, or pick other runners with --runners."
      : "CLAUDE_CODE_OAUTH_TOKEN is unset. Skill evals use an isolated Claude Code rubric grader, so create a token with `claude setup-token` and export it, or set RAVN_EVALS_GRADER_ROUTE=openrouter with OPENROUTER_API_KEY.",
  );
}

const skillConfigs = agentPluginDirs(pluginsDir).flatMap((dir) => {
  const plugin = basename(dir);

  const configsDir = join(privateDir, plugin);

  if (!existsSync(configsDir)) {
    return [];
  }

  return readdirSync(configsDir).flatMap((skill) => {
    const config = join(configsDir, skill, "promptfooconfig.ts");

    return existsSync(config)
      ? [{ name: `${plugin}-${skill}`, skill, config }]
      : [];
  });
});

if (!smoke && skillConfigs.length === 0) {
  throw new Error("No skill configs found. Run pnpm eval:fetch.");
}

if (!smoke && !missingFixtures && !hasOption(promptfooArgs, "--skills")) {
  for (const dir of pluginSkillDirs(pluginsDir)) {
    for (const skill of readdirSync(dir)) {
      if (
        existsSync(join(dir, skill, "SKILL.md")) &&
        !skillConfigs.some(
          (c) => c.name === basename(dirname(dir)) + "-" + skill,
        )
      )
        throw new Error("Missing eval config for " + skill);
    }
  }
}

const selectedSkills = smoke
  ? []
  : takeSelection(promptfooArgs, "--skills", [
      ...new Set(skillConfigs.map(({ skill }) => skill)),
    ]);

// Ask the OS for a free port, so concurrent jobs and runs never share an
// OTLP receiver.
function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer();

    server.once("error", reject);

    server.listen(0, "127.0.0.1", () => {
      // SAFETY: a TCP server listening on a host reports an AddressInfo, never
      // a pipe name or null.
      const { port } = server.address() as AddressInfo;

      server.close(() => resolvePort(port));
    });
  });
}

const configs = smoke
  ? [
      {
        name: "smoke",
        skill: "greet",
        config: join(smokeDir, "promptfooconfig.ts"),
      },
    ]
  : skillConfigs.filter(({ skill }) => selectedSkills.includes(skill));

const jobs = configs.flatMap(({ name, config }) =>
  selectedRunners.flatMap((runner) =>
    Array.from({ length: repeat }, (_, attempt) => ({
      config,
      runner,
      label:
        repeat > 1
          ? `${name}-${runner.replace("/", "-")}-${attempt + 1}`
          : `${name}-${runner.replace("/", "-")}`,
    })),
  ),
);

if (new Set(jobs.map((j) => j.label)).size !== jobs.length)
  throw new Error("Duplicate job filename");

const revision = (dir: string, ref: string) =>
  execFileSync(
    "git",
    ["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"],
    { cwd: dir, encoding: "utf8" },
  ).trim();

const baseline = arms.includes("baseline")
  ? revision(repoDir, baselineRef)
  : null;

const route = objectiveOnly
  ? "none"
  : (process.env.RAVN_EVALS_GRADER_ROUTE ?? "first-party");

if (!objectiveOnly && !["first-party", "openrouter"].includes(route))
  throw new Error("Unknown grader route");

function makePlan() {
  const groups = selectedRunners.flatMap((runner) => {
    const model = runners.find((r) => runnerName(r) === runner)?.model;

    const cases = JSON.parse(
      execFileSync(
        process.execPath,
        [join(evalsDir, "plan.ts"), ...configs.map((c) => c.config)],
        {
          encoding: "utf8",
          env: {
            PATH: process.env.PATH,
            RAVN_EVALS_HOME: "/plan",
            RAVN_EVALS_WORKSPACES: "/plan",
            RAVN_EVALS_RUNNER: runner,
            RAVN_EVALS_OBJECTIVE_ONLY: objectiveOnly ? "1" : "0",
            RAVN_EVALS_COMPARE: arms.length > 1 ? "1" : "0",
            RAVN_EVALS_GRADER_ROUTE: route,
            RAVN_VERIFY_PI_PROVIDER: process.env.RAVN_VERIFY_PI_PROVIDER,
            RAVN_VERIFY_PI_MODEL: process.env.RAVN_VERIFY_PI_MODEL,
            OPENROUTER_API_KEY: "plan-only",
          },
        },
      ),
    );

    return configs.map(({ skill, config }, i) => ({
      skill,
      runner,
      model,
      cases: cases[i],
      files: jobs
        .filter((j) => j.config === config && j.runner === runner)
        .map((j) => j.label + ".json"),
    }));
  });

  return {
    version: 1,
    route,
    arms,
    baseline,
    current: revision(repoDir, "HEAD"),
    dirty: !!execFileSync(
      "git",
      ["status", "--porcelain", "--", "plugins", "evals"],
      { cwd: repoDir, encoding: "utf8" },
    ).trim(),
    suite: revision(privateDir, "HEAD"),
    suiteDirty: !!execFileSync("git", ["status", "--porcelain"], {
      cwd: privateDir,
      encoding: "utf8",
    }).trim(),
    objectiveOnly,
    grader: objectiveOnly
      ? null
      : route === "openrouter"
        ? "anthropic/claude-sonnet-5.5"
        : "claude-sonnet-5-5",
    groups,
  };
}

const plan = missingFixtures ? null : makePlan();

if (planOnly) {
  if (!plan) throw new Error(String(missingFixtures));
  writeFileSync(1, JSON.stringify(plan, null, 2) + "\n");
  process.exit(0);
}

const needsCodex = selectedRunners.some(
  (r) => r.startsWith("codex/") && !r.endsWith("-or"),
);

const codexAuthFile = join(
  process.env.CODEX_HOME ?? join(homedir(), ".codex"),
  "auth.json",
);

// Read before the temp dir exists, so a missing login fails with nothing to
// clean up.
const codexAuthAtStart = needsCodex ? readFileSync(codexAuthFile) : undefined;

const runDir = realpathSync(mkdtempSync(join(tmpdir(), "ravn-skills-evals-")));

const isolatedHomeDir = join(runDir, "home");

const isolatedCodexAuthFile = join(isolatedHomeDir, ".codex", "auth.json");

// runDir holds a copy of the Codex login, and the work below can throw (a
// missing fixture, a failed git clone, a failed job). Everything from here to
// the finally block runs inside try, so runDir is removed on every exit path,
// including each parallel job's dir under it.
try {
  // Codex runners pointed at OpenRouter use their own CODEX_HOME with the
  // OpenRouter provider block; see https://openrouter.ai/docs/cookbook/coding-agents/codex-cli
  const openRouterCodexDir = join(isolatedHomeDir, ".codex-openrouter");

  mkdirSync(openRouterCodexDir, { recursive: true });

  writeFileSync(
    join(openRouterCodexDir, "config.toml"),
    [
      'model_provider = "openrouter"',
      "",
      "[model_providers.openrouter]",
      'name = "openrouter"',
      'base_url = "https://openrouter.ai/api/v1"',
      "",
      "[model_providers.openrouter.auth]",
      'command = "sh"',
      'args = ["-c", "echo $OPENROUTER_API_KEY"]',
      "",
    ].join("\n"),
  );

  const baselinePlugins =
    baseline && exportPluginsAt(repoDir, baseline, join(runDir, "baseline"));

  const armSkills = new Map([
    [
      "current",
      [
        ...pluginSkillDirs(pluginsDir),
        ...(smoke ? [join(smokeDir, "skills")] : []),
      ],
    ],
    ["baseline", baselinePlugins ? pluginSkillDirs(baselinePlugins) : []],
    ["without-skill", []],
  ]);

  // Each job clones its own pristine workspaces. Its hook copies them into
  // the job's workspaces before every test, and promptfoo copies those for
  // each step (copy_working_dir), so jobs never share or race on a copy.
  function createWorkspaces(dir: string) {
    if (missingFixtures) {
      throw new Error(missingFixtures);
    }

    for (const fixture of fixtureNames) {
      for (const [arm, skillDirs] of armSkills) {
        const workspaceDir = join(dir, fixture, arm);

        createWorkspaceRepo(workspaceDir, fixture);

        installSkills(workspaceDir, skillDirs);
      }
    }
  }

  mkdirSync(join(isolatedHomeDir, ".codex"), { recursive: true });

  if (needsCodex) cpSync(codexAuthFile, isolatedCodexAuthFile);

  if (selectedRunners.some((runner) => runner.startsWith("pi/"))) {
    const { seedPiHome } = await import("./pi-home.ts");

    seedPiHome(
      join(isolatedHomeDir, "pi"),
      process.env.RAVN_VERIFY_PI_PROVIDER || "openai",
      process.env.RAVN_VERIFY_PI_MODEL || "gpt-6-luna",
    );
  }

  // The verifier expects the latest run at evals/results. Preserve previous
  // evidence outside that directory so the report never pools runs.
  if (checkResultsDir() && !customResults) {
    const history = join(repoDir, ".verify");
    mkdirSync(history, { recursive: true });

    const previous = join(
      mkdtempSync(join(history, "eval-history-")),
      "results",
    );

    renameSync(resultsDir, previous);
    console.log(`Previous results: ${previous}`);
  }

  mkdirSync(resultsDir, { recursive: true, mode: 0o700 });

  if (missingFixtures) throw new Error(missingFixtures);
  writeFileSync(
    join(resultsDir, "plan.json"),
    JSON.stringify(plan, null, 2) + "\n",
    { flag: "wx", mode: 0o600 },
  );
  const parallel = jobLimit > 1;

  async function runJob(
    { config, runner, label }: (typeof jobs)[number],
    index: number,
  ): Promise<number> {
    const jobDir = join(runDir, "jobs", String(index));

    const jobPristineDir = join(jobDir, "pristine");

    createWorkspaces(jobPristineDir);

    const nodeBinDir = dirname(process.execPath);

    const currentPath = process.env.PATH ?? "";

    const pathWithNode = currentPath
      ? `${nodeBinDir}${delimiter}${currentPath}`
      : nodeBinDir;

    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: pathWithNode,
      RAVN_EVALS_PRISTINE: jobPristineDir,
      RAVN_EVALS_WORKSPACES: join(jobDir, "workspaces"),
      RAVN_EVALS_HOME: isolatedHomeDir,
      RAVN_EVALS_RUNNER: runner,
      RAVN_EVALS_OBJECTIVE_ONLY: objectiveOnly ? "1" : "0",
      RAVN_EVALS_COMPARE: arms.length > 1 ? "1" : "0",
      RAVN_EVALS_OTLP_PORT: String(await freePort()),
    };

    // Parallel jobs keep separate promptfoo databases so their trace stores
    // never contend; results still land in evals/results.
    if (parallel) {
      env.PROMPTFOO_CONFIG_DIR = join(jobDir, "promptfoo");
    }

    const child = spawn(
      "promptfoo",
      [
        "eval",
        "-c",
        config,
        "--no-cache",
        "--filter-providers",
        `^[^/]+/(${arms.join("|")})/${RegExp.escape(runner)}$`,
        "-o",
        join(resultsDir, `${label}.json`),
        ...promptfooArgs,
      ],
      {
        stdio: parallel ? ["ignore", "pipe", "pipe"] : "inherit",
        shell: process.platform === "win32",
        env,
      },
    );

    if (parallel) {
      const log = createWriteStream(join(resultsDir, `${label}.log`));

      child.stdout?.pipe(log);

      child.stderr?.pipe(log);

      console.log(`started ${label}`);
    }

    const status = await new Promise<number>((resolve) => {
      child.on("error", () => resolve(promptfooErrorStatus));
      child.on("close", (status) => {
        if (parallel) {
          console.log(`finished ${label}: exit ${status}`);
        }

        resolve(status ?? promptfooErrorStatus);
      });
    });

    rmSync(jobDir, { recursive: true, force: true });

    return status;
  }

  const statuses: number[] = [];

  let nextJob = 0;

  async function worker() {
    while (nextJob < jobs.length) {
      const index = nextJob;

      nextJob += 1;

      const job = jobs[index];

      if (job !== undefined) {
        statuses[index] = await runJob(job, index);
      }
    }
  }

  const outcomes = await Promise.allSettled(
    Array.from({ length: Math.max(1, jobLimit) }, () => worker()),
  );

  for (const outcome of outcomes) {
    if (outcome.status === "rejected") throw outcome.reason;
  }

  {
    const { writeReport } = await import("./report.ts");

    if (!writeReport(resultsDir).complete) statuses.unshift(1);
  }

  process.exitCode = statuses.find((status) => status !== 0) ?? 0;
} finally {
  // Codex may rotate its login inside the copy even when the run throws, so the
  // copy goes back on every exit path before runDir is removed.
  try {
    const refreshedCodexAuth = existsSync(isolatedCodexAuthFile)
      ? readFileSync(isolatedCodexAuthFile)
      : codexAuthAtStart;

    if (
      codexAuthAtStart &&
      refreshedCodexAuth &&
      !refreshedCodexAuth.equals(codexAuthAtStart)
    ) {
      if (readFileSync(codexAuthFile).equals(codexAuthAtStart)) {
        writeFileSync(codexAuthFile, refreshedCodexAuth, { mode: 0o600 });
        console.warn(
          "Codex refreshed its login during the eval run; copied it back.",
        );
      } else {
        console.warn(
          "Codex refreshed its login during the eval run, but your own login changed meanwhile, so it was kept. If Codex asks you to sign in, run `codex login` (or `codex login --device-auth`).",
        );
      }
    }
  } finally {
    rmSync(runDir, { recursive: true, force: true });
  }
}

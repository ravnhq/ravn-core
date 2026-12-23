import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { pairedEvidence } from "./statistics.ts";

const planSchema = z.object({
  version: z.literal(1),
  arms: z.array(z.enum(["current", "baseline", "without-skill"])).nonempty(),
  route: z.string().min(1),
  codexDescriptions: z.boolean().optional(),
  groups: z
    .array(
      z.object({
        skill: z.string(),
        runner: z.string(),
        model: z.string(),
        files: z.array(z.string().regex(/^[^/\\]+\.json$/)).nonempty(),
        cases: z
          .array(
            z.object({
              description: z.string(),
              fixture: z.string(),
              kind: z.enum(["quality", "trigger", "route", "stay-out"]),
              expectation: z.string().optional(),
              pairedSelection: z.boolean().optional(),
              checks: z.array(z.string()).nonempty(),
            }),
          )
          .nonempty(),
      }),
    )
    .nonempty(),
});

type Group = z.infer<typeof planSchema>["groups"][number];

type Case = Group["cases"][number];

const row = z.object({
  testIdx: z.number().int().nonnegative(),
  provider: z.object({ label: z.string() }),
  failureReason: z.number(),
  cost: z.number().optional(),
  testCase: z.object({
    description: z.string(),
    metadata: z.object({
      fixture: z.string(),
      kind: z.string(),
      graderRoute: z.string(),
      codexDescriptions: z.boolean().optional(),
    }),
  }),
  gradingResult: z
    .object({
      componentResults: z.array(
        z.object({
          pass: z.boolean(),
          assertion: z
            .object({ type: z.string(), metric: z.string().optional() })
            .nullish(),
          metadata: z.object({ graderError: z.boolean().optional() }).nullish(),
          reason: z.string().optional(),
        }),
      ),
    })
    .nullish(),
});

const result = z.object({ results: z.object({ results: z.array(row) }) });

type Row = z.infer<typeof row>;

function outcome(r: Row, c: Case, route: string, descriptions?: boolean) {
  const m = r.testCase.metadata;

  if (
    ![0, 1].includes(r.failureReason) ||
    m.graderRoute !== route ||
    m.codexDescriptions !== descriptions ||
    m.kind !== c.kind ||
    m.fixture !== c.fixture ||
    r.testCase.description !== c.description
  )
    return null;

  const checks = r.gradingResult?.componentResults;

  if (
    !checks ||
    checks.length !== c.checks.length ||
    checks.some(
      (x, i) => x.metadata?.graderError || x.assertion?.type !== c.checks[i],
    )
  )
    return null;

  return checks.every((x) => x.pass);
}

type Trial = boolean | null;

function summarize(values: Trial[]) {
  const n = values.filter((v) => v !== null).length;
  const passed = values.filter(Boolean).length;

  return {
    passed,
    n,
    unscored: values.length - n,
    rate: n === values.length ? passed / n : null,
  };
}

function compare(current: Trial[], other: Trial[]) {
  let wins = 0,
    losses = 0,
    ties = 0;

  for (const [i, value] of current.entries()) {
    if (value === null || other[i] === null) continue;

    if (value === other[i]) ties++;
    else if (value) wins++;
    else losses++;
  }

  const pairs = wins + losses + ties;

  return {
    wins,
    losses,
    ties,
    pairs,
    confidence:
      pairs === current.length ? pairedEvidence(wins, losses, ties) : null,
    delta: pairs === current.length ? (wins - losses) / pairs : null,
  };
}

function included(c: Case, arm: string) {
  return (
    c.kind === "quality" ||
    arm === "current" ||
    (arm === "baseline" && c.pairedSelection === true)
  );
}

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));

export function buildReport(dir: string) {
  const plan = planSchema.parse(read(join(dir, "plan.json")));
  const issues: string[] = [];
  const seen = new Set<string>();
  let cost = 0;
  let missingCosts = 0;

  const cases = plan.groups.flatMap(
    ({ skill, runner, model, files, cases }) => {
      const descriptions = runner.startsWith("codex/")
        ? plan.codexDescriptions
        : undefined;

      const attempts = files.map((file) => {
        if (seen.has(file)) throw new Error("Repeated job file in plan");
        seen.add(file);
        const path = join(dir, file);
        const rows = new Map<string, Row | null>();

        if (!existsSync(path)) {
          issues.push(`Missing ${file}`);

          return rows;
        }

        let data: z.infer<typeof result>;

        try {
          data = result.parse(read(path));
        } catch (error) {
          if (!(error instanceof SyntaxError || error instanceof z.ZodError))
            throw error;
          issues.push(`Invalid evidence in ${file}`);

          return rows;
        }

        for (const r of data.results.results) {
          if (r.cost === undefined) missingCosts++;
          else cost += r.cost;
          const c = cases[r.testIdx];
          const arm = r.provider.label.split("/")[1];

          if (
            !c ||
            !plan.arms.some((a) => a === arm) ||
            r.provider.label !== `${c.fixture}/${arm}/${runner}` ||
            !arm ||
            !included(c, arm)
          ) {
            issues.push(`Unexpected row in ${file} at ${r.testIdx}`);
            continue;
          }

          const key = `${r.testIdx}/${arm}`;
          rows.set(key, rows.has(key) ? null : r);
        }

        return rows;
      });

      return cases.flatMap((c, index) => {
        const selected = plan.arms.filter((a) => included(c, a));

        if (!selected.length) return [];
        const trials: Record<string, Trial[]> = {};
        const findings: string[] = [];

        for (const arm of selected) {
          const key = `${index}/${arm}`;
          trials[arm] = attempts.map((rows, i) => {
            const r = rows.get(key);
            const value = r ? outcome(r, c, plan.route, descriptions) : null;

            if (value === null)
              issues.push(
                `${files[i]} ${key}: ${r === undefined ? "missing" : r === null ? "duplicate" : "error or mismatched evidence"}`,
              );

            if (value === false && c.expectation) {
              for (const check of r?.gradingResult?.componentResults ?? []) {
                if (check.pass) continue;

                const reason =
                  check.assertion?.type === "javascript"
                    ? check.reason
                    : check.assertion?.metric;

                findings.push(`${arm} #${i + 1} ${reason ?? "failed check"}`);
              }
            }

            return value;
          });
        }

        const arms: Record<string, ReturnType<typeof summarize>> = {};
        const comparisons: Record<string, ReturnType<typeof compare>> = {};

        for (const arm of selected) {
          arms[arm] = summarize(trials[arm]);

          if (arm !== "current" && trials.current)
            comparisons[arm] = compare(trials.current, trials[arm]);
        }

        return [
          {
            skill,
            runner,
            model,
            index,
            ...c,
            arms,
            comparisons,
            trials,
            findings,
          },
        ];
      });
    },
  );

  return {
    complete: cases.length > 0 && !issues.length,
    route: plan.route,
    codexDescriptions: plan.codexDescriptions,
    cases,
    issues,
    cost,
    missingCosts,
  };
}

export type Report = ReturnType<typeof buildReport>;

export function renderMarkdown(report: Report) {
  const lines = [
    "# Skill eval evidence",
    "",
    report.complete
      ? "Complete"
      : "**Incomplete. Do not use for release decisions.**",
    "",
    `Grader route ${report.route}. Recorded cost $${report.cost.toFixed(2)} (${report.missingCosts} rows without cost).`,
    "",
    ...(report.codexDescriptions
      ? ["Codex subjects ran with skill descriptions enabled.", ""]
      : []),
    "Intervals are 95% confidence sequences per comparison, assuming stable conditional means. They do not control errors across the panel.",
    "",
    "Counts show passes / planned. Comparisons show current wins / losses / ties and the paired pass-rate difference. A dash means incomplete or inapplicable.",
    "",
  ];

  for (const [name, cases] of Map.groupBy(
    report.cases,
    (c) => `${c.skill} · ${c.runner} · ${c.model}`,
  )) {
    lines.push(
      `## ${name}`,
      "",
      "| Case | Kind | Current | Baseline | Without bundle | vs baseline | vs without bundle |",
      "|---|---|---|---|---|---|---|",
    );

    for (const c of cases) {
      const count = (a: string) =>
        c.arms[a]
          ? `${c.arms[a].passed}/${c.trials[a].length} (${c.arms[a].unscored} unscored)`
          : "–";

      const delta = (a: string) => {
        const p = c.comparisons[a];

        const interval = p?.confidence;

        const bounds = interval
          ? ` [${interval.lower.toFixed(2)}, ${interval.upper.toFixed(2)}] ${interval.direction}`
          : "";

        return p
          ? `${p.wins}/${p.losses}/${p.ties} · ${p.delta?.toFixed(2) ?? "–"}${bounds}`
          : "–";
      };

      lines.push(
        `| ${c.index} ${c.description.replaceAll("|", "\\|").replaceAll(/\s+/g, " ")} | ${c.expectation ?? c.kind} | ${count("current")} | ${count("baseline")} | ${count("without-skill")} | ${delta("baseline")} | ${delta("without-skill")} |`,
      );
    }

    lines.push("");

    for (const c of cases) {
      for (const item of c.findings)
        lines.push(`- Case ${c.index} · ${item.replaceAll(/\s+/g, " ")}`);
    }

    lines.push("");
  }

  return lines.concat(report.issues.map((issue) => `- ${issue}`)).join("\n");
}

export function writeReport(dir: string) {
  const report = buildReport(dir);
  const path = join(dir, "report.md");
  writeFileSync(
    join(dir, "report.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  writeFileSync(path, renderMarkdown(report));
  console.log(`report: ${path}`);

  return report;
}

if (import.meta.main) {
  if (
    !writeReport(process.argv[2] ?? join(import.meta.dirname, "results"))
      .complete
  )
    process.exitCode = 1;
}

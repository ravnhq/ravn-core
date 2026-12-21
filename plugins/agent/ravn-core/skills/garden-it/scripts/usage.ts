#!/usr/bin/env node
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { createInterface } from "node:readline";

type Provider = "claude" | "codex";

type Window = {
  name: string;
  usedPercent: number;
  remainingPercent: number;
  resetsAt: string | null;
};

function windowFor(
  name: string,
  used: number,
  reset: number | string | null,
): Window[] {
  if (!Number.isFinite(used) || used < 0 || used > 100) return [];

  const time = Number.isFinite(reset)
    ? Number(reset) * 1000
    : Date.parse(String(reset));

  if (time <= Date.now()) return [];

  return [
    {
      name,
      usedPercent: used,
      remainingPercent: Number((100 - used).toFixed(2)),
      resetsAt: Number.isFinite(new Date(time).getTime())
        ? new Date(time).toISOString()
        : null,
    },
  ];
}

type ClaudeLimit = { utilization: number; resets_at: string | null };

type ClaudeUsage = {
  subscription_type: string | null;
  rate_limits_available: boolean;
  rate_limits?: {
    five_hour?: ClaudeLimit;
    seven_day?: ClaudeLimit;
    seven_day_opus?: ClaudeLimit;
    seven_day_sonnet?: ClaudeLimit;
    model_scoped?: (ClaudeLimit & { display_name: string })[];
  };
};

function claudeUsage(data: ClaudeUsage) {
  const limits = data.rate_limits_available && data.rate_limits;
  const windows: Window[] = [];

  if (limits) {
    for (const key of [
      "five_hour",
      "seven_day",
      "seven_day_opus",
      "seven_day_sonnet",
    ] as const) {
      const limit = limits[key];

      if (limit)
        windows.push(...windowFor(key, limit.utilization, limit.resets_at));
    }

    for (const model of limits.model_scoped ?? []) {
      if (/^[\w .-]{1,64}$/.test(model.display_name)) {
        windows.push(
          ...windowFor(model.display_name, model.utilization, model.resets_at),
        );
      }
    }
  }

  return { plan: data.subscription_type, windows };
}

type CodexLimit = {
  usedPercent: number;
  windowDurationMins: number;
  resetsAt: number | null;
};

type CodexUsage = {
  planType: string | null;
  primary?: CodexLimit;
  secondary?: CodexLimit;
};

function codexUsage(data: CodexUsage) {
  const windows: Window[] = [];

  for (const key of ["primary", "secondary"] as const) {
    const limit = data[key];

    if (!limit) continue;

    const minutes = limit.windowDurationMins;

    const name =
      minutes === 300 ? "five_hour" : minutes === 10080 ? "seven_day" : key;

    windows.push(...windowFor(name, limit.usedPercent, limit.resetsAt));
  }

  return { plan: data.planType, windows };
}

async function readUsage(
  provider: Provider,
): Promise<{ plan: string | null; windows: Window[]; reason?: string }> {
  // Both CLIs accept newline-delimited control messages without a model prompt.
  const args =
    provider === "claude"
      ? [
          "-p",
          "--verbose",
          "--input-format",
          "stream-json",
          "--output-format",
          "stream-json",
          "--no-session-persistence",
          "--strict-mcp-config",
          "--tools",
          "",
          "--settings",
          '{"disableAllHooks":true}',
        ]
      : ["app-server"];

  const child = spawn(provider, args, {
    cwd: tmpdir(),
    stdio: ["pipe", "pipe", "ignore"],
  });

  const lines = createInterface({ input: child.stdout });
  let reason = "usage unavailable";

  const timer = setTimeout(() => {
    reason = "timeout";
    lines.close();
  }, 10000);

  child.on("error", (error: NodeJS.ErrnoException) => {
    reason = error.code === "ENOENT" ? "CLI missing" : "CLI failed";
    lines.close();
  });
  child.stdin.on("error", () => lines.close());

  const send = (message: string) => child.stdin.write(message + "\n");

  try {
    if (provider === "claude") {
      send(
        '{"type":"control_request","request_id":"usage","request":{"subtype":"get_usage","skip_behaviors":true}}',
      );
    } else {
      send(
        '{"id":1,"method":"initialize","params":{"clientInfo":{"name":"ravn_usage","version":"1"}}}',
      );
    }

    for await (const line of lines) {
      const reply = JSON.parse(line);

      if (provider === "claude") {
        if (reply.response?.request_id !== "usage") continue;

        if (reply.response.subtype !== "success") break;

        return claudeUsage(reply.response.response);
      }

      if (reply.id === 1) {
        if (!reply.result) break;

        send('{"method":"initialized"}');
        send('{"id":2,"method":"account/rateLimits/read"}');
      } else if (reply.id === 2) {
        if (!reply.result?.rateLimits) break;

        return codexUsage(reply.result.rateLimits);
      }
    }
  } catch {
    reason = "invalid CLI response";
  } finally {
    clearTimeout(timer);
    lines.close();
    child.stdin.destroy();
    child.kill("SIGKILL");
  }

  return { plan: null, windows: [], reason };
}

const args = process.argv.slice(2);

const selected = args.filter((arg) => arg !== "--json");

const usage = "Usage: node usage.ts [codex|claude] [--json]";

if (args.includes("--help")) {
  console.log(usage);
  process.exit(0);
}

const providers: Provider[] = ["codex", "claude"];

if (
  selected.length > 1 ||
  (selected.length && !providers.some((p) => p === selected[0]))
) {
  console.error(usage);
  process.exit(2);
}

const reports = await Promise.all(
  providers
    .values()
    .filter((p) => !selected.length || selected[0] === p)
    .map(async (provider) => {
      const report = await readUsage(provider);

      const plan =
        report.plan && /^[\w .-]{1,48}$/.test(report.plan) ? report.plan : null;

      const status = report.windows.length ? "ok" : "unavailable";

      return { provider, ...report, plan, status };
    }),
);

if (args.includes("--json")) {
  console.log(JSON.stringify(reports));
} else {
  for (const report of reports) {
    console.log(report.provider + (report.plan ? " · " + report.plan : ""));

    if (!report.windows.length)
      console.log("  " + (report.reason ?? "limits unavailable"));

    for (const limit of report.windows) {
      const reset = limit.resetsAt
        ? new Date(limit.resetsAt).toLocaleString()
        : "unknown";

      const label =
        limit.name === "five_hour"
          ? "5h"
          : limit.name === "seven_day"
            ? "weekly"
            : limit.name.replaceAll("_", " ");

      console.log(
        "  " + label,
        "·",
        limit.remainingPercent + "% left · resets",
        reset,
      );
    }
  }
}

if (!reports.some((r) => r.status === "ok")) process.exitCode = 1;

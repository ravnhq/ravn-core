#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { plainText } from "../../../plugins/agent/ravn-core/skills/statechart/scripts/backends/plain-text.ts";
import { readMessages } from "../../../plugins/agent/ravn-core/skills/statechart/scripts/frontends/messages.ts";

// Sets the exit code and drains, because process.exit() can deadlock here
// (nodejs/node#54918).
function main() {
  const args = process.argv.slice(2);

  // statechart asks `java -version` before it runs TLC.
  if (args[0] === "-version") {
    const r = spawnSync(process.env.STATECHART_JAVA ?? "java", args, {
      encoding: "utf8",
    });

    process.stderr.write(
      process.env.STATECHART_REPLAY ? 'openjdk version "21"\n' : r.stderr,
    );

    return process.env.STATECHART_REPLAY ? 0 : (r.status ?? 1);
  }

  const config = args.includes("-config")
    ? args[args.indexOf("-config") + 1]
    : undefined;

  const name = config ? path.basename(config, ".cfg") : "sany";

  const dump = args.includes("-dump")
    ? `${args[args.indexOf("-dump") + 2]}.dot`
    : undefined;

  const {
    STATECHART_RECORD: record,
    STATECHART_REPLAY: replay,
    STATECHART_LOG: log,
    STATECHART_PLAIN: plain,
  } = process.env;

  if (log && config)
    fs.appendFileSync(log, `## ${name}\n${fs.readFileSync(config, "utf8")}\n`);

  const TAG = /"chart-[0-9a-f]{32}"/g;

  const java = (folder: string, args: string[]) => {
    const r = spawnSync(process.env.STATECHART_JAVA ?? "java", args, {
      encoding: "utf8",
      maxBuffer: 1 << 30,
    });

    fs.writeFileSync(
      path.join(folder, `${name}.out`),
      (r.stdout + r.stderr).replace(TAG, '"chart"'),
    );

    if (r.status)
      fs.writeFileSync(path.join(folder, `${name}.exit`), `${r.status}\n`);

    return r;
  };

  if (record) {
    let tool = plain
      ? args.map((a, i) => (args[i - 1] === "-workers" ? "1" : a))
      : args;

    const wantsPlainText = tool.includes("tlc2.TLC") && !tool.includes("-tool");

    if (wantsPlainText)
      tool = tool.flatMap((a) => (a === "tlc2.TLC" ? [a, "-tool"] : [a]));
    const r = java(record, tool);

    if (dump && fs.existsSync(dump))
      fs.copyFileSync(dump, path.join(record, "graph.dot"));

    if (plain && tool.includes("-tool"))
      java(
        plain,
        tool
          .filter((a) => a !== "-tool")
          .map((a, i, all) =>
            all[i - 1] === "-metadir" || all[i - 2] === "-dump"
              ? `${a}-plain`
              : a,
          ),
      );

    const shown = (text: string) =>
      wantsPlainText ? [...plainText(readMessages(text))].join("") : text;

    process.stdout.write(shown(r.stdout));
    process.stderr.write(shown(r.stderr));

    return r.status ?? 1;
  }

  if (!replay)
    throw new Error("Set STATECHART_RECORD or STATECHART_REPLAY to a folder.");

  const file = (ext: string) => path.join(replay, `${name}${ext}`);

  if (dump && fs.existsSync(path.join(replay, "graph.dot")))
    fs.copyFileSync(path.join(replay, "graph.dot"), dump);

  const tag = fs.existsSync("ChartRun.tla")
    ? fs.readFileSync("ChartRun.tla", "utf8").match(TAG)?.[0]
    : undefined;

  const saved = fs.readFileSync(file(".out"), "utf8");

  process.stdout.write(
    tag ? saved.replace(/(<<\s*)"chart"(?=,)/g, `$1${tag}`) : saved,
  );

  return fs.existsSync(file(".exit"))
    ? Number(fs.readFileSync(file(".exit"), "utf8"))
    : 0;
}

// A reader that closes early does not change the exit code.
for (const stream of [process.stdout, process.stderr])
  stream.on("error", () => {});

process.exitCode = main();

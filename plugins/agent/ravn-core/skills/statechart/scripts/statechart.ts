import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inspect, parseArgs } from "node:util";
import { killGroup } from "./run.ts";

const USAGE =
  "Usage: node statechart.ts SPEC.tla [--config FILE] [--view FILE] [--out DIR]\n\nChecks SPEC.tla with TLC and draws its state graph as Mermaid. Above 500 states, the chart\ndraws only the paths to the rules that break, and with no rule broken there is no chart.mmd.\n  --config FILE  TLC config. Default: SPEC.cfg beside the spec.\n  --view FILE    A module that exports state(vars) and, if you want, step(action, from, to),\n                 group(vars), colors, and title. state() returns a string for a flat chart, an\n                 array for parent states, or an object for regions. Default: each state's values.\n                 colors gives each group blue, orange, purple, yellow, teal, tan, or pink.\n  --out DIR      Where to write report.md, chart.mmd, tlc.out, and tlc-RULE.out for each\n                 property that breaks and each rule that breaks off the chart. The folder must\n                 be new or empty. Default: SPEC-chart.\nExit code: TLC's own on the config as written: 0 when every rule holds, 1 when a rule breaks,\nand 2 when TLC stops with an error, a signal kills the check, or the command cannot run. 130 or\n143 when SIGINT or SIGTERM stops the check. Exits 0 and 1 write output, and a signal that comes\nafter the files are in place gives 130 or 143 and leaves them there.";

let stop: NodeJS.Signals | undefined;

let finished = false;

const stopped = new Promise<void>((resolve) => {
  for (const name of ["SIGINT", "SIGTERM"] as const)
    process.on(name, () => {
      stop ??= name;
      resolve();

      // Only the output is left, and a slow reader can hold it up. The signal
      // now ends the command as if nothing listened for it.
      if (finished) {
        process.removeAllListeners(name);
        process.kill(process.pid, name);
      }
    });
});

function readArgs() {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        config: { type: "string" },
        view: { type: "string" },
        out: { type: "string" },
      },
    });

    if (positionals.length !== 1) throw new Error("Give one SPEC.tla.");

    return { flags: values, specFile: positionals[0] };
  } catch (error) {
    throw new Error(
      (error instanceof Error ? error.message : inspect(error)) +
        "\n\n" +
        USAGE,
      { cause: error },
    );
  }
}

const codeOf = (error: Error | string) =>
  error instanceof Error && "code" in error ? error.code : undefined;

let exitCode = 2;

let report: Buffer | undefined;

let wrote = "";

try {
  const { flags, specFile } = readArgs();
  const configFile = flags.config ?? specFile.replace(/\.tla$/, ".cfg");

  if (!fs.existsSync(configFile))
    throw new Error(
      "Cannot find the TLC config " + configFile + ". Pass --config FILE.",
    );
  const out = flags.out ?? specFile.replace(/\.tla$/, "-chart");
  let entries: string[] = [];
  let dest: string;

  try {
    entries = fs.readdirSync(out);
    dest = fs.realpathSync(out);
  } catch (error) {
    if (codeOf(error instanceof Error ? error : "") !== "ENOENT")
      throw new Error(
        out +
          " cannot be the output folder. " +
          (error instanceof Error ? error.message : inspect(error)) +
          ". Pass --out with a new folder.",
        { cause: error },
      );

    if (fs.lstatSync(out, { throwIfNoEntry: false }))
      throw new Error(
        out +
          " cannot be the output folder. It is a broken link. Pass --out with a new folder.",
        { cause: error },
      );
    dest = path.resolve(out);
  }

  if (entries.length)
    throw new Error(
      out +
        " is not empty. It has " +
        entries.sort()[0] +
        ". The command writes only to a new or empty folder. Pass --out with a new folder.",
    );

  let base = path.dirname(dest);

  while (!fs.existsSync(base)) base = path.dirname(base);

  const stage = fs.mkdtempSync(
    path.join(base, "." + path.basename(dest) + ".statechart-"),
  );

  let tmp: string | undefined;
  let worker: ChildProcess | undefined;
  let janitor: ChildProcess | undefined;

  try {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "statechart-"));

    worker = spawn(
      process.execPath,
      [
        ...process.execArgv,
        path.join(import.meta.dirname, "worker.ts"),
        stage,
        specFile,
        configFile,
        ...(flags.view ? [flags.view] : []),
      ],
      {
        detached: true,
        windowsHide: true,
        stdio: ["ignore", "inherit", "inherit"],
        env: { ...process.env, TMPDIR: tmp, TMP: tmp, TEMP: tmp },
      },
    );

    // A spawn that fails also emits "error", after the throw below. Unheard, it
    // would end the command with exit 1, which means that a rule breaks.
    worker.on("error", () => {});

    if (worker.pid === undefined)
      throw new Error("Cannot start the check with " + process.execPath + ".");
    const pid = worker.pid;
    janitor = spawn(
      process.execPath,
      [
        ...process.execArgv,
        path.join(import.meta.dirname, "janitor.ts"),
        String(pid),
        stage,
        tmp,
      ],
      {
        detached: true,
        windowsHide: true,
        stdio: ["pipe", "ignore", "ignore"],
      },
    );

    janitor.on("error", () => {});

    if (janitor.pid === undefined)
      throw new Error("Cannot start the check with " + process.execPath + ".");

    const exited = new Promise<void>((resolve) =>
      worker?.on("exit", () => resolve()),
    );

    await Promise.race([stopped, exited]);
    await killGroup(pid);
    await exited;

    // See marker() in worker.ts. Without one, the check did not finish.
    const verdict = [0, 1, 2].find((code) =>
      fs.existsSync(path.join(stage, "exit-" + code)),
    );

    if (stop) {
      console.error(stop + " stopped the check, so the command wrote nothing.");
      exitCode = 128 + os.constants.signals[stop];
    } else if (verdict === undefined && worker.signalCode) {
      console.error(
        worker.signalCode + " killed the check, so the command wrote nothing.",
      );
      exitCode = 2;
    } else if (verdict === 0 || verdict === 1) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });

      try {
        fs.renameSync(path.join(stage, "exit-" + verdict), dest);
      } catch (error) {
        if (
          codeOf(error instanceof Error ? error : "") !== "ENOTEMPTY" &&
          codeOf(error instanceof Error ? error : "") !== "EEXIST"
        )
          throw error;
        throw new Error(
          path.join(out, fs.readdirSync(dest).sort()[0]) +
            " appeared while the check ran, so the command wrote nothing. Pass --out with a new folder.",
          { cause: error },
        );
      }

      report = fs.readFileSync(path.join(dest, "report.md"));
      wrote = "\nWrote " + out;
      exitCode = verdict;
    } else exitCode = 2;
  } finally {
    // The command ends by draining, so a child that still runs would hold it
    // open. Kill both, even when a removal throws, and as a kill can fail, stop
    // waiting for them.
    worker?.kill("SIGKILL");

    try {
      try {
        fs.rmSync(stage, { recursive: true, force: true });
      } finally {
        if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
      }
    } finally {
      janitor?.kill("SIGKILL");
      // A janitor that outlived the kill now stops the check and cleans up. Its
      // stdin closes only here, so it does not race the removals above.
      janitor?.stdin?.destroy();
      janitor?.unref();
      worker?.unref();
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : inspect(error));
  exitCode = 2;
}

// A signal that arrived while this thread was busy is delivered later, while the
// output drains, so none is lost.
finished = true;

if (report) {
  process.stdout.write(report);
  console.log(wrote);
}

// Draining, not process.exit(), for the reason end() in worker.ts gives.
process.exitCode = exitCode;

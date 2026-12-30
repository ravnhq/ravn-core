import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inspect } from "node:util";
import { checkView } from "./frontends/view.ts";
import { isText } from "./ir.ts";
import { compile } from "./pipeline.ts";
import { check } from "./run.ts";

const [stage, specFile, configFile, viewFile] = process.argv.slice(2);

// The marker "exit-CODE" in the stage says that the check finished, and with which
// code. It appears in one step, so a worker that is killed earlier leaves none.
const marker = (code: number) => path.join(stage, "exit-" + code);

// process.exit() can deadlock: it joins V8's background threads, and one of them
// can be waiting for a garbage collection that only this blocked thread can run
// (nodejs/node#54918). A view can leave timers running, so this process cannot
// just drain either, and it kills itself. It does not wait for stdout or stderr,
// which the view controls. process.exit() does not wait for them either.
const end = () => process.kill(process.pid, "SIGKILL");

// Node 26 evaluates an imported module synchronously when its graph has no
// top-level await, and then prints a source banner to stderr for a thrown
// primitive even though the import is caught. A loader that awaits keeps the
// view on the asynchronous path, where only this script reports the throw.
async function loadView(file: string) {
  const loader = path.join(stage, "view-loader.mjs");
  const url = JSON.stringify(pathToFileURL(path.resolve(file)).href);

  fs.writeFileSync(
    loader,
    "import * as view from " + url + ";\nawait null;\nexport { view };\n",
  );

  const loaded: { view: object } = await import(pathToFileURL(loader).href);

  return loaded.view;
}

try {
  const view = checkView(viewFile ? await loadView(viewFile) : {}, inspect);

  const { files, exit } = compile(await check(specFile, configFile), view);
  const draft = path.join(stage, "draft");
  fs.mkdirSync(draft);

  for (const [name, parts] of files) {
    const fd = fs.openSync(path.join(draft, name), "wx");

    try {
      for (const part of parts)
        fs.writeSync(fd, isText(part) ? Buffer.from(part) : part);
      fs.writeSync(fd, "\n");
    } finally {
      fs.closeSync(fd);
    }
  }

  fs.renameSync(draft, marker(exit));
  end();
} catch (error) {
  // Whatever fails here, even the marker, the worker ends. Without a marker, the
  // command gives exit 2.
  try {
    // The view can throw anything. Object() boxes a primitive, so only a thrown
    // object can carry a message of its own.
    const thrown: { message?: string | number | boolean | object | null } =
      Object(error);

    console.error(
      Object(error) === error && isText(thrown.message)
        ? thrown.message
        : inspect(error),
    );
    fs.mkdirSync(marker(2));
  } finally {
    end();
  }
}

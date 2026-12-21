import { execFile } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import {
  bookmarks,
  isString,
  type JsonObject,
  checkSetup,
  readPost,
  search,
  tools,
  type Runtime,
} from "./core.ts";

export { tools };

function runtime(signal?: AbortSignal): Runtime {
  return {
    env: { get: async (name) => process.env[name] },
    fs: {
      exists: (path) =>
        access(path).then(
          () => true,
          () => false,
        ),
      read: (path) => readFile(path, "utf8"),
    },
    clock: {
      now: async () => Date.now(),
      sleep: (ms) => sleep(ms, undefined, { signal }),
    },
    http: {
      async fetch(url, { headers, timeoutMs }) {
        signal?.throwIfAborted();
        const timeout = AbortSignal.timeout(timeoutMs);

        const response = await fetch(url, {
          headers,
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });

        return {
          status: response.status,
          ok: response.ok,
          headers: Object.fromEntries(response.headers),
          text: await response.text(),
        };
      },
    },
    process: {
      run([file, ...args], { cwd, env, timeoutMs }) {
        return new Promise((resolve, reject) => {
          execFile(
            file,
            args,
            {
              cwd,
              env: {
                PATH: process.env.PATH,
                HOME: process.env.HOME,
                USERPROFILE: process.env.USERPROFILE,
                SystemRoot: process.env.SystemRoot,
                TMPDIR: process.env.TMPDIR,
                TEMP: process.env.TEMP,
                LANG: process.env.LANG,
                ...env,
              },
              signal,
              timeout: timeoutMs,
              maxBuffer: 4 * 1024 * 1024,
            },
            (error, stdout, stderr) => {
              const truncated =
                error?.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER";

              if (error && !truncated && !Number.isInteger(error.code)) {
                reject(
                  error.killed
                    ? new Error("CLI timed out")
                    : new Error(String(error.code ?? "CLI failed")),
                );

                return;
              }

              resolve({
                exitCode: Number(error?.code ?? 0),
                stdout,
                stderr,
                isStdoutTruncated: truncated,
              });
            },
          ).stdin?.end();
        });
      },
    },
  };
}

export async function invoke(
  name: string,
  input: JsonObject,
  signal?: AbortSignal,
): Promise<string> {
  signal?.throwIfAborted();
  const host = runtime(signal);

  if (name === "check") return checkSetup(host);
  const tool = tools.find((t) => t.name === name);

  if (!tool)
    throw new Error(
      "Expected read_x_post, search_x_bookmarks, search_x or check.",
    );

  const properties: Record<string, { type: string } | undefined> =
    tool.inputSchema.properties;

  for (const [key, value] of Object.entries(input)) {
    const type = Object.hasOwn(properties, key) && properties[key]?.type;

    if (
      !(type === "integer"
        ? Number.isInteger(value)
        : type === "string" && isString(value))
    )
      throw new Error("Invalid X Reader argument.");
  }

  const reply = await (name === "read_x_post"
    ? readPost(host, input)
    : name === "search_x_bookmarks"
      ? bookmarks(host, input)
      : search(host, input));

  signal?.throwIfAborted();

  if (reply.deny) throw new Error(reply.deny);

  return reply.result ?? "";
}

import { isJsonObject, type Json } from "./core.ts";
import { readFileSync } from "node:fs";
import { invoke } from "./reader.ts";

try {
  const [name, ...extra] = process.argv.slice(2);

  if (!name || extra.length)
    throw new Error(
      "Run cli.ts TOOL with one JSON object on stdin, or cli.ts check.",
    );

  const input: Json =
    name === "check" ? {} : JSON.parse(readFileSync(0, "utf8"));

  if (!isJsonObject(input)) throw new Error("Expected a JSON object.");
  console.log(await invoke(name, input));
} catch (error) {
  console.error(
    error instanceof SyntaxError
      ? "Invalid JSON."
      : error instanceof Error
        ? error.message
        : "X Reader failed.",
  );
  process.exitCode = 1;
}

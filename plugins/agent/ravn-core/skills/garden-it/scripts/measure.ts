import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function findings(path: string | number): string[] {
  const ids: unknown = JSON.parse(readFileSync(path, "utf8"));

  assert.ok(Array.isArray(ids), "Expected a JSON array of finding IDs");

  for (const id of ids) {
    assert.match(id, /^\S(?:.*\S)?$/u, "Expected a nonblank finding ID");
  }

  assert.equal(new Set(ids).size, ids.length, "Duplicate finding ID");

  return ids.sort();
}

const current = findings(0);

const baseline = process.argv[2];

if (baseline) {
  const before = new Set(findings(baseline));

  if (current.length >= before.size || current.some((id) => !before.has(id))) {
    throw new Error("A focused fix must remove findings without adding any");
  }
}

console.log(JSON.stringify(current));

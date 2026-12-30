import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after } from "node:test";

// One folder per test file for everything its tests write, removed when the
// file's tests end.
const root = fs.mkdtempSync(path.join(os.tmpdir(), "statechart-test-"));

const remove = () => fs.rmSync(root, { recursive: true, force: true });

const pause = new Int32Array(new SharedArrayBuffer(4));

// The janitor of a command that a failed test killed can remove these folders at
// the same time, and rmSync then stops early. Try again until they are gone.
after(() => {
  const end = Date.now() + 10_000;

  while (Date.now() < end) {
    try {
      remove();
    } catch {
      // The next turn tries again.
    }

    if (!fs.existsSync(root)) return;
    Atomics.wait(pause, 0, 0, 50);
  }

  remove();
  assert.ok(!fs.existsSync(root), "Cannot remove " + root);
});

export const scratch = (prefix: string) =>
  fs.mkdtempSync(path.join(root, prefix));

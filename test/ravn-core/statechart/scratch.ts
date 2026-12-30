import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after } from "node:test";

// One folder per test file for everything its tests write, removed when the
// file's tests end.
const root = fs.mkdtempSync(path.join(os.tmpdir(), "statechart-test-"));

const remove = () => fs.rmSync(root, { recursive: true, force: true });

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
  }

  remove();
});

export const scratch = (prefix: string) =>
  fs.mkdtempSync(path.join(root, prefix));

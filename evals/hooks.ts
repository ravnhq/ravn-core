import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { TestCase } from "promptfoo";
import { z } from "zod";
import { arms, runnerName, runners, subjectHomes } from "./skill-eval.ts";
import { applyEdits } from "./workspace-repo.ts";

const setupSchema = z.object({
  fixture: z.string(),
  edits: z.array(
    z.object({ path: z.string(), find: z.string(), replace: z.string() }),
  ),
});

// Promptfoo 0.125.1 passes only the test to beforeEach, so reset every
// subject arm. The job's grader and credential seeds live outside this tree.
function resetSubjectHomes() {
  const runner = runners.find(
    (candidate) => runnerName(candidate) === process.env.RAVN_EVALS_RUNNER,
  );

  const seed = process.env.RAVN_EVALS_SEED;

  if (!runner || !seed) throw new Error("Missing trial runner or home seed");

  const root = subjectHomes();
  rmSync(root, { recursive: true, force: true });

  for (const arm of arms) {
    const home = join(root, arm);
    mkdirSync(home, { recursive: true, mode: 0o700 });

    // Codex runs commands in a login shell, and some systems (nix-darwin, for
    // one) reset PATH in the system profile, which hides node from the agent.
    for (const profile of [".bash_profile", ".zprofile"])
      writeFileSync(
        join(home, profile),
        `export PATH="${dirname(process.execPath)}:$PATH"\n`,
      );

    if (runner.harness === "claude-code") continue;

    const config =
      runner.harness === "pi"
        ? "pi"
        : runner.model.startsWith("openrouter/")
          ? ".codex-openrouter"
          : ".codex";

    cpSync(join(seed, config), join(home, config), { recursive: true });
  }
}

// Agents work in promptfoo's per-step copies (`copy_working_dir`), so only a
// test's own setup ever writes to the workspaces they are copied from. Each
// step starts them over from the pristine set run.ts made, then applies the
// test's edits, so no setup carries into the next test.
export function extensionHook(hookName: string, context: { test?: TestCase }) {
  const workspacesDir = process.env.RAVN_EVALS_WORKSPACES;

  const pristineDir = process.env.RAVN_EVALS_PRISTINE;

  if (
    hookName !== "beforeEach" ||
    workspacesDir === undefined ||
    pristineDir === undefined
  ) {
    return;
  }

  resetSubjectHomes();

  rmSync(workspacesDir, { recursive: true, force: true });

  cpSync(pristineDir, workspacesDir, {
    recursive: true,
    verbatimSymlinks: true,
  });

  const setup = setupSchema.safeParse(context.test?.metadata);

  if (!setup.success) {
    return;
  }

  const { fixture, edits } = setup.data;

  for (const arm of arms) {
    applyEdits(join(workspacesDir, fixture, arm), edits);
  }
}

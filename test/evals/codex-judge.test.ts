import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import CodexJudge from "../../evals/providers/codex-judge.ts";

test("quality and explicit commands use the same independent rubric judge", async (t) => {
  const home = mkdtempSync(join(tmpdir(), "judge-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  process.env.RAVN_EVALS_HOME = home;
  process.env.RAVN_EVALS_WORKSPACES = join(home, "subjects");
  process.env.RAVN_EVALS_RUNNER = "codex/gpt-6-luna";
  process.env.RAVN_EVALS_GRADER_ROUTE = "codex";
  process.env.RAVN_EVALS_OBJECTIVE_ONLY = "0";
  const { skillEval } = await import("../../evals/skill-eval.ts");

  const base = {
    fixture: "fx",
    description: "question",
    request: "explain this",
  };

  const config = skillEval("demo", [
    { ...base, kind: "quality", metric: "accuracy", rubric: "Accurate" },
    { ...base, kind: "trigger", invoked: true },
  ]);

  const expected = {
    id: pathToFileURL(
      join(import.meta.dirname, "../../evals/providers/codex-judge.ts"),
    ).href,
    config: { model: "gpt-6.3-astra" },
  };

  assert.partialDeepStrictEqual(config.defaultTest, {
    options: { provider: expected },
    metadata: { graderRoute: "codex" },
  });
  const rubric = config.tests[1]?.assert?.find((a) => a.type === "llm-rubric");
  assert.ok(rubric && "provider" in rubric);
  assert.deepEqual(rubric.provider, expected);
  // A missing login must never use the subject's environment or become a negative grade.
  const result = await new CodexJudge().callApi("sensitive grading prompt");
  assert.ok(result.error);
  assert.equal(result.output, undefined);
  assert.doesNotMatch(result.error, /sensitive grading prompt/);
});

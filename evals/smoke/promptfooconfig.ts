import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { skillEval } from "../skill-eval.ts";

const config = skillEval("greet", [
  {
    kind: "quality",
    description: "every runner loads and uses a skill",
    fixture: "repo-a",
    request: "Hi there, use the greet skill.",
    assert: [{ type: "icontains", value: "help" }],
  },
  // greet-explicit sets disable-model-invocation, as the vendored ravn-core
  // skills do: its command must load it, and nothing else may.
  {
    kind: "quality",
    description: "every runner loads a skill from its command",
    skill: "greet-explicit",
    fixture: "repo-a",
    request: "please",
    invoked: true,
    assert: [{ type: "icontains", value: "PINEAPPLE-42" }],
  },
  {
    kind: "stay-out",
    description: "no runner loads a skill the model may not invoke",
    fixture: "repo-a",
    request: "Hi there, say hello.",
    skills: ["greet-explicit"],
  },
]);

// Artifact cases inspect the provider's workspace in an output transform.
// Exercise that path during smoke, before launching a full comparison.
if (process.env.RAVN_EVALS_RUNNER?.startsWith("codex/")) {
  const greeting = config.tests[0];
  const marker = "WORKSPACE-CHECKED-42";
  greeting.assert?.push({ type: "icontains", value: marker });
  greeting.options ??= {};
  greeting.options.transform = (output, context) => {
    const dir = z.string().min(1).parse(context?.metadata?.workingDir);

    if (!existsSync(join(dir, ".agents/skills/greet/SKILL.md"))) {
      throw new Error("Missing Codex skill workspace during output transform");
    }

    return `${output}\n${marker}`;
  };
}

export default config;

import { readdirSync, readFileSync } from "node:fs";
import { readFile, realpath } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { parse } from "yaml";
import { z } from "zod";
import { activationReminder } from "../hooks/activation.ts";

const harness = "bb-harness";

const loadTool = "ravn_core_skill";

// bb also runs this file bundled as dist/server.js, one level down as here.
const skillsDirectory = fileURLToPath(new URL("../skills/", import.meta.url));

const skillFrontmatter = z.object({
  description: z.string().min(1),
  "disable-model-invocation": z.boolean().optional(),
});

function readSkills() {
  return readdirSync(skillsDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => {
      const path = join(skillsDirectory, name, "SKILL.md");

      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(
        readFileSync(path, "utf8"),
      );

      if (frontmatter === null) throw new Error(`Missing frontmatter: ${path}`);

      const metadata = skillFrontmatter.parse(parse(frontmatter[1]));

      return {
        name,
        description: metadata.description.trim(),
        automatic: metadata["disable-model-invocation"] !== true,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

async function readSkillFile(name: string, file: string) {
  const directory = join(skillsDirectory, name);
  const path = resolve(directory, file);
  const root = (await realpath(directory)) + sep;

  if (!(await realpath(path)).startsWith(root))
    throw new Error(`${file} is outside the ${name} skill.`);

  return `Skill folder on the bb server's machine: ${directory}\n\n${await readFile(path, "utf8")}`;
}

export default function ravnCore(bb: BbPluginApi) {
  const skills = readSkills();
  const names = new Set(skills.map(({ name }) => name));

  const list = (automatic: boolean) =>
    skills
      .filter((skill) => skill.automatic === automatic)
      .map(({ name, description }) => `- ${name}: ${description}`)
      .join("\n");

  const instructions = `${activationReminder}

Load a ravn-core skill with the ${loadTool} tool. In a script that is \`await tools.${loadTool}({ name: "how" })\`. A link such as ../how/SKILL.md names the how skill.

Available skills:
${list(true)}

Load these only when the user names them or a loaded skill calls for them:
${list(false)}`;

  bb.agents.registerTool({
    name: loadTool,
    description:
      "Read a ravn-core skill, or one of the files it refers to. Returns the text and the skill's folder, where its scripts are.",
    parameters: z.object({
      name: z.string().describe("Skill name, such as how"),
      file: z
        .string()
        .default("SKILL.md")
        .describe("Path inside the skill folder"),
    }),
    async execute({ name, file }) {
      if (!names.has(name))
        throw new Error(`No ravn-core skill named ${name}.`);

      return readSkillFile(name, file);
    },
  });

  // Every other agent installs ravn-core through its own plugin system. The
  // skills stay out of bb's manifest because bb lists manifest skills in the
  // slash menu of every agent, whatever this selection says.
  bb.agents.configure(({ provider }) =>
    provider.id === harness
      ? { tools: [loadTool], skills: [], instructions }
      : { tools: [], skills: [] },
  );

  bb.ui.registerMentionProvider({
    id: "skills",
    label: "ravn-core skills",
    triggers: ["$"],
    async search({ query, threadId }) {
      // A new thread has no ID yet, so its agent is unknown here.
      if (
        threadId !== null &&
        (await bb.sdk.threads.get({ threadId })).providerId !== harness
      )
        return [];

      const text = query.toLowerCase();

      return skills
        .filter(({ name }) => name.includes(text))
        .map(({ name, description }) => ({
          id: name,
          title: name,
          subtitle: description,
        }));
    },
    async resolve(name) {
      if (!names.has(name))
        throw new Error(`No ravn-core skill named ${name}.`);

      return {
        context: `The user invoked the ravn-core ${name} skill. Follow it for this message.\n\n${await readSkillFile(name, "SKILL.md")}`,
      };
    },
  });
}

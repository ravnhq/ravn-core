import assert from "node:assert/strict";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import {
  skillBytesBudget,
  validateSkills,
} from "../scripts/validate-skills.ts";

const repoDir = join(import.meta.dirname, "..");

const copyDir = mkdtempSync(join(tmpdir(), "validate-skills-"));

const repoProbe = ".agents/skills/probe-fixture";

const shippedProbe = "plugins/agent/ravn-core/skills/probe-fixture";

before(() => {
  for (const dir of [
    "plugins",
    ".agents/skills",
    ".claude/skills",
    ".pi/skills",
  ]) {
    cpSync(join(repoDir, dir), join(copyDir, dir), {
      recursive: true,
      verbatimSymlinks: true,
    });
  }
});

after(() => {
  rmSync(copyDir, { recursive: true, force: true });
});

const errorsWithProbe = (dir: string, skill: string) => {
  mkdirSync(join(copyDir, dir), { recursive: true });
  writeFileSync(join(copyDir, dir, "SKILL.md"), skill);

  try {
    return validateSkills(copyDir);
  } finally {
    rmSync(join(copyDir, dir), { recursive: true, force: true });
  }
};

const skill = (frontmatter: string, body = "# Probe\n") =>
  `---\n${frontmatter}\n---\n\n${body}`;

const probeMeta =
  "name: probe-fixture\ndescription: A throwaway validator probe.";

// Two bytes per character: under the budget in characters, over it in bytes.
const oversizedBody = "é".repeat(skillBytesBudget / 2);

test("the repository's skills pass validation", () => {
  assert.deepEqual(validateSkills(repoDir), []);
});

const accepted: [string, string, string][] = [
  [
    "a shipped skill that explicitly allows automatic invocation",
    shippedProbe,
    skill(`${probeMeta}\ndisable-model-invocation: false`),
  ],
  [
    "a repo-local skill with a single-line description",
    repoProbe,
    skill("name: probe-fixture\ndescription: A throwaway validator probe."),
  ],
  [
    "a shipped skill with every allowed frontmatter field",
    shippedProbe,
    skill(
      `${probeMeta}\nlicense: See LICENSE.txt\ncompatibility: Requires git\ndisable-model-invocation: true\nmetadata:\n  proof: subjective`,
    ),
  ],
  [
    "a repo-local skill with a harness-specific field",
    repoProbe,
    skill(`${probeMeta}\nargument-hint: "[version]"`),
  ],
  [
    "a skill exactly at the size budget",
    shippedProbe,
    skill(
      probeMeta,
      "x".repeat(skillBytesBudget - skill(probeMeta, "").length),
    ),
  ],
];

for (const [label, dir, text] of accepted) {
  test(`accepts ${label}`, () => {
    assert.deepEqual(errorsWithProbe(dir, text), []);
  });
}

const invalidHeaders: [string, string, string][] = [
  [
    "a skill whose name differs from its directory",
    skill("name: probe-renamed\ndescription: A throwaway validator probe."),
    "frontmatter name must match directory name `probe-fixture`",
  ],
  [
    "a skill with an empty description",
    skill("name: probe-fixture\ndescription:"),
    "frontmatter must define a non-empty description",
  ],
  [
    "a skill whose description is a bare block indicator",
    skill("name: probe-fixture\ndescription: >-"),
    "frontmatter must define a non-empty description",
  ],
  [
    "a skill with a blank quoted description",
    skill('name: probe-fixture\ndescription: "  "'),
    "frontmatter must define a non-empty description",
  ],
  ["a skill without frontmatter", "# Probe\n", "missing YAML frontmatter"],
];

const rejected: [string, string, string, string][] = [
  [
    "a quoted invocation flag that readers can interpret as truthy",
    shippedProbe,
    skill(`${probeMeta}\ndisable-model-invocation: "false"`),
    "disable-model-invocation must be a boolean",
  ],
  [
    "a shipped skill with a field outside the allowlist",
    shippedProbe,
    skill(`${probeMeta}\nargument-hint: "[version]"`),
    "frontmatter field `argument-hint` is not allowed",
  ],
  [
    "a shipped skill with the experimental allowed-tools field",
    shippedProbe,
    skill(`${probeMeta}\nallowed-tools: Read`),
    "frontmatter field `allowed-tools` is not allowed",
  ],
  [
    "a shipped skill with an unknown metadata key",
    shippedProbe,
    skill(`${probeMeta}\nmetadata:\n  owner: someone`),
    "frontmatter field `metadata.owner` is not allowed",
  ],
  [
    "a shipped skill whose frontmatter is not valid YAML",
    shippedProbe,
    skill(`${probeMeta}\nlicense: [unclosed`),
    "frontmatter must be valid YAML",
  ],
  [
    "a shipped skill over the size budget in bytes",
    shippedProbe,
    skill(probeMeta, oversizedBody),
    `SKILL.md is ${Buffer.byteLength(skill(probeMeta, oversizedBody))} bytes, over the ${skillBytesBudget}-byte budget`,
  ],
  [
    "a repo-local skill over the size budget",
    repoProbe,
    skill(probeMeta, "x".repeat(skillBytesBudget)),
    `SKILL.md is ${skillBytesBudget + skill(probeMeta, "").length} bytes, over the ${skillBytesBudget}-byte budget`,
  ],
];

for (const [label, text, message] of invalidHeaders) {
  for (const dir of [repoProbe, shippedProbe])
    rejected.push([`${label} under ${dir}`, dir, text, message]);
}

for (const value of [
  "[]",
  "null",
  "false",
  "42",
  "text",
  "{proof: objective}",
  "{proof: null}",
]) {
  rejected.push([
    `metadata ${value}`,
    shippedProbe,
    skill(`${probeMeta}\nmetadata: ${value}`),
    value.startsWith("{")
      ? "metadata.proof must equal subjective"
      : "metadata must be a plain object",
  ]);
}

for (const [label, dir, text, message] of rejected) {
  test(`rejects ${label}`, () => {
    assert.deepEqual(errorsWithProbe(dir, text), [
      `${dir}/SKILL.md: ${message}`,
    ]);
  });
}

test("rejects a .claude repo skill that is a copy instead of a link", () => {
  const source = join(copyDir, ".agents/skills/probe-fixture");
  const copy = join(copyDir, ".claude/skills/probe-fixture");

  mkdirSync(source, { recursive: true });
  writeFileSync(join(source, "SKILL.md"), skill(probeMeta));
  cpSync(source, copy, { recursive: true });

  try {
    assert.deepEqual(validateSkills(copyDir), [
      ".claude/skills/probe-fixture: must be a symlink to .agents/skills/probe-fixture",
    ]);
  } finally {
    rmSync(copy, { recursive: true, force: true });
    rmSync(source, { recursive: true, force: true });
  }
});

test("checks relative links and GitHub heading anchors in both skill trees", () => {
  for (const probe of [repoProbe, shippedProbe]) {
    const dir = join(copyDir, probe);
    mkdirSync(join(dir, "references"), { recursive: true });

    try {
      writeFileSync(
        join(dir, "SKILL.md"),
        skill(
          probeMeta,
          [
            "# Approach `A`",
            "[same file](#approach-a)",
            "[other heading][dest]",
            "[external](https://example.com/missing.md#not-local)",
            "`[code](missing.md)`",
            "```md",
            "[example](missing.md)",
            "```",
            "[dest]: <references/Two words.md#rétry-once-1>",
          ].join("\n"),
        ),
      );
      const reference = join(dir, "references", "Two words.md");
      const headings = "# Rétry once\n\n# Rétry once\n";
      writeFileSync(reference, headings);
      assert.deepEqual(validateSkills(copyDir), []);

      writeFileSync(
        reference,
        `${headings}\n[missing](missing.md)\n[renamed](../SKILL.md#stale-heading)\n`,
      );
      assert.deepEqual(
        validateSkills(copyDir).map((error) => error.replace(/:\d+: /, ": ")),
        [
          `${probe}/references/Two words.md: missing Markdown link target: missing.md`,
          `${probe}/references/Two words.md: missing Markdown heading: ../SKILL.md#stale-heading`,
        ],
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("repo entries sharing a shipped name must resolve to that directory", (t) => {
  const root = mkdtempSync(join(tmpdir(), "skill-links-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shipped = join(root, shippedProbe);
  const entry = join(root, repoProbe);
  mkdirSync(shipped, { recursive: true });
  mkdirSync(entry, { recursive: true });
  const expected = [`${repoProbe}: must link to the shipped skill directory`];
  assert.deepEqual(validateSkills(root), expected);
  rmSync(entry, { recursive: true });
  const wrong = join(root, "wrong");
  symlinkSync(wrong, entry);
  assert.deepEqual(validateSkills(root), expected);
  mkdirSync(wrong);
  assert.deepEqual(validateSkills(root), expected);
  rmSync(entry);
  symlinkSync(shipped, entry);
  assert.deepEqual(validateSkills(root), []);
});

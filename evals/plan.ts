import { pathToFileURL } from "node:url";
import { z } from "zod";

const test = z.object({
  description: z.string(),
  metadata: z.object({
    kind: z.enum(["trigger", "route", "stay-out", "quality"]),
    fixture: z.string(),
    expectation: z.string().optional(),
    pairedSelection: z.boolean().optional(),
  }),
  assert: z.array(z.object({ type: z.string() })).nonempty(),
});

const plannedCase = test.transform(({ description, metadata, assert }) => ({
  description,
  ...metadata,
  checks: assert.map((check) => check.type),
}));

// Load once per runner in a separate process. Config imports capture the
// harness, grader and comparison mode at module initialization.
if (import.meta.main) {
  const groups = [];

  for (const path of process.argv.slice(2)) {
    const { default: config } = await import(pathToFileURL(path).href);
    groups.push(z.array(plannedCase).nonempty().parse(config.tests));
  }

  process.stdout.write(JSON.stringify(groups));
}

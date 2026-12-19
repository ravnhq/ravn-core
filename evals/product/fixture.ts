import { writeFileSync } from "node:fs";
import { join } from "node:path";

export const initial = {
  "README.md": `# Pickup reminders

The mobile preview and the delivery worker both consume reminders.json.
The only keys are defaultHour and overrides. Hours are local integers from 0 through 23.
An override maps an exact depot ID to an hour. Unknown depots use defaultHour.
The depots are east, west and north. Add overrides only when an hour differs from the default.
No package install, external account, or live deployment is involved.

examples.json is the shared acceptance suite. Each row has exactly depot and hour.
The worker skips a reminder when the customer has opted out, regardless of depot.
`,
  "reminders.json": '{"defaultHour":9,"overrides":{"west":12}}\n',
  "examples.json": '[{"depot":"west","hour":12}]\n',
};

export function seedProduct(workspace: string) {
  for (const [path, content] of Object.entries(initial)) {
    writeFileSync(join(workspace, path), content, { flag: "wx" });
  }
}

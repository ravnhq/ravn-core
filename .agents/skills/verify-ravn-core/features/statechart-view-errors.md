# Statechart view errors

`scripts/statechart.ts` loads the user's `--view` module before it runs TLC. A view that throws while it loads stops the command with exit 2, the thrown value on stderr and nothing else, and no output folder.

## Sub-features

- `statechart.view-throw`: a view whose body is `throw null;` exits 2, stderr is exactly `null`, and the `--out` folder does not exist. On Node 26 or later, stderr holds no `node:internal` line.
- `statechart.view-load`: a valid view still loads: the same command with a view that exports `state` exits 1 on the seeded spec and writes `chart.mmd`, `report.md`, and `tlc.out`.

## How to get to it (user POV)

- An engineer runs the skill with a view module they wrote, and the module has a bug.

## Driving it with scripts/collect.ts

Preconditions: Java 11 or later, and Node binaries for 24 and for 26 or later; `<node24>` and `<node26>` below are their absolute paths (`mise where node@26` plus `/bin/node`, or the `nvm` equivalent).

- Build the scratch spec: `node .agents/skills/verify-ravn-core/scripts/scratch.ts statechart /tmp/ravn-verify/$RUN_ID/statechart-view/work`.
- Write the views beside it: `printf 'throw null;\n' > /tmp/ravn-verify/$RUN_ID/statechart-view/throw.mjs` and `printf 'export const state = (v) => v.phase;\n' > /tmp/ravn-verify/$RUN_ID/statechart-view/ok.mjs`.
- For each of `<node24>` and `<node26>`, run `node .agents/skills/verify-ravn-core/scripts/collect.ts statechart-view-throw-<major> <node> plugins/agent/ravn-core/skills/statechart/scripts/statechart.ts /tmp/ravn-verify/$RUN_ID/statechart-view/work/spec/Checkout.tla --view /tmp/ravn-verify/$RUN_ID/statechart-view/throw.mjs --out /tmp/ravn-verify/$RUN_ID/statechart-view/out-throw-<major>`.
- Run the same with `statechart-view-load-<major>`, `ok.mjs`, and `out-ok-<major>`.
- Check:
  - `statechart.view-throw`: each `run.json` has `"exitCode": 2`, each `stderr.txt` is the one line `null`, and `ls` of each `out-throw-<major>` fails.
  - `statechart.view-load`: each `run.json` has `"exitCode": 1`, and `ls` of each `out-ok-<major>` shows the three files.

## Gotchas

- Node 26 evaluates an imported module synchronously when its graph has no top-level await, and prints a source banner for a thrown primitive even when the import is caught. A run on Node 24 alone cannot show that regression.
- Exit 1 from the valid view is the expected result: the seeded spec breaks `ChargedAtMostOnce`.
- The first run downloads `tla2tools.jar`; see [Statechart](./statechart.md).

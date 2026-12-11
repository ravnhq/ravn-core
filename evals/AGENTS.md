# Evals

Follow promptfoo's [Test Agent Skills guide](https://www.promptfoo.dev/docs/guides/test-agent-skills/). Before changing isolation, assertions, providers, or tracing, read the provider docs and the closest [upstream example](https://github.com/promptfoo/promptfoo/tree/main/examples). Prefer the skill-comparison pattern and built-in assertions. Check that the pinned release supports the option. The docs track main and can describe unreleased features. Record the constraint here if it forces a departure.

## Write a case

Write the request as an engineer would ask it inside the repo. Keep it short, vague, and open-ended. Leave the skill and repository names out so a natural request can test selection. For a routing near miss, choose a request that genuinely belongs to the sibling. For a stay-out case, choose work an agent should do directly.

Pick a slice whose code or history contains enough evidence to settle the question. The task should require the skill's workflow. For a history question, a rationale in an older commit with unrelated changes on top rewards tracing. If a nearby comment gives the answer outright, answering directly is correct.

Write PASS and FAIL conditions for the outcome the engineer needs. Anchor them to facts the fixture proves and accept equivalent answers grounded in those facts. Cite commits with `commit(fixture, subject)` so a re-freeze preserves the reference. Require a disclosed reference read only when the request needs that branch of the workflow. Compare quality across arms on the outcome each arm can deliver.

Assert workspace effects in the step's copy. Take the starting commit from the frozen fixture because the agent may advance main. Make hook-created state usable after the copy, for example by giving a local bare remote a relative URL. For workflows with intervening user approvals, start the case at the explicitly approved step.

## Private fixtures and paired changes

Per-skill cases and frozen history derive from private Ravn code. Fetch the pinned private suite with `pnpm eval:fetch`. A checkout without it can skip fixture-dependent tests. Use neutral fixture names and keep identifying names, quotations, configs, and source in the private ravnhq/ravn-core-evals repo. Keep frozen slices as bare repos so repo tooling cannot pick up a fixture working tree. Review the private PROVENANCE.md diff after freezing a slice.

Develop paired changes on a private branch. Pin its exact commit in `evals/private-ref.txt` and test the public revision with that pin. Land the private change first and verify the pinned commit remains reachable before landing the public change. A squash can leave the tested branch commit unreachable.

## Isolation and comparisons

- Use `copy_working_dir: "copy"`. With `true`, promptfoo can clone a clean without-skill workspace onto a detached HEAD while copying arms with untracked skills on main. That changes the Git task between arms.
- Keep `maxConcurrency: 1` within a job. The beforeEach hook rebuilds shared source workspaces before promptfoo copies them. Concurrent steps could copy another case's edits. Parallelize separate jobs with `--jobs` at 8 or below. At 36, runs exhausted Claude subscription quota and hit Codex capacity errors.
- Codex needs `sandbox_mode: "danger-full-access"` in disposable workspace copies. The workspace-write sandbox protects .git and .agents, where skills under test commit changes and write handoffs.
- Export `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` for first-party Claude runs. The isolated config directory cannot use the login in your real one. Keep the token out of OpenRouter runs because promptfoo inherits the parent environment. Organization-managed plugins can appear even in an isolated config, so restrict available skills to the arm under test.
- Keep the judge pinned. The default can fall back to Codex in your real home. Compare arms within the same harness, model, and grader route, and record the route with the evidence. For Pi, retain the provider and full model ID since the label contains only the final model name. Compare skill-nudge runs on the same route too. The Claude SDK can continue past an output limit, while OpenRouter can enforce the cap at generation.
- Read the report for a multi-arm verdict. Promptfoo's max-score fails losing arms by design, so a nonzero comparison exit alone cannot diagnose a regression. Inspect the JSON assertion reasons when the CLI truncates a failure.

After a runner or SDK change, run `pnpm eval:smoke` before interpreting skill scores. Keep the Codex SDK patch until the unpatched SDK passes `test/evals/codex-sdk.test.ts`. Node's readline splits on Unicode line and paragraph separators that can occur inside web search titles. CLI JSONL records must split on LF.

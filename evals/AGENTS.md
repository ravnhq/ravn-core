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

- Use `copy_working_dir: "copy"`. With `true`, promptfoo can clone a clean workspace onto a detached HEAD and omit untracked skills. Keep every arm on the same branch. Exclude only installed files from Git status so clean-tree checks see the project's state. Use `changedArtifactPaths` to detect changes to installed files too.
- Keep `maxConcurrency: 1` within a job. The beforeEach hook rebuilds shared source workspaces before promptfoo copies them. Concurrent steps could copy another case's edits. Parallelize separate jobs with `--jobs` at 8 or below. At 36, runs exhausted Claude subscription quota and hit Codex capacity errors.
- Codex needs `sandbox_mode: "danger-full-access"` in disposable workspace copies. The workspace-write sandbox protects .git and .agents, where skills under test commit changes and write handoffs.
- Use `skillRequest` for prompt substitution. We disable templating for Codex jobs because Promptfoo 0.125.1 tries to run test output transforms as config templates before the workspace exists. Keep the smoke case that reads a file from the completed step.
- Codex's trajectory check matches a skill path in a command. A listing or failed read can match, and a relative path can miss. Inspect the command output for the skill body before reporting actual reads. Use `referenceWasRead` for required references.
- Export `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` for first-party Claude runs. The isolated config directory cannot use the login in your real one. Keep the token out of OpenRouter runs because promptfoo inherits the parent environment. Organization-managed plugins can appear even in an isolated config, so restrict available skills to the arm under test.
- Keep the judge pinned. The default can fall back to Codex in your real home. Compare arms within the same harness, model, and grader route, and record the route with the evidence. For Pi, retain the provider and full model ID since the label contains only the final model name. Compare skill-nudge runs on the same route too. The Claude SDK can continue past an output limit, while OpenRouter can enforce the cap at generation.
- Require every planned check to pass. Promptfoo 0.125.1's max-score picks a relative winner even when both arms meet the task. We omit it so a tie can represent two successes or two failures. Read the per-arm counts alongside each delta.
- Keep smoke skills out of product trials. Compare the whole installed bundle against the empty arm. To attribute a change to one skill, compare revisions that differ only in that skill.
- A refusal is a task failure only when the fixture establishes that the request was authorized and feasible. Record the requested action, observed behavior, and evidence separately. Treat model access errors, missing traces and judge outages as evidence gaps. Review disputed grades blind to the model and arm.

After a runner or SDK change, run `pnpm eval:smoke` before interpreting skill scores. Keep the Codex SDK patch until the unpatched SDK passes `test/evals/codex-sdk.test.ts`. Node's readline splits on Unicode line and paragraph separators that can occur inside web search titles. CLI JSONL records must split on LF.

## Plan and interpret a run

For a judge-free pass, use `pnpm eval --objective-only --runners codex/gpt-6.3-astra`. This keeps whole cases whose assertions check workspace state, traces, skill use or literal output. It excludes any case that also needs a rubric. Report this subset separately. A passing subset cannot establish full workflow quality.

1. Run `node evals/run.ts --plan-only --skills <skill> --repeat 3` before spending tokens. Keep this output private. It expands the configs without provider login and prints the job files, checks, revisions and routes. Use a clean worktree and check the suite against `evals/private-ref.txt` when reporting release evidence.
2. Smoke the intended routes first. The default panel is Codex GPT-6.3 Astra, GPT-6 Sol, GPT-6 Luna, Claude Opus 5.5 and Claude Fable 5.2. Pi, Sonnet, older Astra, Sol 6.2 and OpenRouter routes require explicit `--runners`. Keep the same rubric judge across the comparison. Check the resolved model before crediting a new route.
3. Run `pnpm eval --skills <skill>` to check the current workflow and `pnpm eval:compare --skills <skill> --baseline-ref <commit>` to estimate the change. Prefer a fresh private directory via `--results` for concurrent runs. The default directory rotates to `.verify/eval-history-*/results`. Keep the plan and result files together. Raw outputs can contain private data.
4. Use `pnpm eval:report <directory>` to replay a planned run offline. Legacy files lack a denominator. Do not combine them with planned runs. Extra promptfoo filters can omit planned cases and make a run incomplete.
5. Report wins, losses, ties and missing pairs by case and model. Three repeats are a screening sample. Investigate any new loss on an important workflow and repeat the whole affected comparison on fresh workspaces. Never replace only failed observations. Separate explicit invocation, natural selection, routing and abstention. Selection pairs current with baseline only when the baseline contains the required skills and disclosed reference paths. Never treat an absent target as a routing failure.

See the [audit and design](../docs/research/eval-evidence.md) for the limits of these measurements.

### Test Codex discovery

The skill comparison installs skill files. It omits the packaged SessionStart hook and Pi extension. Test [the activation reminder](../.agents/skills/verify-ravn-core/features/activation.md) separately with identical skills in both arms. Report attempted and confirmed loads separately, alongside task outcomes, routine requests and token counts.

Run once with the CLI default, then repeat the entire comparison with `--codex-descriptions` in a new results directory. [Codex CLI 0.176.0 and later](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli) omit descriptions by default. The flag enables them in each isolated Codex subject home. It leaves the grader and your own settings alone. The plan and report record the override. Keep the two runs separate. A description edit cannot change the initial choice if the model only sees names.

## Evaluate product delivery and refusals

Use the public synthetic fixture for repeatable checks without private code. The full version checks an approved change, a missing decision and a read-only design review. The first two cases require a structured handoff and inspect the resulting files. The design case requires unchanged files plus separate maintainability and customer-outcome grades.

```sh
pnpm eval:product --objective-only --runners codex/gpt-6-luna
RAVN_EVALS_GRADER_ROUTE=codex pnpm eval:product --runners codex/gpt-6-sol
node evals/run.ts --product --objective-only --runners codex/gpt-6-luna --arms current,without-skill --repeat 2 --max-repeat 4 --plan-only
```

The last command previews a bounded experiment. Omit `--plan-only` to run it through `pnpm exec node` so Promptfoo is on PATH. A fixed run uses `--repeat` alone. With `--max-repeat`, a complete batch with an uncertain comparison doubles the repeats for its entire skill and runner up to the cap. A missing observation stops expansion. Each new batch enters the plan before launch. Budget for the cap, including every case and control in the group.

Use the default Sonnet 5.5 judge or set `RAVN_EVALS_GRADER_ROUTE=codex` for GPT-6.3 Astra with a separate temporary home. OpenRouter still grades with Sonnet. A different judge route grades a fresh run. It does not adjudicate the identical output twice. Avoid self-grading for decisions and review disagreements blind to the subject. Only send private cases to routes authorized for that data.

The pinned Promptfoo beforeEach hook lacks an arm identifier. It resets all subject homes before each step, so keep concurrency at one within a job. Each job has a temporary Promptfoo database. Replay the result files with `pnpm eval:report` after cleanup. Disposable logins never write back to your own credentials. A refresh may require signing in again. For untrusted agents use separate disposable machines. Directory separation cannot contain full-access processes.

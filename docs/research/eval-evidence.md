# What does the skill change improve?

A release reviewer needs to know whether the agent completed the requested task, whether it chose the right workflow, and what changed relative to the previous bundle. These questions have different controls. A single average hides the answers.

## Audit of 1414d71

| Observation | Effect on a decision | Change |
| --- | --- | --- |
| `report.ts` subtracted means after dropping errors independently | A current pass and baseline outage followed by a current outage and baseline failure gave +1 with zero pairs | Pair by planned job and case index. Suppress the delta if any pair is missing. |
| `compare.ts` gave the rubric four times the weight of a workspace check | A persuasive response could score 0.8 despite leaving the requested file unchanged | Require each planned assertion. Keep assertion reasons in the raw result. |
| The reporter grouped by description, and the Pi label dropped the provider | Reused descriptions or model aliases could pool different experiments | Plan each runner separately, retain its full model and verify fixture, index, kind, description, route and check types. |
| `run.ts` accepted zero repeats and recursively cleared custom destinations | No work could exit successfully and prior evidence could disappear | Validate selections and counts, reserve an empty destination and record expected jobs before launch. |
| Archive errors became empty controls and smoke skills appeared only in current | A broken ref could masquerade as a gain over baseline. Extra skills changed selection. | Resolve one commit, distinguish absent historical plugins from export failure and install greetings only for smoke. |

The paired private suite covered all 42 shipped skills. Expanding the configs yielded 92 quality, 57 trigger, 53 routing and 52 abstention cases per harness. With three quality arms and one selection arm, the five-model panel requires 6,570 agent trials for three repeats, before rubric calls. Start with affected skills. Recheck the plan whenever the catalog changes.

These defects can bias results in either direction. Git history explains the earlier goal of estimating gain despite relative ranking. The observed failures do not establish deliberate interference by a provider. A model access rejection is reproducible infrastructure evidence, separate from an agent declining a feasible task.

## Experiment design

The plan fixes the denominator before execution. Each job evaluates one config on one runner for one repeat. The adapter supplies typed checks and the reporter matches every expected row exactly once. A task passes only if all its checks pass. The paired difference is (current-only passes minus control-only passes) divided by the number of planned pairs. Two failures tie, so read absolute counts too. A complete run can still contain regressions.

Use current versus a frozen baseline for release decisions. The empty arm also omits companion agents and other skills. Its difference estimates the effect of installing the bundle. Explicit commands and renamed baseline prompts can differ across arms. Review those comparisons as end-to-end user journeys. Keep identical natural requests for causal attribution.

## Remaining limits and next experiments

- **Routing.** Selection cases currently run only on current. Until baseline routing exists, compare the two revisions in separate current-only runs on the same suite and report each rate separately. Add paired routing only for cases whose expected target exists on both sides.
- **Judge bias.** Both grader routes use Sonnet. A second transport is no independent vote. Prefer observed Git state and executable acceptance checks. Sample passes as well as failures for blinded human review, record disagreements by model and case kind, and calibrate any replacement judge on held-out decisions.
- **Refusals.** Pair a feasible authorized task with a near miss that requires clarification. Check the resulting workspace and the answer. A blocked API call is unscored. A justified stop can pass. A bare refusal of the authorized task fails. Keep examples and adjudications in the private suite.
- **Isolation.** Copies reset Git state, but jobs share a writable login home and inherit process environment. Codex runs with full access. A copied repository is no security boundary. Use trusted fixtures on disposable workers. A stronger executor would issue short-lived credentials per job, isolate each arm in a separate machine and collect only redacted evidence. Never export raw traces to a public report.
- **Reproducibility.** Revision and dirty flags cannot reconstruct uncommitted edits. The plan records requested routes, not proof of the backend that served each token. Keep an immutable source revision, fixture pin, resolved provider metadata and original files for any published finding. Treat changes of model, grader, suite or harness as a new series.

## Recovery checks

The default subjects are GPT-6.3 Astra, GPT-6 Sol and GPT-6 Luna through Codex, plus Opus 5.5 and Fable 5.2 through Claude Code. Sonnet 5.5 remains the rubric judge. The old Codex CLI pin returned a model access error for Astra 6.3 while the installed 0.179.0 CLI answered the same model request. After updating the pin, each Codex subject passed all three smoke cases. Direct Claude CLI probes confirmed both model IDs. Isolated Claude smoke still requires the separate OAuth token.

The judge-free plan keeps 169 whole cases per subject, including 25 quality cases, and removes every case with a rubric. All nine Codex smoke trials passed on this path too. These checks establish that the harness works on the tested routes. They provide no estimate of skill improvement. The full five-model comparison was planned only.

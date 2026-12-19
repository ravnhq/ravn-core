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

The paired private suite covered all 42 shipped skills. Expanding the configs yielded 92 quality, 57 trigger, 53 routing and 52 abstention cases per harness. The initial three-repeat plan required 6,570 trials. Pairing all 162 selection cases with the matching baseline brings the five-model panel to 9,000 trials before rubric calls. Start with affected skills. Recheck the plan whenever the catalog changes.

These defects can bias results in either direction. Git history explains the earlier goal of estimating gain despite relative ranking. The observed failures do not establish deliberate interference by a provider. A model access rejection is reproducible infrastructure evidence, separate from an agent declining a feasible task.

## Experiment design

The plan fixes the denominator before each batch. Each job evaluates one config on one runner for one repeat. The adapter supplies typed checks and the reporter matches every expected row exactly once. A task passes only if all its checks pass. The paired difference is (current-only passes minus control-only passes) divided by the number of planned pairs. Two failures tie, so read absolute counts too. A complete run can still contain regressions.

Use current versus a frozen baseline for release decisions. The empty arm also omits companion agents and other skills. Its difference estimates the effect of installing the bundle. Explicit commands and renamed baseline prompts can differ across arms. Review those comparisons as end-to-end user journeys. Keep identical natural requests for causal attribution.

## Interpreting the evidence

- **Routing.** Compare triggers, sibling routing and abstention where both bundles contain the required skill names and reference paths. Otherwise only current has a score. Inspect renamed workflows separately.
- **Judge bias.** The default and OpenRouter routes both use Sonnet. The Codex route uses Astra in a fresh read-only session with tools disabled. Prefer a judge outside the subject family. Sample passes as well as failures for blinded human review. Comparing different runs cannot isolate judge disagreement from variation in the subject's answer.
- **Refusals.** Pair a feasible authorized task with a near miss that requires clarification. Check the workspace and the answer. A blocked API call is unscored. A justified stop can pass. A bare refusal of the authorized task fails. An invalid handoff alone does not establish refusal.
- **Isolation.** Separate homes reset session state before each trial. Credentials are copied from a seed for the selected route and changes are discarded. Codex subjects still run with full access. Use trusted fixtures on disposable workers and never publish raw traces.
- **Uncertainty.** A win contributes +1, a loss −1 and a tie zero. Each 95% confidence sequence uses the normal mixture of Hoeffding bounds for that signed difference. It permits repeated looks under a stable conditional mean. It does not control simultaneous errors across cases. Pin the model and inputs. Treat a capacity change, judge change or model rollout as a new series. If zero remains in the interval at the cap, report uncertainty. A tie is no proof of equivalence.
- **Reproducibility.** Revision and dirty flags cannot reconstruct uncommitted edits. The plan records requested routes, not proof of the backend that served each token. Keep an immutable source revision, fixture pin, resolved provider metadata and original files for any published finding. Treat changes of model, grader, suite or harness as a new series.

## Recovery checks

The default subjects are GPT-6.3 Astra, GPT-6 Sol and GPT-6 Luna through Codex, plus Opus 5.5 and Fable 5.2 through Claude Code. Sonnet 5.5 remains the default rubric judge. The old Codex CLI pin returned a model access error for Astra 6.3 while the installed 0.179.0 CLI answered the same model request. After updating the pin, each Codex subject passed all three smoke cases. Direct Claude CLI probes confirmed both model IDs. Isolated Claude smoke still requires the separate OAuth token.

The judge-free plan keeps 169 whole cases per subject, including 25 quality cases, and removes every case with a rubric. All nine Codex smoke trials passed on this path too. These checks establish that the harness works on the tested routes. They provide no estimate of skill improvement. The full five-model comparison was planned only.

## Synthetic delivery results

Sol passed the authorized edit, clarification and design cases. The read-only check and both Astra design rubrics passed. The two Codex models share a provider, so this is an integration check.

In a separate judge-free Luna run, both the installed and empty bundles passed the clarification case twice. Each delivered the approved change once in two attempts. On the second attempt the installed arm claimed completion but substituted a nonexistent depot for the required north example. The empty arm also claimed completion and failed the policy check. Both paired differences were zero with intervals spanning −1 to +1. The run illustrates how two failures can tie. It cannot establish whether the bundle improves delivery.

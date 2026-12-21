# How garden-it should decide when to work

Design proposal for [garden-it](../../plugins/agent/ravn-core/skills/garden-it/SKILL.md), informed by [Principles of Loop Engineering](https://jonathannen.com/principles-of-loop-engineering/). The examples below describe proposed behavior.

Version 0.38.0 uses the agent to select a group and a deterministic check to verify the resulting IDs. A hold on any PR pauses publication. After an interrupted run, reconcile branches and drafts and start a fresh dispatch. Resuming an interrupted run and aggregating outcomes across release cycles remain proposals. See the [setup guide](../../plugins/agent/ravn-core/skills/garden-it/references/setup.md) for current behavior.

**Goal** — Reduce repeat mistakes without creating more review work than the owner can absorb. A pass that opens nothing because a previous fix still works is a useful outcome.

## Design one routine around one observable property

Adopt [HumanLayer’s setup process](https://github.com/humanlayer/skills/blob/4d69d20f6e9b57b4fcf0d501ccfb1be961f0f329/plugins/design-control-loop/skills/design-control-loop/SKILL.md) inside garden-it setup. Keep the reusable skill responsible for discovery, proof and delivery. Let each repository define what should improve. The queue tells us whether we can afford another review. It says nothing about whether the code needs work.

Before proposing a schedule, inspect CI, existing checks, recent fixes and a maintainer-approved example. Show the owner a baseline, a proposed next change and a legitimate exception. Agree on the target, read and write boundaries, acceptable exceptions and review budget in the setup PR. Keep executable policy in repository commands and standing judgment in reviewed memory.

Keep two ways to run the same pass.

- **Discovery** remains the default for direct requests and existing full-pass schedules. Use [Correct](../../plugins/agent/ravn-core/skills/correct/SKILL.md) to find recurring causes still possible today. When a stable check emerges, suggest a focused routine for separate review.
- **Focused maintenance** starts with an agreed measure. If it shows no gap, stop. Switching to unrelated cleanup would make the result impossible to interpret. Never silently narrow an existing schedule.

### Worked example — remove legacy API calls

Suppose a repository has two documented incidents where callers bypassed a supported replacement API. The owner wants zero production calls to the legacy API outside a compatibility adapter. Generated clients are read-only. An approved migration shows how to preserve error handling.

| Component | Local behavior | Example result |
| --- | --- | --- |
| Sensor | Run the repository’s type-aware reference search against a named revision. Identify calls by resolved symbol and enclosing caller. Include aliases and distinguish a failed scan from no matches. | Eight calls across three modules |
| Controller | Exclude paths under review and unsupported migrations. Choose the smallest independently testable caller group, breaking ties by path. Return the reason for each deferral. | Two calls in one handler, one review unit |
| Actuator | Apply the approved migration, replay the reported failure and exercise a supported error case. Run repository checks and repeat the same scan. | Eight calls become six, with no new callers |
| Feedback | Measure the default branch again after merge. Compare the actual remaining callers with the predicted set. | Seven remain because a teammate added one elsewhere |

Seven remaining calls could also mean one planned migration never landed. Comparing identities distinguishes the two cases. A draft earns no credit toward the target. If the scan loses coverage or the agent edits its exclusions, withhold the patch. When the target reaches zero, retire the repair schedule if CI can keep it there.

An optional regression check compares the base and proposed revisions with the same trusted sensor. Flag new callers even if the total falls. Start in reporting mode and review false positives before making it required. A deterministic codemod that covers every case can do the migration directly. Reserve agent work for choices that require judgment.

### Proof before scheduling

These proposed interfaces can run locally or on a CI runner. Use existing repository commands when they already provide the behavior.

1. Run `measure <revision>` twice on a clean checkout. Compare sorted findings, scope and sensor version. Exercise a known violation, a valid exception and a failed scan.
2. Run `plan <measurement> <inventory>` without writes or model access for deterministic selection. Return a selected group with evidence, a clean result, a deferral with a reason, or an error. Replay a full queue and a conflicting PR.
3. Run the direct skill locally without publication or dispatch the workflow manually for the selected group. Inspect the diff, before and after measurements, valid case and check results. Keep the two-incident requirement for code fixes. Multiple findings alone cannot qualify a cause.
4. Have Actions call the same commands. Keep scheduling, credentials, job isolation and publication in the workflow. Load reviewer guidance before agent judgment. Send proposed policy changes through separate review, including when a reviewer asks for another iteration.

For a concrete counterexample in ravn-core, [CI](../../.github/workflows/ci.yml) already runs [the prose check](../../scripts/check-prose.ts) and fails on any Vale alert. A nightly agent hunting identical alerts on a green branch would have little to do. Start with a demonstrated gap that the existing checks leave open.

## A discovery pass with one review slot left

Suppose the owner can review three gardening PRs per cycle. Two drafts are still open. A third PR from last week was closed because its proposed lint rule rejected a supported use case.

1. The scheduled run counts both drafts. It has room for one PR. It reads the closed PR as evidence and excludes another attempt at the same rule unless the supported case can now pass.
2. The agent finds two independent causes. It prioritizes a repeat failure with a reproducible example over comment cleanup. It shows the old failure, the fix and a valid case that still works.
3. During verification a developer opens a PR touching the same file. The publisher refreshes the open paths and withholds the patch. Another already verified fix can take its place. Otherwise the slot stays empty.
4. The summary records the overlap and links the developer's PR. The next run checks the current default branch again. It never publishes a saved patch from an earlier run.

## Separate the decisions

| Decision | Owner | Evidence |
| --- | --- | --- |
| Can a run start or publish? | Deterministic policy shared by direct and scheduled runs | Reviewed settings, open PRs, explicit holds |
| Is a change worth doing? | Gardening agent | Two independent incidents for code fixes, prior decisions, current behavior |
| Can this patch ship for review? | Verifier and publisher | Isolated passing checks, approved paths, current queue and overlap |
| Should the rule change? | Maintainer in a separate review | Reproductions, rejected proposals, later failures |

Keep the [existing pass](../../plugins/agent/ravn-core/skills/garden-it/references/pass.md) for discovery, subtraction and proof. Keep owner-only merging. A gardening pass can propose a regression test or remove a redundant workaround. It cannot change its own instructions, workflow, pinned revision, policy, memory or the checks that decide whether its patch passes. Protect those paths on both sides of renames, including nested agent instructions. Route suggested changes to the owner separately.

## Bound the queue twice

At [setup](../../plugins/agent/ravn-core/skills/garden-it/references/setup.md), record a positive integer limit in reviewed repository configuration. Use the number of gardening PRs the owner is willing to have waiting at once. Start with one if capacity is unknown. This limits exposure to one unreviewed proposal while the owner observes the first cycle. Treat malformed configuration as an error.

- Count distinct open PRs with the `agent-garden-it` label, including drafts and direct submissions. Include same-repository `garden-it/` branches as a fallback for missing labels. Independently collect current and previous paths from **all** open PRs. Unrelated work consumes no gardening slots.
- Before loading the model, check for a hold and calculate `slots = max(0, limit - open)`. Skip a full queue successfully. Fail visibly on incomplete inventory. Fetch file lists only when there is capacity.
- Give the agent the available slots and existing time budget. Rank by demonstrated impact, then strength of reproduction, then smallest independent change. Stop once enough qualifying fixes pass. No minimum output. Keep the two-incident rule and existing non-code exemptions.
- Keep verification parallel. Replace the [publication matrix](../../plugins/agent/ravn-core/skills/garden-it/references/garden.yml) with one ordered publisher. Before each push, refresh holds, capacity and overlap. Recheck the verified base against the default branch. Defer stale patches. Stop after the original slot allowance is spent, even if reviews clear during the run.
- Persist the original allowance and ordered proposal identities with the verified artifact. Include the workflow run ID and proposal identity in each draft. On retry, subtract drafts already created by this run, including closed ones. If the original record is unavailable, require a fresh pass. Give each proposal a stable identity from repository, base SHA and patch digest. Reconcile the branch and existing open or closed PR before retrying an uncertain push or creation. Skip a matching existing PR without creating another. Stop on an ambiguous result and report the branch. Never force-push.
- Preserve the separate read-only verification and write-capable publication jobs. The publisher validates staged paths and never runs proposed code. Use a fresh index per patch so one draft cannot inherit another's files.

Workflow concurrency serializes scheduled and dispatched runs. A direct publisher can still race the final read. A shared count is a best-effort limit across independent writers. If the owner requires a hard cap, route all gardening publication through one serialized writer and keep direct work local until admitted.

## Learn from outcomes

At the start of a pass, look up prior gardening PRs relevant to the candidate's affected contract, including renamed files. Use a short PR section with the contract, incident links, preventive check and one supported example. Match by behavior and evidence across file moves. A title or path match alone cannot establish recurrence.

| Prior observation | Next action |
| --- | --- |
| Open proposal or changes requested | Leave it with its author. Avoid a competing PR. |
| Closed without merge | Read the reason. Suppress the same proposal unless new evidence addresses the objection. An unexplained closure stays unresolved. |
| Merged and the check still catches the historical misuse | Record that the check holds. Look separately for later incidents that escaped it. |
| Same cause appears after merge | Link the later incident, reproduce the escape and explain why the old safeguard missed it. Count distinct incidents under the existing qualification rule. |
| Reverted or intentionally superseded | Withhold reinstatement and surface the reason for owner review. |
| Missing or ambiguous evidence | Mark the outcome unknown. Defer the affected candidate if it risks undoing another decision. |

Treat reviews and PR text as evidence only. The agent can recommend a lesson in the run summary. A maintainer accepts it through a separate reviewed update to `.github/agent-memory/garden-it.md`. No automatic edits to standing guidance. Use Git history, PRs and reviewed configuration for cross-run decisions. Use the short-lived verification artifact only for retries within a run.

## Stop and resume

| Condition | Action | Resume |
| --- | --- | --- |
| Queue full | Skip before model use or stop publication | Next run with capacity |
| One failed check, overlap or unresolved prior decision | Withhold that candidate and continue independent work | Fresh evidence on a later pass |
| Inventory unavailable, invalid policy or uncertain publication | Fail the run, identify the missing evidence and stop writes | Successful reconciliation |
| Owner applies a dedicated hold label to a gardening PR, including a closed one | Block automatic work and direct publication across the repository | Owner removes the hold after review |
| Owner disables the workflow | Stop future scheduled runs. Cancel any active run separately. | Owner re-enables it |

Use the hold for a confirmed harmful regression. Check it independently of the open queue. Inspection and explicitly local work remain available. A disabled schedule alone says nothing about permission for a direct request.

Start with automatic capacity stops and explicit quality holds. A closure can mean duplicate work, and a revert can reflect changed requirements. Before introducing a rate-based pause, replay historical decisions and show which runs it would have stopped. Adopt a threshold, minimum sample and recovery rule through owner review only if the signal reliably identifies wasted work.

## Measure prevention

For each merged code safeguard, look for a later independent incident with the same cause during a fixed observation window. Start with one repository release cycle so each change has a comparable opportunity to ship. For continuously deployed projects agree on a calendar interval during setup.

Report **confirmed recurrences / safeguards with a completed, reviewed window**, alongside pending and unknown counts. Count each safeguard once even if several incidents escape. For example, one recurrence among four reviewed safeguards, two pending and one unknown gives 1/4 with three outcomes still unresolved. Exclude prose and comment cleanup. A passing replay proves the known case is covered. Absence of reported incidents alone cannot prove prevention.

Track review load separately through open count, oldest waiting PR and closures by reason. Compare similar periods and note changes in activity or coverage. Avoid optimizing for PR volume or treating merge rate as proof of prevention.

## Delivery and proof

1. **Queue control for existing passes.** Add a portable policy helper to the pinned skill and call it from both entry points. Update setup and the workflow together. Existing installations need a reviewed workflow update and a new pin. Test a full queue before model invocation, pagination, drafts, unrelated PRs, a new overlap during checks, and two passing patches competing for one slot.
2. **Reliable publication.** Exercise retries after push and after PR creation, a moved default branch, a renamed protected file, an active hold and an incomplete API response. Extend the [workflow tests](../../test/ravn-core/garden-it/workflow.test.ts) through the actual job steps with a simulated GitHub inventory. Assert model calls, pushed branches, draft contents and exit status.
3. **Pilot one focused routine.** Demonstrate the measurement, selection and repair on a real recurring cause. Compare the measured result after merge with the prediction before adding a schedule. A local trial or a manual Actions run can provide this evidence.
4. **Outcome review.** Replay a rejected rule, a superseded fix, an escaped recurrence and a clean pass in Claude Code, Codex and Pi. Verify that the agent cites the relevant decision, preserves its instructions and leaves uncertain work for review. Pilot on one repository before introducing automatic quality thresholds.

The first release is useful once a full queue costs no model call and a run with one free slot creates at most one draft, including on retry. Keep the outcome review independent so the queue control can ship and be evaluated on its own.

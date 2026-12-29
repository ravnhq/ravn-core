---
name: ship-this
description: Take an idea through an approved plan to a ready PR with evidence and passing CI.
disable-model-invocation: true
metadata:
  proof: subjective
---

# Ship This

For a reported bug with a known symptom, switch to [Bug Fix](../bug-fix/SKILL.md). Respect the requested stopping point. For only a [prototype](references/prototype/guide.md) or [decision trail](references/show-me-your-work/guide.md), follow that guide and stop.

For delivery, follow the stages below. Use specialist guides for the method. Keep one branch, one plan approval and one push decision per PR. A guide never expands permission.

Only an explicit `--pedro-mode` on this task delegates reversible choices, plan approval and delivery of your own branch and PR. Follow [Pedro mode](references/pedro-mode/guide.md) within the user's scope. Keep local-only limits and Carlos approval stops. Never infer delegation from “keep going”.

## Agree on the outcome

**1. Goal.** State who benefits, what changes and how they'll know it works. For a loose idea, compare two or three options and recommend one. If the goal is unconfirmed, ask and stop without writing files.

**2. Evidence.** Trace the affected path. Check [history](../why/SKILL.md) for surprising choices, [primary sources](../research/SKILL.md) for dependencies and [measurements](../principle-explain-the-number/SKILL.md) before trusting a baseline. [Bound large reads](references/guard-the-context-window.md). For bugs uncovered along the way, run [Bug Fix](../bug-fix/SKILL.md) Steps 1–3 before choosing a fix.

**3. Assumptions.** Invoke [grilling](../grilling/SKILL.md). [Prototype](references/prototype/guide.md) what a run can settle. Each question round ends your turn. Wait for shared understanding.

## Get the plan approved

**4. Design.** Resolve [terms and state](../design-principles/references/domain-modeling/guide.md). Pair each [design decision](../design-principles/SKILL.md) with an observable check. [Inventory callers](../design-principles/references/deprecate-and-migrate/guide.md) before replacements. [Automate repeated edits](references/principle-build-the-lever/guide.md).

**5. Plan.** Inspect workflows for applicable gates, conditions and local commands. Give the goal, success check, decisions, exclusions, open questions and owners in chat. [Sequence units or stacked PRs](SEQUENCE-VERIFIABLE-UNITS.md) with a check per step. Include branch, base and expected check names split by draft and ready triggers. Save the plan only on request or across sessions, except for the broad-work procedure below.

**Ask and wait for plan approval before implementation.** For a plan-only request, stop here.

## Build and verify

**6. Build.** Create the planned branch. Never work on the default branch. Preserve unrelated edits. For a UI, CLI or service, drive an affected journey through the project's `verify-<app>` feature map. [Create and prove a missing guide](../verification-skill/references/create.md) or [repair drift](../verification-skill/references/maintain.md) in a separate commit. Otherwise use repo checks. Repeat affected baselines after launch or fixture changes.

Choose the method for the approved work.

- [Refactor](references/refactor/guide.md) — Pin behavior before changing structure and recheck after each step.
- [Optimize](references/optimize/guide.md) — Keep only correct improvements larger than the measured spread.
- [Broad, multi-phase work](references/figure-it-out/guide.md) — Commit the plan, harness and reproducible baseline before product edits. Record a verdict per unit.

Verify each minimal change. Honor [test contracts](../principle-test-the-contract/SKILL.md), [TypeScript practices](../typescript-best-practices/SKILL.md) and [log unattended decisions](references/show-me-your-work/guide.md). Stop if evidence contradicts an agreement.

**7. Verify.** [Exercise the result](../principle-prove-it-works/SKILL.md), run planned and repo checks, and keep evidence. Test recovery and concurrent writes where relevant. [Trace consumers](../blast-radius/SKILL.md) of shared code and interfaces. Add a feature recipe per new feature, correct stale recipes and drive changed journeys and corrected recipes on the real surface. Report missing guides, failed checks or unverified journeys and stop before delivery.

## Deliver

**8. Approval.** Show branch, changed files, deviations and check results. Stop for local-only work. Otherwise **ask and wait for push approval** unless delivery is authorized. This covers the PR and in-scope CI repair commits and pushes.

**9. Pull request.** Commit by repo convention, push and open a draft against the planned base. Include proof in the [PR body](../pr/SKILL.md). Never push to the default branch, force-push or merge.

**10. Green CI.** Run [Deliver Green CI](DELIVER-GREEN-CI.md) with the URL and both check lists. Every push invalidates earlier results. Require a ready PR with all applicable checks passing on the same final head. Report URL, head and check links or blockers and remedies. On success, suggest [Babysit](../babysit/SKILL.md) for follow-up.

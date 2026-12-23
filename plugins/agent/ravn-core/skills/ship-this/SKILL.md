---
name: ship-this
description: Take an idea through an approved plan to a ready PR with evidence and passing CI.
disable-model-invocation: true
metadata:
  proof: subjective
---

# Ship This

For a reported bug with a known symptom, switch to [Bug Fix](../bug-fix/SKILL.md). Otherwise follow these steps in order, skipping only when inapplicable or at the user's request.

## Step 1. Shape the idea

For a loose idea or problem, compare two or three approaches and recommend one. State the change, who benefits and an observable done condition in two or three sentences. Until the user confirms the goal, ask for confirmation and stop without writing files.

## Step 2. Gather the facts

Trace the affected code. Use [Why](../why/SKILL.md) for surprising or deliberate behavior and [Research](../research/SKILL.md) for third-party dependencies. Before large reads, follow [Guard the Context Window](references/guard-the-context-window.md).

For bugs found mid-change, run [Bug Fix](../bug-fix/SKILL.md) Steps 1–3 before choosing a fix. Vet performance and eval baselines with [Explain the Number](../principle-explain-the-number/SKILL.md) before planning from them.

## Step 3. Grill the assumptions

Invoke [grilling](../grilling/SKILL.md) on the goal and assumptions. Use [Prototype](../prototype/SKILL.md) for questions a run can settle. **Each question round ends your turn.** Wait for answers. Proceed only when the frontier is empty and the user confirms shared understanding.

## Step 4. Settle the terms

Use [domain-modeling](../domain-modeling/SKILL.md) for new or conflicting terms and any warranted ADR. For stateful logic or repeated shape assumptions, choose a representation with [Model the Domain](../domain-modeling/MODEL-THE-DOMAIN.md).

## Step 5. Shape the design

Read and apply only the relevant guidance for planning. Carry each decision and a check that proves it into Step 6.

| Decision | Guidance |
|---|---|
| New module or changed interface | [Codebase Design](../codebase-design/SKILL.md) |
| Requirement strains the design | [Redesign From First Principles](../principle-redesign-from-first-principles/SKILL.md) |
| New or changed data, before logic | [Foundational Thinking](../principle-foundational-thinking/SKILL.md) |
| User experience vs build effort | [Experience First](../principle-experience-first/SKILL.md) |
| Evolving existing code | [Subtract Before You Add](../principle-subtract-before-you-add/SKILL.md) |
| Static types or signatures | [Type System Discipline](../codebase-design/references/type-system-discipline.md) and, for TypeScript, [TypeScript Best Practices](../typescript-best-practices/SKILL.md) |
| Validation, errors or adapters | [Boundary Discipline](../codebase-design/references/boundary-discipline.md) and [Fix Root Causes](../principle-fix-root-causes/SKILL.md) |
| Interrupted or repeated mutation | [Make Operations Idempotent](../principle-make-operations-idempotent/SKILL.md) |
| Concurrent writers to one object | [Separate Before Serializing Shared State](../principle-separate-before-serializing-shared-state/SKILL.md) |
| Replacement with existing callers | Inventory and choose the deploy path with [deprecate-and-migrate](../deprecate-and-migrate/SKILL.md) |
| Repeated edits or a check reviewers must rerun | [Build the Lever](../principle-build-the-lever/SKILL.md) |

## Step 6. Write the plan

Read CI workflows and their scripts for applicable jobs, triggers and local commands, including conditional, build, migration, security and architecture gates. For multiple steps or stacked PRs use [Sequence Verifiable Units](SEQUENCE-VERIFIABLE-UNITS.md).

Show a short plan in chat, omitting empty sections.

- **Goal** — confirmed outcome and done condition.
- **Decisions** — one line per settled question.
- **Out of scope** — exclusions.
- **Open questions** — remaining decisions and owners.
- **Steps** — ordered work and checks, including every triggered principle's decision and proof.
- **Delivery** — branch, target base and expected check names split by draft and ready triggers.

Save the plan only on request or for cross-session work, in the repo's docs. Report its path.

## Step 7. Confirm the plan

Ask for approval and stop. Begin implementation only after approval.

## Step 8. Create the branch and prepare verification

Create the planned branch first. Never work on the default branch.

For a user-facing UI, CLI or service, find the project's `verify-<app>` skill with a `features/` map.

- Missing guide — Follow [verification-skill create](../verification-skill/references/create.md) and commit the proven guide separately.
- Existing guide — Drive one affected journey. For drift, follow [verification-skill maintain](../verification-skill/references/maintain.md) and commit the correction.

Keep baseline evidence or name the blocker. Launch or fixture changes invalidate the affected baseline. Repos without a user-facing surface rely on repo checks.

## Step 9. Build

Size each step with [Laziness Protocol](../principle-laziness-protocol/SKILL.md). Follow the plan, including any migration gates, and verify each step before the next. Stop and ask if evidence contradicts Step 3. When unattended, log decisions with [Show Me Your Work](../show-me-your-work/SKILL.md). Apply [Test the Contract](../principle-test-the-contract/SKILL.md) to tests you write, change or keep.

## Step 10. Prove it works

Use [Prove It Works](../principle-prove-it-works/SKILL.md). Run repo checks and every planned verification. Keep the evidence.

- For UI, CLI or service changes, add a `features/` file per new feature and correct affected recipes in the project guide. Drive every new or changed behavior through the guide on the real surface. Rerun each corrected recipe. If any journey lacks a runnable guide or passing evidence, report the blocker and stop before delivery.
- Apply [Blast Radius](../blast-radius/SKILL.md) to shared code, data or wire formats and public interfaces.
- Where applicable, rerun original bug repros, prove retries and recovery converge, and exercise shared write ownership or serialization. Reapply [Explain the Number](../principle-explain-the-number/SKILL.md) before reporting measurements.

## Step 11. Check it is ready to push

Show the branch, changed files, deviations from the plan and check results. Stop for local-only work. Otherwise ask and wait unless delivery is already authorized. Authorization covers opening the PR and subsequent in-scope CI repair commits and pushes.

## Step 12. Open the PR

Commit by repo convention. Push the branch and open a draft against the planned base. Invoke [pr](../pr/SKILL.md) for the body with Step 10's proof under Evidence. Never push to the default branch, force-push or merge.

## Step 13. Deliver green CI

Run [Deliver Green CI](DELIVER-GREEN-CI.md) with the draft URL and both expected check lists. Each push invalidates past CI evidence. Finish only when the PR is ready and every applicable check passes on the same final head. Report URL, head, check links and outstanding issues. Mark blocked or missing checks as incomplete delivery and name the remedy. Once verified, suggest [Babysit](../babysit/SKILL.md) for later reviews and merging on request.

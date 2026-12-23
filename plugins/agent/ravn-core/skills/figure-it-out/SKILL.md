---
name: figure-it-out
description: Design and run a measured plan for multi-part work no narrower workflow covers.
disable-model-invocation: true
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Figure it out

Switch to [ship-this](../ship-this/SKILL.md) for an idea leading to one PR, [bug-fix](../bug-fix/SKILL.md) for a known bug or [deprecate-and-migrate](../deprecate-and-migrate/SKILL.md) to replace or remove an API with callers. Use them for individual phases when only part fits.

## Phase A: Frame

Inspect the code. List phases and units as tasks. Present a falsifiable done predicate on the [real artifact](../principle-prove-it-works/SKILL.md), scope, effort, blockers, tradeoffs and rigor level. Default to high rigor for irreversible or wide-impact work. Scale down for low-risk reversible steps.

Proceed on reversible work. Wait for confirmation before irreversible actions such as force-pushing, deleting data or messaging others. Include one checkpoint on multi-hour runs.

## Phase B: Design the workflow

Order units that can land independently, riskiest unknown first. Subtract before adding scaffolding. Put the verification harness, shared types and CI before features.

- [Sketch](../codebase-design/SKETCH-FIRST.md) irreversible design decisions once. For [phased rewrites](../deprecate-and-migrate/references/phased-rewrites.md), name where breakage is allowed and until when.
- For repeated work, read [Build the Lever](../principle-build-the-lever/SKILL.md). Give workers in the same harness and model family explicit inputs, verifiable outputs and [separate write scopes](../principle-separate-before-serializing-shared-state/SKILL.md). Without workers, run units sequentially.

**Before the first product edit**, commit the plan file (predicate, rigor, ordered phases and units), rerunnable harness and baseline beside the decision trail. Use fixtures safe to commit. Replay that commit. It must reproduce the old output for every input and affected implementation. Passing test counts alone cannot establish parity. If inputs or harness change, regenerate the baseline against the pre-change revision.

## Phase C: Run the loop

[Verify each unit](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md) and log it per Phase D before the next. State a hypothesis, make the smallest change and check the real artifact against the predicate. Compare old and new outputs. Account for each difference, including disagreements among the old implementations.

Inspect delegated diffs and rerun their checks. Question easy passes. Revert work that games a check and harden the contract. Fix faulty checks separately.

## Phase D: Keep the audit trail

Use [show-me-your-work](../show-me-your-work/SKILL.md) for each unit, fork or pivot. Log the hypothesis, evidence and changed values. Each unit's result must include `VERIFIED`, `NOT VERIFIED` or `INCONCLUSIVE` and `kept` or `reverted`. Keep verified progress and revert everything else from that unit. Commit the trail for review.

## Phase E: Verify and hand back

Run the full predicate on the product. Turn recurring corrections into executable checks. Report the workflow, rigor and rationale, trail path, verified results, every output difference by input and how you resolved it, negative findings and open gaps.

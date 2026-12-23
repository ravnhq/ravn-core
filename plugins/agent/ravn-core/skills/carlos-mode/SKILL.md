---
name: carlos-mode
description: Prepare a codebase for agents from baseline to refactor, with approval after each phase.
disable-model-invocation: true
metadata:
  proof: subjective
---

# Carlos Mode

Run Phases 0–8 in order. Read only the current phase's instructions and linked guidance. **STOP after every phase for user approval**, even in Pedro Mode.

Phase 6 pruning and Phase 7 benchmarks or speed gates require Phases 4 and 5 complete and green in the ledger.

If asked to skip ahead, **stop before editing code or tests**. Explain both risks. Pruning before checks are proven makes regressions hard to catch. A tight gate such as 1% on an unstable suite measures noise. Offer to resume at the first unfinished prerequisite (Phase 0 on a fresh run) or leave this mode for a standalone skill such as [bad-test-terminator](../bad-test-terminator/SKILL.md).

## Progress ledger and sessions

Use `CARLOS_MODE.md` at the repo root or continue an existing `AGENT_CLEANUP.md` from an earlier run.

- Start each session with [session-pickup](../session-pickup/SKILL.md) on this ledger. Check it against live Git state. Missing or stale proof leaves that phase open. With no ledger, start at Phase 0.
- Record the active phase, completed phases with commit or PR evidence, approvals, data gaps, missed targets and next action. At each stop, update the ledger and present the deliverable and before/after numbers. Wait for approval to advance.
- On a requested mid-phase pause, update the ledger and use [pause-safely](../pause-safely/SKILL.md).

## Rules that hold throughout

- [Fix root causes](../principle-fix-root-causes/SKILL.md). Avoid retries, sleeps, larger runners, heap caps and deferred checks.
- Fix examples agents copy. Keep prose for gotchas the code and config cannot show.
- Enforce every gate without skip flags, exemptions or warnings. Clear **all** violations in the same change. Fix false alarms in the check.
- [Prove changes on the real artifact](../principle-prove-it-works/SKILL.md) and [explain each measurement](../principle-explain-the-number/SKILL.md). Record unavailable sources and proceed from available evidence.

## Phase 0: Baseline

Read [Baseline and bad-test patterns](references/baseline-and-patterns.md). **Stop** with the ledger table showing all nine metrics, each measured or marked with a specific data gap.

## Phase 1: Find what hurts

Follow [the evidence review](references/prevention.md#evidence). **Stop** with ranked root causes and hook verdicts in the ledger.

## Phase 2: Strip dead prose and prove cold setup

Follow [cold setup](references/prevention.md#cold-setup), including explicit approval before deletions. **Stop** with a PR or diff showing before/after doc, skill and hook counts and trial results.

## Phase 3: Verify like a user

Follow [the QA flows](references/prevention.md#qa-flows). **Stop** with a PR containing the verification commands, skill and eval results.

## Phase 4: Make mistakes impossible

Follow [enforcement](references/prevention.md#enforcement). **Stop** with one PR per mistake class or approved batch and proof of the checks.

## Phase 5: Prove the checks fail

Follow [the negative controls](references/prevention.md#negative-controls). **Stop** with every planted failure, its observed rejection, and all blind spots fixed.

## Phase 6: Prune dead tests

Recheck the ledger gate. Follow [pruning](references/reshape.md#pruning) with **zero changes to application code**. **Stop** with a green PR showing before/after test counts, lines removed and bugs exposed.

## Phase 7: Speed up or rebuild the bottleneck

Ask for a numeric target if absent. Follow [profiling and parity](references/reshape.md#profiling-and-parity). **Stop** with the measured result, including any miss and its profiled limiter.

## Phase 8: Re-baseline, reshape, and lock in the routine

Follow [the final comparison and reshape](references/reshape.md#reshape). **Stop** with the full before/after table, maintenance routine, recommended targets and work completed or handed off.

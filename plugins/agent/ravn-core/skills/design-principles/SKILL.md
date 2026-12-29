---
name: design-principles
description: >-
  Choose a design, survey refactor opportunities, settle domain terms or
  deprecate and migrate APIs. Use for module boundaries, UX tradeoffs, schemas,
  retries and concurrent writes.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Design principles

Trace the user or caller to the result they see today. Check project decisions, contracts and tests. Cite the constraint that drives the choice. Label new principles as proposals. Keep advice read-only unless a migration guide applies.

- **Choosing what to change?** [Survey the architecture](references/improve-codebase-architecture/guide.md) and wait for the user to pick a candidate.
- **Naming concepts or modeling states?** Use [Domain modeling](references/domain-modeling/guide.md) for conflicting terms, glossary entries and ADRs.
- **Choosing an interface or validation point?** Use [Codebase design](references/codebase-design/guide.md).
- **Renaming, replacing or removing an API, route, export, field or column?** Use [Deprecate and migrate](references/deprecate-and-migrate/guide.md) to inventory callers and keep public names working until measured outside use is zero.

Apply only the checks the decision needs.

- **Experience.** Walk first use, defaults, waits, empty results, errors and recovery. Compare user effort with build cost. Preserve accessibility, privacy and safety.
- **Redesign.** Identify the assumption a new requirement breaks. Sketch the design with that requirement present from day one. Trace affected callers and invariants.
- **Subtraction.** Verify consumers before removing dead paths. Prove the smaller system still works before extending it.
- **Simplicity.** Reuse what exists. For each new helper or option, name the real caller that needs it and what fails without it.
- **Data.** List reads and writes by actor, key, frequency and volume. Choose types before logic. Walk each operation through them and rule out contradictory states.
- **Shared writes.** Name every writer and target. Separate independent results and merge on read. For one shared invariant, coordinate all writers. Test overlapping updates. Atomic file replacement alone can lose a write.
- **Retries.** Reconcile durable state with the goal. Distinguish stale locks from active owners. Run twice, then interrupt at each durable write and retry. Compare final state and external effects with one clean run.

Recommend one option, its cost, a check through the public interface and what would reverse the choice.

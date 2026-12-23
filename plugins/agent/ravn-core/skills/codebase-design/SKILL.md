---
name: codebase-design
description: >-
  Use before recommending how to structure a module, split two code paths or
  give them one interface. Decide where to parse inputs and what types and
  tests callers need.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Codebase Design

For design advice, trace the evidence here and leave source unchanged. Open [How](../how/SKILL.md) only for a requested walkthrough of current behavior.

1. **Trace each path.** Cite the files and symbols where it starts, what it shares and what it owns. For duplicated behavior, identify the parity check or report its absence.
2. **Define the contract.** For raw inputs or adapters, read [Boundary Discipline](references/boundary-discipline.md) before placing validation. For new types or signatures, read [Type System Discipline](references/type-system-discipline.md) before defining caller guarantees.
3. **Recommend one design.** Show the interface or justify keeping the split. State the trade-off, what each caller still owns and what it no longer needs to know. Give a concrete test through that interface with input and observable result.

## Glossary

- A **module** pairs an interface with an implementation, from a function to a slice spanning tiers.
- The **interface** is everything a caller must know, including types, invariants, ordering, errors, configuration and performance. _Avoid_ “API” and “signature” as synonyms.
- The **implementation** is the code behind the interface.
- **Depth** measures behavior available per unit of interface learned. A deep module hides complexity. A shallow one exposes nearly as much as it implements. Line counts cannot measure depth.
- A **seam** (Michael Feathers) lets behavior vary without editing that location. Choose its placement separately from the implementation. _Avoid_ “boundary” here.
- An **adapter** implements an interface at a seam.
- **Leverage** lets callers and tests share one implementation. **Locality** concentrates knowledge, changes and verification in one place.

## Principles

- **The deletion test.** Imagine removing the module. If complexity vanishes, it was a pass-through. If it spreads across callers, the module earns its place.
- Keep internal seams private. Introduce a seam only for real variation. A port needs at least two justified adapters.
- Callers and tests cross the same seam. If a test must reach past the interface, reconsider its shape.

## Designing for testability

Keep methods few and parameters simple. Accept dependencies (`processOrder(order, gateway)`) and return values (`calculateDiscount(cart): Discount`) to keep setup small and side effects visible.

## Going deeper

- To deepen a cluster, [classify dependencies and choose tests](DEEPENING.md).
- When implementing a new module or repeating a workaround, [Sketch First](SKETCH-FIRST.md).
- To compare alternative interfaces, [Design It Twice](DESIGN-IT-TWICE.md).
- For hard-to-trace code, a new layer or mutable state, [Minimize Reader Load](MINIMIZE-READER-LOAD.md).
- Before dropping a replaced API, [inventory and migrate callers](../deprecate-and-migrate/SKILL.md).

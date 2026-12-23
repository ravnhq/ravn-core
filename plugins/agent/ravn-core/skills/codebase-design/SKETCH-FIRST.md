# Sketch First

Adapted from pstack `architect`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Sketch a new module or a change whose implementation could lock in the wrong shape. For planning only, keep the sketch in the plan. Write stubs and implement only when authorized.

## 1. Sketch

1. Show two or three realistic callers, including imports, calls and results. Derive the types from usage. To compare whole interfaces, use [Design It Twice](DESIGN-IT-TWICE.md).
2. Lay out modules, types and signatures as stubs. Each body throws `not implemented` with pseudocode comments for the logic. Use one file for a small change or a module map plus types for larger work.
3. Check the [red flags](#red-flags). Can someone who sees only the nearest example copy it and make a change that works across the repo?

Before adding logic, require every planned signature and module to exist, the stubs to typecheck or import cleanly and every red flag to be resolved.

## 2. Implement against the sketch

Replace stubs and pseudocode with logic. Report each deviation, such as an extra parameter. Identify whether the sketch was wrong, a requirement was missed or the implementation overreaches.

## 3. Scrap when the sketch is wrong

Redesign when a pattern recurs across independent changes. A single edge case or complexity inherent in the data is insufficient. Look for repeated workarounds or deviations, unrelated special-case branches, casts, `any`, optional fields that are always present, or callers relying on internal rules. An unexpected lock calls for [Separate Before Serializing Shared State](../principle-separate-before-serializing-shared-state/SKILL.md).

Name the pattern and trace what exists. [Redesign](../principle-redesign-from-first-principles/SKILL.md) as if the new constraints applied from day one and [fix the cause](../principle-fix-root-causes/SKILL.md) of the workaround. [Shrink the sketch before adding to it](../principle-subtract-before-you-add/SKILL.md) and return to step 1.

## Red flags

Check [shallow modules with the deletion test](SKILL.md#principles), [pass-through layers](MINIMIZE-READER-LOAD.md), [ownership split by execution phase](../domain-modeling/MODEL-THE-DOMAIN.md) and [wire types crossing a seam](references/boundary-discipline.md). Also check for these.

- **Information leakage.** Move a representation, policy or protocol decision requiring coordinated edits behind one interface.
- **Split ownership.** Give mutable state one owner. Other modules read it or request changes.
- **Competing entry points.** Choose one way to perform a task. [Migrate callers](../deprecate-and-migrate/SKILL.md) before retiring the others.
- **Importable internals.** Make importing private code from outside the module fail the build.
- **Hand-synced lists.** Derive copies from one source or fail the build when lists disagree.

# Pruning

Adapted from the [`prune-tests` skill](https://github.com/caldoai/skills/blob/main/skills/prune-tests/SKILL.md) in [caldoai/skills](https://github.com/caldoai/skills), MIT License, Copyright (c) 2026 Maze.

A test earns its place by guarding intended behavior: it changes only when that behavior changes, and it fails only when that behavior regresses. Every test anchored to something else is a prune candidate.

## The three dependencies to prune

**The past.** It guards code that no longer exists, so it has no reason of its own to change.

- A feature was removed, and tests assert it's gone. Removed code never changes, so they can't catch a regression.
- A module was moved, and a test asserts it's absent from its old path.

**Nothing.** No change to the code can make it fail, so it has no reason of its own to change.

- It tests the browser: a `<button>` renders, or a click event fires. The browser is already tested.
- It mocks the unit under test, then asserts what the mock returns.
- It asserts what the type system already guarantees.

**The implementation.** It changes whenever the code does, even when the behavior didn't.

- The expected value is derived from the same logic as the code, so a wrong result still passes.
- It asserts private state, internal call order, or which helper was invoked.
- It seeds state through a path production never takes, so it proves the code on states it never meets.

## Settling a candidate

- When two tests guard the same behavior, delete the copy that states it less directly.
- Delete every test that isn't anchored to intended behavior.
- Where one also covers behavior something relies on, rewrite it against that behavior instead.
- Delete production code that only existed for the tests you removed.

## What done looks like

Each remaining test uniquely guards intended behavior and would fail on a regression. Remove production code used only by deleted tests.

## Example

```diff
--- a/pricing.test.ts
+++ b/pricing.test.ts
@@ rewritten: the expected value repeated the code's logic @@
 test("applies the discount", () => {
-  const price = 100;
-  expect(applyDiscount(price, 0.2)).toBe(price - price * 0.2);
+  expect(applyDiscount(100, 0.2)).toBe(80);
 });
--- a/export.test.ts
+++ b/export.test.ts
@@ deleted: it guards code that no longer exists @@
-test("legacy exporter is gone", () => {
-  expect(existsSync("src/export/legacy.ts")).toBe(false);
-});
```

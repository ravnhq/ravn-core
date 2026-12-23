# Pruning

Adapted from the [`prune-tests` skill](https://github.com/caldoai/skills/blob/main/skills/prune-tests/SKILL.md) in [caldoai/skills](https://github.com/caldoai/skills), MIT License, Copyright (c) 2026 Maze.

For each test, name an observable contract and a regression that would fail the test. A behavior-preserving refactor should leave it green.

## The three dependencies to prune

| Dependency | Candidate |
| --- | --- |
| Removed code | Asserts an obsolete file or feature is gone. Keep checks when absence itself is a requirement, such as a revoked permission. |
| Nothing in the product | Asserts native browser behavior, a mocked unit's own return value or a type guarantee. |
| Implementation | Copies the production calculation, checks private state, call order or helper choice, or seeds unreachable state. |

## Settling a candidate

- Keep the most direct check for each distinct behavior. Delete redundant copies and tests that prove nothing.
- Rewrite a candidate that carries unique coverage against the actual contract. Preserve that coverage through the public interface.
- Remove code used only by deleted tests if production edits are in scope. Otherwise report it.

## What done looks like

Every retained test catches a regression. Each original contract still has a check.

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

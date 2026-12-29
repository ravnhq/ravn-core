---
name: typescript-best-practices
description: >-
  Use when writing, editing or reviewing TypeScript (.ts, .tsx, .mts or
  .cts), including tests and type definitions.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# TypeScript Best Practices

Adapted from pstack `typescript-best-practices`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Read [Type System Discipline](../design-principles/references/codebase-design/references/type-system-discipline.md) first. Apply every rule below. Consult [patterns](references/patterns.md) when you need an example.

## Model valid states

- Represent variants with a discriminated union. Reuse a literal tag such as `status` or `kind`. Keep fields specific to each variant.
- Exhaust switches with `const _exhaustive: never = x;` in the default arm, where `x` is the narrowed union value.
- Use the simplest type that makes each operation total. Keep `T[]` unless you need `!`, a cast or an impossible-case throw. Then encode the invariant, e.g. `[T, ...T[]]` for nonempty inputs.
- Derive types from schemas, generated types or existing definitions (`Pick`, `Omit`, `Parameters`, `ReturnType`, `Awaited`, `typeof`).

## Establish trust

- Read [Boundary Discipline](../design-principles/references/codebase-design/references/boundary-discipline.md) when placing a parse. Accept external data as `unknown`, parse it once to a named domain type, and trust that type inside. Keep raw records at the boundary.
- Prefer the repo's runtime schema library and infer the type (`z.infer`). Add no dependency for a single guard.
- Narrow in order of preference with a discriminant, `in`, `typeof` or `instanceof`, then an `isX` or `hasX` guard that verifies the entire claim. Establish branded primitives only with a verifying guard.
- Prefer `satisfies` for static shape checks. Use `as` only as a last resort after validation proves the type.

## Callers and checks

- Use named object arguments except on hot paths such as rendering or parsing.
- Mock only what cannot run locally. Use real framework test primitives, check leaks and disposal, and verify UI in a running build.
- Use a structured logger with enough context to debug by ID. Keep `console.log` out of shipped code.

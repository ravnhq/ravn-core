# TypeScript patterns

Adapted from pstack `typescript-best-practices`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](../LICENSE.txt).

Examples for [TypeScript Best Practices](../SKILL.md).

## Branded types

```ts
type AgentId = string & { readonly __brand: "AgentId" };

function isAgentId(input: string): input is AgentId {
  return isUUID(input);
}

function parseAgentId(input: string): AgentId {
  if (!isAgentId(input)) throw new Error("Invalid agent id");
  return input;
}
```

## Discriminated unions

```ts
type DiffState =
  | { kind: "loading" }
  | { kind: "ready"; diff: GitDiff }
  | { kind: "error"; error: string };
```

Only `ready` exposes `diff`. Only `error` exposes `error`.

## Constructive modeling

```ts
type NonEmpty<T> = readonly [T, ...T[]];
const isNonEmpty = <T>(arr: readonly T[]): arr is NonEmpty<T> => arr.length > 0;

type Pairs<T> = readonly (readonly [T, T])[];

type DurationMs = number & { readonly __brand: "DurationMs" };
function isDurationMs(value: number): value is DurationMs {
  return Number.isFinite(value) && value >= 0;
}
type TimeRange = { start: Date; durationMs: DurationMs };
```

Narrow once where plain arrays or numbers arrive. Flatten pairs for an even-length sequence. Derive the range end from its start and validated duration.

## Simplest total type

```ts
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0); // [] gives 0
const newest = (sessions: NonEmpty<Session>): Session => sessions[0];
```

If empty input is legitimate, `(sessions: Session[]) => Session | undefined` is also total.

## `unknown` over `any`

```ts
const input: unknown = JSON.parse(text);
```

## Schemas before guards

```ts
const UserSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["admin", "member"]),
});
type User = z.infer<typeof UserSchema>;

const parseUser = (input: unknown): User => UserSchema.parse(input);
```

Use `safeParse` for an expected failure branch. Other libraries have equivalent inference helpers.

## No `as` casts

A guard that checks only for `id` cannot establish a `User` with a required role. Parse the full schema. If a type already owns the shape, annotate the schema so a missing field fails compilation.

```ts
type Account = { id: string; name: string };
const accountSchema: z.ZodType<Account> = z.object({
  id: z.string(),
  name: z.string(),
});
```

## Narrowing hierarchy

Use a literal tag when available. Otherwise a unique required field can distinguish variants.

```ts
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "rect"; width: number; height: number };

function area(s: Shape): number {
  if ("radius" in s) return Math.PI * s.radius ** 2;
  return s.width * s.height;
}
```

## Exhaustiveness

```ts
function perimeter(s: Shape): number {
  switch (s.kind) {
    case "circle":
      return 2 * Math.PI * s.radius;
    case "rect":
      return 2 * (s.width + s.height);
    default: {
      const _exhaustive: never = s;
      return _exhaustive;
    }
  }
}
```

In a void switch, end the default arm with `void _exhaustive;` after the assignment.

## `satisfies` over `as`

```ts
type Config = { theme: "dark" | "light"; cols: number };
const config = { theme: "dark", cols: 3 } satisfies Config;
// config.theme retains the literal "dark".
```

## Boundary validation

- For extensible wire formats, ignore unknown fields when the protocol permits it.
- Version persisted JSON and handle parse errors at entry.
- Trust the parsed model downstream.

## Schema-derived types

```ts
import type { ChecksMessage } from "<generated module>";
type CheckSummary = Pick<ChecksMessage, "totalCount" | "checks">;
```

## Object args

```ts
openFile({
  uri,
  selection: { startLineNumber: 10, startColumn: 1, endLineNumber: 10, endColumn: 1 },
});
```

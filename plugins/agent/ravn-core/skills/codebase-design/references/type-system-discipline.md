# Type System Discipline

Adapted from pstack `principle-type-system-discipline`, MIT License, Copyright (c) 2026 Lauren Tan. See [the pstack license](LICENSE-pstack.txt).

Make the compiler reject impossible states, mismatched primitives, and unhandled variants. Prefer defining errors and special cases out of existence over proliferating handlers.

- **Brand semantic primitives.** `UserId` and `OrderId` are strings underneath but not interchangeable. Give each its own type, such as a branded intersection in TypeScript or a newtype elsewhere. Validate once at creation, trust the type downstream. Brand any two arguments that share a primitive type but mean different things.
- **Parse external data** into the typed model where it enters. See [Boundary Discipline](boundary-discipline.md).
- **Derive types from authoritative schemas.** When a protocol buffer, OpenAPI spec, GraphQL schema, database migration, design-token file, or another file owns a shape, derive from it instead of hand-rolling a parallel type.

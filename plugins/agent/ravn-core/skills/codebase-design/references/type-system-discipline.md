# Type System Discipline

Adapted from pstack `principle-type-system-discipline`, MIT License, Copyright (c) 2026 Lauren Tan. See [the pstack license](LICENSE-pstack.txt).

Make the compiler reject impossible states, mismatched primitives and unhandled variants.

- **Brand semantic primitives.** Give arguments with the same underlying type but different meanings, such as `UserId` and `OrderId`, distinct brands or newtypes.
- **Parse external data** into domain types [at entry](boundary-discipline.md). Validate once at creation and trust the result downstream.
- **Derive types** from the authoritative schema, such as OpenAPI, a protocol buffer or a database migration. Show which caller mistake the resulting type rules out.

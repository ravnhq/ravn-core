# Deepening

## Dependency categories

For each dependency choose how to exercise the deeper [module](guide.md#glossary) through its interface.

| Dependency | Design and test |
|---|---|
| In-process computation or memory | Merge and test directly, without an adapter. |
| Local-substitutable | Run the available stand-in, such as PGLite for Postgres or an in-memory filesystem. Keep substitution internal. |
| Remote but owned (ports & adapters) | Put logic in the module and inject transport through a port. Use HTTP, gRPC or a queue in production and an in-memory adapter in tests. |
| True external (mock) | For a third-party service, inject a port and use a mock adapter in tests. |

## Seam discipline

A port needs two justified adapters. Keep internal seams private even when tests use them.

## Testing strategy: replace, don't layer

Test observable results through the new interface. If an implementation swap alone breaks a test, check for coupling to internals. Replace the shallow modules' tests only once the new tests cover their behavior and [test protections](../../../principle-test-the-contract/SKILL.md) allow removal.

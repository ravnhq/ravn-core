# Model the Domain

Adapted from pstack `principle-model-the-domain`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Before writing logic, identify what the domain forbids and how the data is read. Choose a structure that enforces those constraints.

| Symptom | Consider |
|---|---|
| Booleans that must agree, lifecycle checks | State machine |
| Loose parameters or repeated shape assumptions | Typed model |
| The same branches across files | Map, registry, lookup table or discriminated union |
| Scattered mutations | Reducer, commands or events |
| Load, validate and save modules each repeating the same rule | One owner for the rule across phases |
| Expensive access patterns | Queue, cache, index, graph, tree or normalized collection |

Keep a clear local design when it is unlikely to grow. Justify a new abstraction by naming the branches, duplicated rules, invalid states or lifecycle risk it removes.

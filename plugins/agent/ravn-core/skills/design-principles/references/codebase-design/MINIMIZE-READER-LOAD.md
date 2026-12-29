# Minimize Reader Load

Adapted from pstack `principle-minimize-reader-load`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Check both the **layers to trace** and **state to remember**. A change earns another layer or piece of state only if it saves at least that much effort elsewhere. For the agent's own reading, see [Guard the Context Window](../../../ship-this/references/guard-the-context-window.md).

- Inline pass-throughs, speculative adapters and one-caller wrappers that cost more than they save. Each layer should change the level of abstraction.
- Hide meaningful decisions behind a small interface. State the invariant once where callers cross it.
- Prefer pure results over mutation, locals over fields, fields over module state and module state over globals. Derive values instead of synchronizing copies.

Can a new reader answer “Where does X come from?” and “What can change X?” in under 30 seconds? If either takes longer, cut layers or state.

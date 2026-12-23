---
name: principle-foundational-thinking
description: >-
  Use when designing schemas, tables, indexes, or core data structures from read
  and write access patterns before writing logic ("what should the data look
  like?", "how should we store this?"). Read before proposing tables or types.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Foundational Thinking

Adapted from pstack `principle-foundational-thinking`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Get the data shape right and most of the logic becomes obvious.

1. **List the access patterns.** Write down each read and write: who does it, by what key, how often, and how much data. When you propose a design, open with this list, so the reader can check the shape against it.
2. **Choose the structure that fits the most common ones.** Lookups by ID want a map, ordered ranges want a sorted index, and a lifecycle wants a state machine. [Model the Domain](../domain-modeling/MODEL-THE-DOMAIN.md) covers the choices.
3. **Define the core types before the functions.** Walk each access pattern through them on paper. If one needs a scan, a cast, or a second copy kept in sync, change the types. Also change them if they allow a contradiction, such as a succeeded run that carries an error. Reuse the types the code already has for keys and names.
4. **Ask who else writes it.** Say what happens when two writes to the same data overlap. If one can lose or corrupt the other, use [Separate Before Serializing Shared State](../principle-separate-before-serializing-shared-state/SKILL.md).
5. **Build what every later step needs first:** shared types, the test setup, the CI check. Dead code goes before that.

Share a structure when two places mean the same thing. Two places that only look alike today can stay separate.

**The test:** can you state each operation in one sentence using only the types? If a sentence needs "unless" or "but first check", the shape is missing something.

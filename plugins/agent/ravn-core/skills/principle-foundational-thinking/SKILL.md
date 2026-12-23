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

1. Open the design with every read and write, naming the actor, key, frequency and volume.
2. Fit the common operations first. Use a map for ID lookup, a sorted index for ranges or a state machine for a lifecycle. See [Model the Domain](../domain-modeling/MODEL-THE-DOMAIN.md). Reuse existing key and name types. Share a structure only when its meanings match.
3. Define core types before functions. Walk each operation through them. Revise shapes that force needless scans, casts or synchronized copies, or allow contradictions such as success with an error.
4. Explain what happens when writes overlap. For lost or corrupted updates, apply [Separate Before Serializing Shared State](../principle-separate-before-serializing-shared-state/SKILL.md).
5. Remove dead code first, then build shared prerequisites such as types, test setup and CI checks.

Check that you can express each operation in one sentence using the types. A repeated precondition may belong in the shape.

---
name: domain-modeling
description: >-
  Settle domain terms and representations in code. Use for "what should we call
  this", a term the user and code name differently, synonyms drifting across
  modules, or choosing structures for stateful logic, scattered branches, or
  repeated shape assumptions.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Domain Modeling

Code is the domain record. Settle canonical terms and invariants directly in types, schemas, module names, and identifiers rather than maintaining parallel glossaries or ADRs in the repository.

## During the session

### Choose the representation

For stateful logic, scattered branches, or repeated shape assumptions, apply [Model the Domain](MODEL-THE-DOMAIN.md). Encode invariants in the data structure so invalid states cannot be constructed.

### Cross-reference with code

Check existing types, schemas, modules, and identifiers before naming a concept. When the user's term or behavior conflicts with the code, call it out immediately: "The code calls this `Order` and cancels whole orders, while you described partial cancellation on a 'purchase'. Which should the code model?"

### Sharpen fuzzy language

Propose one canonical term for a vague or overloaded word: "You're saying 'account': do you mean `Customer` or `User`?" Use the settled name consistently across types, functions, and modules. When renaming an existing term with callers, use [Deprecate and Migrate](../deprecate-and-migrate/SKILL.md).

### Discuss concrete scenarios

Stress-test domain relationships with invented edge-case scenarios that force precision about where concepts divide before encoding them in code.

### Keep rationale where history lives

When a modeling choice is hard to reverse or surprising without context, put the trade-off in the commit message or PR description (for [Why](../why/SKILL.md) to surface later), or in a brief comment on the type or invariant itself. Keep ADRs, glossary files, and standalone design docs out of the repository.

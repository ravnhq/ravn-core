---
name: domain-modeling
description: >-
  Settle domain terms and representations. Use for "what should we call this", a
  term the user and code name differently, writing GLOSSARY.md or an ADR, or
  choosing structures for stateful logic, scattered branches, or repeated shape
  assumptions.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Domain Modeling

Actively build and sharpen the project's domain model as you design: challenge terms, invent edge-case scenarios, and write the glossary and decisions down the moment they crystallise. Use it when changing the model; merely reading `GLOSSARY.md` for vocabulary needs no skill.

## File structure

A single-context repo keeps `GLOSSARY.md` at the root and ADRs in `docs/adr/`. In a multi-context repo, the root `GLOSSARY-MAP.md` points to each context’s glossary. Keep system-wide ADRs in the root `docs/adr/` and local ADRs in the context’s `docs/adr/`.

Create files lazily: a `GLOSSARY.md` when the first term is resolved, `docs/adr/` when the first ADR is needed. With several contexts, infer which one the topic belongs to; ask if unclear.

## During the session

### Choose the representation

For stateful logic, scattered branches, or repeated shape assumptions, apply [Model the Domain](MODEL-THE-DOMAIN.md). Implementation representations belong in code and plans, never in `GLOSSARY.md`.

### Challenge against the glossary

When the user's term conflicts with `GLOSSARY.md`, call it out immediately: "Your glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?"

### Sharpen fuzzy language

Propose a precise canonical term when one name could refer to multiple concepts.

### Discuss concrete scenarios

Stress-test domain relationships with invented scenarios that probe edge cases and force the user to be precise about where concepts divide.

### Cross-reference with code

Check claims about behavior against the code and ask the user to resolve contradictions.

### Update GLOSSARY.md inline

Update `GLOSSARY.md` the moment a term resolves, one term at a time, in the format of [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md). It is a glossary only: terminology, with no implementation details, spec, or scratch notes.

### Offer ADRs sparingly

Offer an ADR only for a hard-to-reverse choice whose rationale would surprise a future reader and that settled a real trade-off.

Write it in the format of [ADR-FORMAT.md](./ADR-FORMAT.md).

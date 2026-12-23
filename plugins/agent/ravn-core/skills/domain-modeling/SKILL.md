---
name: domain-modeling
description: >-
  Use for "what should we call this?", conflicting domain terms, modeling
  business states and transitions, or writing a glossary or ADR.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Domain Modeling

Looking up an existing term needs no workflow.

## File structure

Use `GLOSSARY.md` and `docs/adr/` at the repo root. In multi-context repos, map each glossary in the root `GLOSSARY-MAP.md` and put local ADRs in the context's `docs/adr/`. Keep system-wide ADRs in the root `docs/adr/`. Ask if the context is unclear. Create files only when recording an entry.

## During the session

- **Terms.** Compare user language with the glossary and actual behavior in code. Surface contradictions immediately and ask the user to resolve them. Test each ambiguous distinction with a concrete edge case. Can one concept exist without the other? Propose one precise name per concept.
- **Glossary.** As each term resolves, record it in [glossary format](./GLOSSARY-FORMAT.md). Keep only terminology in `GLOSSARY.md`.
- **Representation.** For stateful logic, scattered branches or repeated shape assumptions, apply [Model the Domain](MODEL-THE-DOMAIN.md). Show in code or the plan which invalid state or duplicated rule the structure removes.
- **Decisions.** Offer an ADR only if the choice is hard to reverse, settled a real trade-off and has a reason that would surprise a future reader. If accepted, use the [ADR format](./ADR-FORMAT.md).

---
name: improve-codebase-architecture
description: >-
  Survey a repo for refactor candidates and show the shortlist in an HTML
  report before the user picks one. For a specific module's interface, use
  codebase-design.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Improve Codebase Architecture

Surface architectural friction and propose **deepening opportunities**: refactors that turn shallow modules into deep ones, for testability and AI-navigability.

Use [Codebase Design](../codebase-design/SKILL.md)'s vocabulary and principles in every suggestion. The codebase's own types and modules name good seams; use [Why](../why/SKILL.md) to check git and PR history before proposing to undo a deliberate choice.

## Process

### 1. Explore

**Scope before you scan (YAGNI).** Deepening pays off by easing future changes, so weight recently changed code. Decide where to look first:

- If the user named a direction (a module, subsystem, or pain point), take it and skip the inference below.
- Otherwise read `git log --oneline` far enough back to find the hot spots, the files that keep coming up, and start there. With no clear hot spot, widen the net.

Spawn a sub-agent to walk the codebase organically, with no rigid heuristics, noting friction:

- Where does understanding one concept require bouncing between many small modules?
- Where are modules **shallow**?
- Where are pure functions extracted just for testability while the real bugs hide in how they're called (no **locality**)?
- Where do tightly-coupled modules leak across their seams?
- Which parts are untested, or hard to test through their current interface?

Apply the **deletion test** to each suspected shallow module: a candidate is one where deleting it would concentrate complexity, not just move it.

### 2. Present candidates as an HTML report

Write a self-contained HTML file to `<tmpdir>/architecture-review-<timestamp>.html` so nothing lands in the repo and each run gets a fresh file; `<tmpdir>` is `$TMPDIR`, else `/tmp` (`%TEMP%` on Windows). Open it for the user (`xdg-open` on Linux, `open` on macOS, `start` on Windows) and tell them the absolute path.

Follow [HTML-REPORT.md](HTML-REPORT.md) for the scaffold, card contents, diagram patterns, and tone. Every candidate gets a card with a before/after diagram; the report ends with a **Top recommendation**.

Name the domain with the codebase's own domain terms ("the Order intake module," not "the FooBarHandler"), the architecture with `codebase-design` terms.

**Prior decisions**: when a candidate would undo a deliberate choice recorded in git or PR history (checked with [Why](../why/SKILL.md)), surface it only when current friction warrants reopening it, and note the prior commit or PR in the card (_"reopens #142, worth reconsidering because..."_).

The shortlist is ready when every card cites actual code and shows what callers would no longer need to know. If the source changes before the choice, recheck those citations. Ask the user: "Which of these would you like to explore?" Wait for the pick before proposing interfaces.

### 3. Grilling loop

Once the user picks a candidate, use the grilling skill to walk the decision tree: constraints, dependencies, the shape of the deepened module, what sits behind the seam, what tests survive.

As decisions crystallize:

- **Fuzzy or conflicting domain terms, or stateful/branching logic:** use [Domain Modeling](../domain-modeling/SKILL.md) to settle canonical names and data structures in code.
- **User wants alternative interfaces:** use [Codebase Design](../codebase-design/SKILL.md)'s [Design It Twice](../codebase-design/DESIGN-IT-TWICE.md) pattern.
- **User rejects a candidate for a non-obvious constraint:** record it in code only if a brief comment on the relevant module or boundary prevents future confusion; keep ADRs and standalone design docs out of the repository.

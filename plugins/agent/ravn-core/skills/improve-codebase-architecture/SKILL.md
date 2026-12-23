---
name: improve-codebase-architecture
description: >-
  Survey the architecture for refactor candidates. Show an HTML shortlist
  of modules to deepen.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Improve Codebase Architecture

Use [Codebase Design](../codebase-design/SKILL.md) for vocabulary and the deletion test. If the user already chose a module and wants an interface, go straight to that skill.

## Process

### 1. Explore

Follow the user's scope. Otherwise start with frequently changed files in recent `git log --oneline --name-only` output and widen the search if no area stands out. Read any relevant `GLOSSARY.md` and `docs/adr/` decisions. Delegate exploration only when reading many files would crowd the main context.

Trace code, callers and tests. Look for a concept scattered across modules, shallow wrappers, leaking seams or behavior that tests miss because they exercise only isolated helpers. Apply the deletion test. Keep candidates that reduce what callers must know and concentrate changes and tests behind a smaller interface.

Use glossary terms. Skip refactors ruled out by an ADR unless new evidence warrants reopening it. Cite that decision and the evidence in the card.

### 2. Present candidates as an HTML report

Follow [HTML-REPORT.md](HTML-REPORT.md). Write a fresh self-contained `<tmpdir>/architecture-review-<timestamp>.html` outside the repository (`$TMPDIR` or `/tmp`, `%TEMP%` on Windows). Verify each card cites real code and shows the before/after change for callers. End with one **Top recommendation**.

Open the file for the user (`xdg-open`, `open` or `start`), report its absolute path and disclose any opener failure. Ask “Which of these would you like to explore?” **Wait for the pick** before proposing interfaces or changing the repo. Recheck citations if the code changes meanwhile.

### 3. Grilling loop

Use [Grilling](../grilling/SKILL.md) on the chosen candidate's constraints, dependencies, seam, hidden behavior and surviving tests. Use [Domain Modeling](../domain-modeling/SKILL.md) as terms settle. Offer an ADR for a rejected candidate only if future readers need the reason. For alternative interfaces, use [Design It Twice](../codebase-design/DESIGN-IT-TWICE.md).

# ADR Format

## What qualifies

Apply all three [decision criteria](SKILL.md#during-the-session). Consider long-lived choices about architecture, integration, ownership, technology lock-in, hidden constraints and surprising rejections of alternatives. Preserve the reason someone might otherwise undo the choice.

## Numbering

In the relevant `docs/adr/`, increment the highest existing number. Start at `0001-slug.md`.

## Template

```md
# {Short title of the decision}

{Context, decision and rationale in one to three sentences.}
```

## Optional sections

- Add **Status** frontmatter when revisiting a decision (`proposed | accepted | deprecated | superseded by ADR-NNNN`).
- Add **Considered Options** for rejected alternatives worth remembering.
- Add **Consequences** for non-obvious downstream effects.

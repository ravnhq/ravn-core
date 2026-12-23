---
name: pr
description: >-
  Use for "open a PR", "draft the pull request description" or "update the PR
  body". Include before and after evidence for visual changes.
license: See LICENSE.txt
metadata:
  proof: subjective
---

Read the diff, supporting evidence and any existing PR body. Use the repo's terms from `GLOSSARY.md` when present. For visible UI changes, follow [PR screenshots](references/screenshots.md) before drafting. For a body-only request, return Markdown and keep images local. Publish or update only when authorized.

```markdown
<opener>

<optional: screenshot or short output>

<details>
<summary><model name and effort level></summary>

## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>

</details>
```

Keep the body concise. Preserve blank lines inside `<details>` for GitHub Markdown. In `<summary>`, give your model name, version and effort level, omitting unknown details.

- **Summary.** Place the smallest useful visual beside the claim it supports. Use pseudocode for logic, trees for ownership or call order, Mermaid for interactions and a contextual diff for partial changes. Show the whole block if mostly new, needed for ownership or order, or meant to be copied.
- **Evidence.** For visual changes, show real before and after captures. Use after-only evidence for new UI without a baseline. Otherwise give actual before and after output, with the exact failing and now passing test in pseudocode when applicable. Name any missing evidence.
- **Merge Danger.** Mark destructive or hard-to-reverse changes one-way and easy rollbacks two-way. Name what the merge could affect and any consequences a reviewer should weigh.
- **Opener.** Write it last. Lead with the problem and outcome in one to three plain sentences. Follow with one “after” screenshot for a visual change or optionally `--help` output for a new command. Keep everything else collapsed. Also show the opener separately in your reply for the user to revise.

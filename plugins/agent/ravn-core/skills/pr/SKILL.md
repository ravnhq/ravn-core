---
name: pr
description: >-
  Write or update a pull request body: "open a PR", "write the PR
  description", "update the PR body", for pushed work or an existing PR, with
  before/after screenshots when the change is visual.
license: See LICENSE.txt
metadata:
  proof: subjective
---

Use this template for writing the PR body:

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

Keep the blank lines around `<summary>` and before `</details>`: GitHub renders Markdown inside `<details>` only with them.

## Sections

Skip all preambles and keep prose brief. Use the user's domain language from `GLOSSARY.md`.

### Opener

The shortest text that tells a reviewer what the PR is for and whether it deserves more of their attention: one to three sentences in plain words, naming the problem and the outcome. A visual change gets one "after" screenshot below it, taken by [references/screenshots.md](references/screenshots.md); a new command can get its `--help` output. Everything else goes in the collapsed details.

Write it last, from the sections below. Also show it to the user in your reply, apart from the body, so they can rewrite it: it stands for their judgement of what is worth a reviewer's time.

### Details summary

Your model name with its version, then your effort level (`<model> <version> <effort>`), so the reader knows an agent wrote what it hides. Drop the effort level when you cannot find it.

### Summary

Choose the smallest view that explains the change. Use pseudocode for logic, trees for ownership or call order, and Mermaid for interactions. When only part of an existing structure changes, show the diff in context:

```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
```

Show the whole block when most of it is new, ownership or order would be unclear, or the reviewer needs a copyable target.

#### Guidance

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries the reader needs to grasp the change. Use one visual or a few; most changes need one.

### Evidence

Concrete before and after evidence that the change works.

- S-tier: screenshots of the real build, when the change is visual (a user would see a difference). Before writing the body, read [references/screenshots.md](references/screenshots.md): it covers capture, redaction, the before/after tables, and upload.
- A-tier: execution output, test results, console output. Show the exact test that failed and now passes, as pseudocode.

### Merge Danger

Door: a two-way door can be walked back; a one-way door cannot. Destructive actions and hard-to-reverse decisions are one-way; a PR cheap to roll back is lower risk.

Blast radius: the scope of what the merge can affect, such as layout shift, breakage for consumers, or mobile responsiveness.

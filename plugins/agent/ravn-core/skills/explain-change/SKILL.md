---
name: explain-change
description: >-
  Teach a code change with text diagrams and a quiz. Use for "explain this PR",
  "walk me through this diff", or learning a branch or commit well enough to
  review it. Use review-and-simplify to find its bugs.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Explain change

## 1. Pin the change

The argument names it: a PR (`gh pr diff <number>`), a branch or ref range, a commit, or uncommitted work. With no argument, take the current branch against its merge base with the default branch, plus uncommitted changes.

List every file the change touches first (`git diff --stat`, `git show --stat`, or the PR's file list): that list is the walkthrough's checklist. Then read the whole diff, file by file, and the code around each hunk: callers, types, tests. Done when you can say what the system did before and after, and every file on the list, migrations, moves, and deletions included, has a place in that story.

## 2. Write the lesson

Four parts, each markdown rendered the way an assistant reply is:

- **background**: the existing system the change lives in. Open with a deep background for newcomers, marked as skippable for readers who know the code, then narrow to the part the change touches.
- **intuition**: the essence of the change, not its details. Walk a concrete example with toy data through the before and the after.
- **code**: a walkthrough of every file on the checklist, grouped and ordered so each group builds on the last. A schema migration, code moved to a new module, or a deleted file each gets its own sentence, since a reviewer misses those first. Cite files as `path:line` only for lines you read in the diff, with paths resolved against the repository containing that diff (`git rev-parse --show-toplevel` from the change's directory, which matters for a nested repository). Before showing the lesson, check that every link target is a checklist file and a line read in its diff.
- **quiz**: five medium questions that take the substance of the change to answer, not gotchas. Each has three or four options, exactly one correct and shuffled so its letter changes from question to question, and every option carries feedback saying why it is right or wrong.

Write in classic style, with the clarity and flow of Martin Kleppmann; transitions carry the reader from one part into the next. Set key concepts, definitions, and edge cases apart as callouts: a blockquote led by a bold label (`> **Edge case:** ...`).

### Diagrams

Place the smallest useful diagram beside the claim it supports. Use a `mermaid` flowchart for component or step flows. Keep other diagrams in `text` or `diff` fences up to 60 columns wide. Use language fences for real source.

To show what the change does to any of these shapes, draw the same shape in a `diff` fence, marking added and removed nodes with `+` and `-`. Show a whole block instead when most of it is new, or when cutting context would hide ownership or order.

## 3. Show it

When available, load `mcp__explain-change__show` with ToolSearch and submit the lesson. Fix any field the tool rejects and retry. Reply with the change in one sentence and the tool result.

Everywhere else, write the four parts in chat. Gather the quiz answers after the last question, so the reader can try the quiz before reading why, with a line for every option, the wrong ones too:

```markdown
1. **b** is right: <why b holds>.
   - a: <why a is wrong>
   - c: <why c is wrong>
```

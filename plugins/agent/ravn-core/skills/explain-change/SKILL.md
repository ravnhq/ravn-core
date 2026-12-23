---
name: explain-change
description: >-
  Use for "explain this PR", "walk me through the diff" or learning a change
  before reviewing it. Teach the branch or commit with diagrams and a quiz.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Explain change

## 1. Pin the change

Use the requested PR (`gh pr diff <number>`), branch, ref range, commit or uncommitted edits. By default, find `git merge-base <default-branch> HEAD` and use `git diff <merge-base>` to include committed, staged and unstaged changes.

List touched files first (`git diff --stat <merge-base>` by default, `git show --stat` for a commit or the PR file list). When including local work, add `git ls-files --others --exclude-standard` to the checklist and inspect each untracked file with `git diff --no-index -- /dev/null <path>`. Read every hunk and its surrounding code, callers, types and tests. Account for every checklist file in the before and after behavior.

## 2. Write the lesson

Connect four parts in clear, flowing Markdown. Use blockquotes with bold labels for definitions, key concepts and edge cases.

1. **Background.** Give newcomers a skippable deep dive into the system, then narrow to the affected part.
2. **Intuition.** Walk one concrete example with toy data through both versions.
3. **Code.** Walk through every checklist file in teaching order. Give each migration, move and deletion its own sentence. Verify every `path:line` against a checklist file and a line you read in its diff. Resolve paths from that repo's root (`git rev-parse --show-toplevel` in the change's directory).
4. **Quiz.** Ask five medium-difficulty questions about the change. Give each three or four choices, exactly one correct. Vary the correct letter and explain why each option is right or wrong.

### Diagrams

Place the smallest useful diagram beside each claim it supports. Use `mermaid` flowcharts for components or steps, language fences for source and `text` or `diff` fences up to 60 columns for other diagrams. Show changed structure with `+` and `-` in a `diff` fence. Include the whole block when mostly new or needed to see ownership or order.

## 3. Show it

When available, load `mcp__explain-change__show` with ToolSearch. Submit the four parts with a title and one-sentence summary. Correct rejected fields and retry. Reply with that summary and the tool result.

Otherwise give all four parts in chat. Put the answer key after the last question, with one line of feedback per option.

---
name: grilling
description: >-
  Use for "grill me", "poke holes in this" or "stress-test my plan".
  Interview the user in rounds of related decisions.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Grilling

## How to run it

1. Map the decisions and their dependencies. Check facts in the repo or environment yourself. Delegate only lookups spanning many files.
2. Ask the whole **frontier** in one round. Include every open decision whose prerequisites are settled. Defer only questions that depend on a pending lookup or answer.
3. Recommend an answer to each question so “yes” accepts it. **Wait for replies.** After each reply, recompute the frontier without reopening settled decisions.

Once every branch is resolved, summarize the decisions and get the user's confirmation. Leave the plan unimplemented until confirmed and authorized.

## Question format

Use a multiple-choice tool that waits for answers (`AskUserQuestion` or `request_user_input`). Give each question one entry with the recommended option first, labeled `(Recommended)`. Split calls only at the tool's limit.

For free-form questions after the tool returns, or if only async tools or chat are available, **end the turn** with numbered questions in this format.

```markdown
❓ **Q1** - **<question title>**: <question body, including multiple choices>

➡️ <your recommended answer>
```

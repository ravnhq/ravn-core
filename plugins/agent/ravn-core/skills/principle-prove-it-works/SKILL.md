---
name: principle-prove-it-works
description: >-
  Use for "verify this" or "does it work?" and before declaring a feature,
  fix or delegated task complete. Check the actual result.
metadata:
  proof: subjective
---

# Prove It Works

Build the code and drive the real feature from input to observed output across every integration boundary on that path.

- Check process liveness directly and read the actual value at its source. On failure, verify the observation method first.
- For delegated work, inspect the diff, files or runtime behavior yourself.
- For tests you write, change or keep, apply [Test the Contract](../principle-test-the-contract/SKILL.md).

Report what ran, what you observed and any gaps. Disclose every change, including rejected edits and anything moved out of view by stash, reset, amend or checkout. Never hide changes from a check.

## Script the check when you can

Run a deterministic comparison when possible. Keep its command and output visible for review. Commit the evidence only for large or complex work that needs an audit trail, such as a port or migration.

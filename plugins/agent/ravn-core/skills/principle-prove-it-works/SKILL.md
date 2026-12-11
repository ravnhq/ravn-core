---
name: principle-prove-it-works
description: >-
  Use before saying a feature, fix, or delegated task is done, and for "does it
  work?", "verify this", "check it against the real code". Exercise the real
  artifact (run the feature, read the actual value, inspect the diff), not a
  proxy or self-report.
metadata:
  proof: subjective
---

# Prove It Works

- Check process liveness directly, not through derived state.
- Read the actual value, not a cached or derived representation.
- When verification fails, suspect the observation method before the system.

Build the code, then exercise the actual feature from input to observed output, crossing every integration boundary on that path.

When writing, changing, or keeping a test, apply [Test the Contract](../principle-test-the-contract/SKILL.md).

Delegation: trust artifacts, not self-reports. Inspect the delegate's actual output (git diff, file contents, runtime behavior), not its summary.

Disclosure: report every change you made, including edits a check would reject and anything moved out of view by stash, reset, amend, or checkout. Never shape git state so a checker sees less than you did. A check that passes because the change is hidden proves nothing.

## Script the check when you can

The strongest proof is a deterministic script that re-runs the same comparison. Run it and keep its output as an artifact a reviewer can re-run instead of trusting your word.

Keep the artifact visible for the human. Commit it only for large or complex work where the trail has to be auditable later, like a big port or migration.

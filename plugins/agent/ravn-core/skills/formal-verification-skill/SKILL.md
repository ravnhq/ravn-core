---
name: formal-verification-skill
description: Create or resync a project guide that formally checks a property against code.
disable-model-invocation: true
license: See LICENSE.txt and LICENSE-maintain.txt
metadata:
  proof: subjective
---

# Formal verification skill

Leave a project skill that reruns a check on a named property. Honor an explicit mode. Clarify ambiguous scope. Edit only the verification unless the user requests a product change.

- **`create`** for an unverified property. Read [Create](references/create.md), choose the tool and demonstrate a failure.
- **`maintain`** for an existing proof. Read [Maintain](references/maintain.md) and distinguish drift from a bug before advancing its sync commit.

Record assumptions, bounds, covered code and the commit checked. Changes to the property, bounds or covered code invalidate proof until the check and failure witness rerun.

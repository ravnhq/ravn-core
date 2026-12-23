---
name: verification-skill
description: Create or audit a project guide for exercising the real app and saving evidence.
disable-model-invocation: true
license: See LICENSE.txt and LICENSE-maintain.txt
metadata:
  proof: subjective
---

# Verification skill

Deliver a runnable `verify-<app>` skill covering real user journeys. Keep product code unchanged. Honor an explicit mode, otherwise infer it from the request. Clarify ambiguous scope.

- **`create`** a missing guide with [Create](references/create.md). Prove one journey from fresh state through cleanup.
- **`maintain`** an existing guide and feature map with [Maintain](references/maintain.md). Drive every journey. If absent, ask before switching to creation.

Confirm evidence survives cleanup. Changes to launch, setup data or driver invalidate affected journeys until rerun.

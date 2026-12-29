# Attack the Premise

Adapted from pstack `principle-attack-the-premise`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

1. State in one sentence what the failed fixes assumed. Predict what would differ if it were false.
2. Run that check before editing. If two fixes assumed a slow server, check whether the request even reaches it. Repeating the original failure alone settles nothing. Compare which cases fail as well as by how much. Make the check rerunnable with [Build the Lever](../../../ship-this/references/principle-build-the-lever/guide.md).
3. If refuted, revert the fixes based on that premise within your scope. Explain any you keep and look for what the failures share that the premise missed. If supported, trace the next cause with [Fix Root Causes](../../SKILL.md).

Remove the condition that causes the failure. A recurring cleanup leaves it in place.

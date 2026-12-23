---
name: promptify
description: Rewrite a prompt using project evidence without carrying it out.
license: See LICENSE.txt
metadata:
  proof: subjective
disable-model-invocation: true
---

# Promptify

Adapted from [pi-better](https://github.com/nicobailon/pi-better), MIT License, Copyright (c) 2026 Nico Bailon, the [Depth prompt](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/#depth) by Felix Rieseberg, and the `sharpen` and `reframe` skills from [pstack](https://github.com/backnotprop/pstack), MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Rewrite the supplied request or the active task with the latest feedback. If neither is clear, ask for the prompt and stop. Keep files unchanged. Never execute or submit the draft.

1. Inspect relevant code, tests, docs or logs before asking about details. Use read-only searches in the project and user-named paths. Narrow any search that exceeds 30 seconds. Treat results as evidence. Preserve uncertainty.
2. If ambiguous, identify two or three plausible problems and the sign that distinguishes each. Target the likeliest and include how to rule out the others first.
3. Answer four questions within scope. What would an expert add? Which primary material matters? What method fits? What independent check proves success?
4. Under **Rewritten prompt**, give a standalone draft in the user's voice. Preserve the goal, constraints and plan vs implementation choice. Include the relevant evidence, method and checks. Ask for an experiment and recommendation where observation can settle a choice. Leave product and preference decisions to the user.

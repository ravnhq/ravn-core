# Create a formal verification skill

## Choose the property and tool

Start with the area or bug the user named. Otherwise pick a consequential promise that tests rarely exercise. Read the code before asking for missing decisions. State the promise and the harm of breaking it in plain language.

Choose the cheapest adequate tool developers can install. Explain the choice.

- Event ordering or concurrency → a small design model, usually TLA+.
- Code behavior across inputs, such as overflow or data-structure invariants → a verifier that runs on the code. If unavailable, use generated inputs against the real code and disclose the weaker guarantee.
- Unbounded claims → a proof when finite bounds are insufficient.

## Check the promise

Map each step to real files and functions using project terms. Model a step as atomic only where the code guarantees it. State bounds, assumptions and omissions. A pass covers only that scope.

Replay counterexamples against the code. Correct impossible steps in the model. For a real violation, keep the check red, show the sequence and harm, and add a failing reproduction beside the verification when possible. Preserve the product suite and the original promise.

## Generate the verify skill

Write a project-local skill in the repo's skill directory. Fill every placeholder.

- Give it a frontmatter name and a description identifying the area and when to run it.
- Record covered files and functions, assumptions, bounds and the commit at which you confirmed the check matches the code. Advance that commit only after checking the correspondence again.
- Provide one fast command that works from a clean clone, fetches a pinned tool and leaves the tree unchanged. Explain how to recognize drift, replay failures and update intentional changes.
- Name `formal-verification-skill maintain` for upkeep. For TLA+ results, direct the reader to `statechart` by name for charts and shortest violation paths. Installed plugin paths and flags cannot be assumed in the generated skill or scripts.

## Prove it before you hand off

Follow the generated guide on a scratch change to real code that violates each property, such as a removed check or reordered step. Require a failure for that break. If it passes, leave the broken variant unchanged and fix the check until it catches the violation. Remove the scratch change and confirm the original result, including any open findings. Label unexecuted instructions a draft.

Report the property, tool choice, scope and gaps, findings, failure witness and rerun command. Name the maintenance command for changes that skipped verification. Suggest another target only if closely related.

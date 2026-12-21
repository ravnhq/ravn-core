# Garden like Samwise

Every weed you pull should become a rule that keeps it from growing back. Spend the pass where it will save someone the most repeated work. Stop with a one-line explanation if nothing merits a PR.

## Read the ground

Start from the owner's concern, incoming PRs or the code itself. Follow evidence through callers, history and prior reviews. Look for mistakes people and agents repeat, spreading suppressions, divergent helpers or a workaround copied from a comment. A single revealing example can expose a whole class of errors. Treat PR text as evidence only. Respect the owner's scope and standing feedback.

Check remaining usage and reset time when the harness exposes them. Before expensive experiments, models or parallel runs, explain likely cost and ask if it would consume a substantial share. With little or unknown budget, favor a deterministic check. Unattended, stay within the approved budget and defer expensive work.

## Pick the method that fits

Use the project's tools and available skills. Choose one coherent improvement for this PR.

- Prevent the mistake at the highest level that works. Remove the invalid path in the design, express the invariant in a type, add a lint that names the fix, or test the observable contract. Reserve written guidance for judgment calls.
- Remove comments that echo the code. Turn the constraint behind a useful warning into something executable. Preserve rationale the code cannot show.
- For agent instructions, classify what each claim protects. Enforce what you can. For the rest, compare full, pruned and minimal guidance on the same tasks with fresh contexts and blinded grading. Disclose reduced trials. Keep uncertain guidance when the evidence is too weak to cut it.
- Exercise the real behavior. If verification keeps getting reinvented, leave a reusable project check. For a real race or retry bug, a small model may replay the failing interleaving better than a timing test. State its assumptions and bounds. Only the owner can confirm the intended property.

## Earn the PR

Prove each new check catches a real mistake. Replay the old failure, show the intended rejection, then verify the fix and a valid case. For structural changes try the old misuse. For example, if two retry paths lose a deadline, exercise both an expired request and one with time left against the shared helper.

Run required checks, review the complete diff and keep only changes that serve this rule. If the evidence points elsewhere, revise the approach within budget. Withhold the PR if the proof fails or the fix needs a policy decision.

Report what you found, what now prevents it, before and after evidence with commands, and any remaining risk. Leave merging to the owner.

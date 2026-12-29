# Skill mechanics

## Invocation

- **Explicit by default.** Set `disable-model-invocation: true` and give the human a one-line description. Use this for workflows whose authority depends on the user choosing them. A link to instructions alone grants no permission.
- **Automatic when discovery matters.** Omit the flag. Lead the description with the request or deliverable that separates it from its closest neighbor. Use the engineer's words. Keep procedure in the body.

## Descriptions and testing

Choose a name that identifies the task on its own. Check what each harness actually shows the model. With a names-only catalog, editing the description cannot fix a missed first choice. Keep published commands stable.

Write three requests without naming a skill. One should select it, one small change should select its neighbor, and routine work should select neither. Also check the explicit command. Test with the whole catalog. Score actual skill loads, required reference reads, outcomes and unwanted side effects separately.

## Shared reference

Within a plugin, link to one owner's file at the point of use, as [deprecate-and-migrate](../design-principles/references/deprecate-and-migrate/guide.md) does for [sequencing](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md). Across plugins, use a discoverable reference skill by name. Relative links cannot cross installs.

## Splitting skills

Give a branch its own catalog entry only for an independent trigger or cross-skill use that justifies the extra description.

## Router skills

If explicit commands are hard to find, map user outcomes to skill names. Make a router like [ask-ravn](../ask-ravn/SKILL.md) discoverable for “which command fits?” Stop at the recommendation.

## Prose audit and ablation

1. Inventory prompts by path, line range and bytes. Measure discoverable descriptions, entry files and conditional reads separately with one tokenizer. Classify claims. Replace restatements with pointers. Move enforceable rules into code and verify an allowed and a violating case before deleting guidance. Keep concise judgment calls for comparison.
2. Before results, freeze cases, repetitions, model, harness, rubric, critical checks and a pruning rule. For example, require a specified median gain to keep extra text. Every shipped variant must pass the critical checks.
3. Compare full, pruned and minimal versions on isolated clean revisions differing only in the text under test. Hold inputs and checks fixed. Inspect actual loads and reads in traces. Shuffle and anonymize outputs for an independent judge and run automated checks on the same artifacts.
4. Apply the rule. Record what changed, savings, losses, missing runs and uncertainty. Keep uncertain guidance when trials are insufficient. Turn recurring failures into tests or lints.

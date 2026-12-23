# Design It Twice

Use Ousterhout's approach when the user wants alternative interfaces for a chosen module.

## Process

### 1. Frame the problem space

Show the constraints, dependencies and their [categories](DEEPENING.md), plus an illustrative code sketch. Label it as an example. Continue directly to alternatives.

### 2. Spawn sub-agents

Give three or more parallel sub-agents independent briefs when permitted and available. Otherwise work through each design separately. Include paths, coupling, dependency categories, what the seam hides, [design vocabulary](SKILL.md#glossary) and project glossary terms. Keep the example out of the briefs.

Vary the constraint for each design.

1. Maximize leverage with one to three entry points.
2. Maximize flexibility across use cases.
3. Make the most common caller trivial.
4. For cross-seam dependencies, design around ports and adapters.

Require each design to show the interface (types, methods, parameters, invariants, ordering, errors), a realistic call, hidden behavior, dependency strategy, adapters and where leverage is strong or weak.

### 3. Present and compare

Present each design, compare **depth**, **locality** and **seam placement** against the same constraints, then recommend one design or a hybrid and explain why.

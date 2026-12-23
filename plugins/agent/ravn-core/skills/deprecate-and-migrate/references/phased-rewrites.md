# Phased rewrites

Adapted from pstack `principle-outcome-oriented-execution`, MIT License, Copyright (c) 2026 Lauren Tan. See [the pstack license](../../codebase-design/references/LICENSE-pstack.txt).

Use this for a planned rewrite or migration that takes several phases inside a boundary you control, such as one branch or a set of services that ship together. Code written only to keep the middle comfortable tends to stay, so aim at the end state and allow planned breakage on the way.

1. **Write the end state as a check:** what exists, what is gone, and the command that proves both.
2. **Say where breakage is allowed:** which modules, on which branch, until which phase. Everything outside that stays working.
3. **Keep a few strong checks running** on the area you are changing, so planned breakage does not hide the unplanned kind.
4. **Close each phase green.** Run the full checks at its boundary before starting the next.
5. **Finish the removal.** The migration ends when the old path, its flags, and its adapters are gone.

The default branch, running deployments, stored data, and callers outside the boundary stay compatible at every step, under [the gate in the migration entry](../SKILL.md).

**The test:** for each shim or flag, name what outside the boundary needs it. If nothing does, delete it.

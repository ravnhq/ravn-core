# Prevention ladder

Shared mechanism hierarchy for [correct](../SKILL.md) and [learn-from-sessions](../../learn-from-sessions/SKILL.md).

## Choose the strongest level that works

Try levels in order and stop at the first one that prevents or catches the mistake:

1. **Architecture:** give state one owner, hide internals, or provide one supported API, default, schema, or workflow so the nearest example is safe to copy.
2. **Types:** represent valid states directly so invalid combinations cannot compile.
3. **Lint or CI check:** detect the observable violation and name the supported replacement in the diagnostic. Define failing and passing examples, the narrowest scope, false-positive handling, and where it runs. When existing violations exceed scope, block new ones and report remaining debt. Keep exceptions specific to the violation and require human approval, a reason, and an expiry.
4. **Behavior test:** exercise the contract that broke and check an observable result.
5. **Instructions (last resort):** write a narrow rule only for judgment that earlier levels cannot encode, and state why earlier levels do not fit. Put coding standards in the file only the review step reads (such as `REVIEW.md`), and keep `AGENTS.md` and `CLAUDE.md` for navigation pointers and rules every session needs. Remove guidance once a mistake becomes impossible by construction.

Strengthen existing mechanisms before adding a parallel rule. Do not duplicate a complete structural fix in prose.

## Prove the fix

Apply [Prove It Works](../../principle-prove-it-works/SKILL.md):

- **Checks:** demonstrate failure on a violating case (or recreate a past failure in scratch state), show the new mechanism catches or prevents it, and verify supported cases pass. Run the same check locally and in CI when both exist.
- **Structural changes:** verify the original failure mode is prevented and affected existing checks pass.
- **Instructions:** review relevant current code and active changes against the approved wording.

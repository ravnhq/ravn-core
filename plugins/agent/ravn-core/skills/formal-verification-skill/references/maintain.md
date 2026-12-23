# Maintain a formal verification skill

A passing check can describe old code. Check correspondence before judging the product.

## Edit scope

Change only verification files and their guide unless the user requests a product fix. Keep any fix separate. Commit only on request.

## Pass

1. **Locate the checks.** Find the named project skill or all skills that formally check code, regardless of filename. If none exist, ask whether to [create one](create.md). Collect each property, covered code, bounds, assumptions, command and sync commit. If missing, use the last commit touching the verification files and disclose the fallback.
2. **Record the baseline.** Run each check unchanged. A pass or failure alone cannot distinguish drift from a bug.
3. **Trace every change since sync.** Read the covered diffs and commit messages through the target revision, including moved or split functions and new writers of guarded state. Check each change against the model or harness. Distinguish edits with no effect, drift (e.g. an atomic step split), a deliberate change to the promise, and a possible violation.
4. **Update from code before rerunning.** Link steps to current code and match its actual atomicity. Change a property only with evidence of intent in docs, tests, changelog or commits. Record the old and new promises and cite the evidence. Retain valid bounds and disclose reductions.
5. **Rerun.**
   - On a pass, break the property in a scratch copy of the real code. Confirm the check catches the break, then drop it and verify the restored result. A missed break invalidates the proof.
   - On failure, replay the counterexample step by step. If a step is impossible, fix the verification and repeat. Otherwise keep the failure and report the introducing commit, steps and harm. Include a cheap reproduction where feasible, outside product code.
6. **Recheck the guide.** Update coverage, commands, bounds, assumptions and any obsolete upkeep pointer to `formal-verification-skill maintain`. Follow the guide from scratch. Advance the sync commit to the checked revision only for checks confirmed to describe that code. A blocked check retains its previous commit.

## Outcomes

Report separately for each check.

- **In sync** or **updated** describes whether the check already matched the code or needed a correction. Say whether it passed. A new failure after a stale pass can expose a real **bug** even on an updated check.
- **Blocked** means correspondence or execution remains unverified. Give the reason.

## Report

Include commits examined, verification changes and reasons, rerun results, failure witnesses, bugs and remaining coverage gaps. Distinguish model drift from product defects and flag any earlier pass that relied on stale verification.

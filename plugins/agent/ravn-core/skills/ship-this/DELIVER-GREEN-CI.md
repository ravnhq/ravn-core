# Deliver Green CI

Stay in the target repo with its `gh` login. Set `SHIP_DIR` to the **absolute directory containing this file**. Confirm `"$SHIP_DIR/scripts/check-ci.ts"` exists. Use that bundled gate for every decision. A check listing alone cannot establish success.

1. List applicable draft and ready-only checks from the plan or workflows. With no expected checks, report incomplete delivery. If all are ready-only, skip to Step 5.

2. Run the gate with one `--expect` per applicable draft check. Once ready, include **all** applicable checks. Omit a conditional job only if the workflow proves it inapplicable. If reported as skipped, pass `--allow-skipped "<name>"` only for such jobs. The gate inspects every reported check.

   ```bash
   node "$SHIP_DIR/scripts/check-ci.ts" <PR-url> --expect "<check>" --expect "<another check>"
   ```

3. Recheck pending jobs. If the head changes, discard stale evidence, inspect the new commit and repeat Step 2 for the current phase. Preserve others' work. Investigate missing jobs, filters, permissions and approvals. Empty or neutral results and pre-existing failures leave delivery incomplete.

4. On failure or blockage **first restore draft if ready**. Run `gh pr ready <PR-url> --undo` and confirm draft status. If unsuccessful, stop and report actual or unknown status.
   - For credentials, outages or required approvals, report incomplete delivery, blocker and check links.
   - Read failed logs (`gh run view <run-id> --log-failed` for Actions). Reproduce locally where possible. Follow [Fix Root Causes](../principle-fix-root-causes/SKILL.md) and [Test the Contract's limit](../principle-test-the-contract/SKILL.md#bound-the-loop). Preserve gates and thresholds. Rerun jobs only for known transient infrastructure failures.
   - Ask before changing scope. Verify repairs and regressions, commit, push and restart at Step 1. Each push invalidates earlier evidence.

5. For a draft with passing checks or none applicable yet, run `gh pr ready <PR-url>` and repeat from Step 2. For a ready PR, finish only on a passing full gate at the final head. Keep its output and report that head.

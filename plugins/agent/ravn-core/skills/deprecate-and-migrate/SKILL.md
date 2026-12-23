---
name: deprecate-and-migrate
description: >-
  Rename, replace or remove an API, endpoint, route, path, alias, function, method,
  export, property, field or column, or switch all callers to a replacement.
  Keep public names working until measured outside use is zero.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Deprecate and migrate

Adapted from Addy Osmani's `deprecation-and-migration`, MIT License, Copyright (c) 2025 Addy Osmani. See [LICENSE.txt](LICENSE.txt).

**Before editing**, inventory callers and choose the deploy path. Only externally reachable names need measured zero outside use as well as a fresh zero local caller count. Until both hold, preserve every external mapping. Move callers when requested. For deletion alone of a still-used or unmeasured external name, leave files untouched and report how to move callers, measure usage and remove later.

## Steps

### 1. Inventory

From the repo root run `node <skill-directory>/scripts/inventory.ts -- '<name>'` for every name, alias, re-export, stored key and mock. Use `--word` before `--` for symbols. Check `filesSearched` and scope. Classify every match as caller, definition, test or docs.

List unseen callers including clients, other services, schedulers, external config, stored rows and older releases during rollout. Name each measurement source or mark usage unknown.

### 2. Choose the path

HTTP routes and aliases, queue topics, webhooks, published exports, CLI flags, config/env keys, shared databases and stored data are externally reachable even with zero local matches.

- **Internal only.** If repo code alone can call it, all callers ship together and a coordinated break is allowed, follow [Internal callers](references/internal-callers.md) and [Build the Lever](../principle-build-the-lever/SKILL.md). For multiple phases inside one deploy, use [Phased Rewrites](references/phased-rewrites.md) to bound temporary breakage.
- **Otherwise**, including uncertain reachability, ship Steps 3–5 separately.

### 3. Expand

Add the replacement alongside the old behavior. Mark the old API deprecated where callers see it and count calls. Document the migration and measured removal condition for public consumers, respecting notice periods.

For schemas add nullable or defaulted columns or new tables, dual-write and backfill in throttled batches. Provide and test a rollback for every schema migration before deployment.

### 4. Migrate

[Verify each caller](../ship-this/SEQUENCE-VERIFIABLE-UNITS.md) before moving the next. Preserve public signatures and outputs. Switch reads only after backfill. Compare both entries on edge inputs and report output, error or timing differences. Rerun inventory and prove the legacy entry still works.

### 5. Contract

Recheck the deploy path and outside measurements. A new caller or deploy change invalidates prior proof. Rerun inventory with `--expect-zero`. It counts all matches, including definitions. Use `--exclude <path>` only after confirming every match there is a non-caller. Hold removal on any gap.

Once clear, delete the old API, its adapter, tests exclusive to its contract and deprecation notes. Ship drops, renames and tighter schema constraints alone after code stops using the old shape.

## What to hand back

Report commands, counts, affected files, callers moved and remaining, phase reached and checks. Give the deploy per phase and removal condition. For each outside caller, name its configuration, migration and usage evidence. For internal migrations, include codemod path, command, files changed and idempotent rerun result.

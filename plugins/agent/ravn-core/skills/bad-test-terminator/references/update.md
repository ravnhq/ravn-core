# Update an installation

The repo owns its plugin and configuration. Preserve local choices and ask about conflicts.

1. **Find the installation.** Identify the runner from the test command and config. Trace `bad-test-terminator` and its Effect variant in `jsPlugins` to the installed directory. Locate guard and baseline overrides. Read `UPSTREAM.md` for the bundle, merged block, baseline and deviations.

2. **Migrate legacy installs first.** Rename `tools/oxlint/test-guards/` to `tools/oxlint/bad-test-terminator/`. Update `jsPlugins` keys and specifiers. Replace `test-guards` and `test-guards-effect` with `bad-test-terminator` and `bad-test-terminator-effect` in all rule names, including baselines. Migrate affected npm scripts and their callers, including `test:repeat` paths to `repeat.ts`. Check config, scripts and CI for stale names. Run the step 6 self-check now and record the rename under Deviations in `UPSTREAM.md`.

3. **Stage outside the repo.** Use the skill's absolute path.

   ```bash
   stage=$(mktemp -d)
   (cd "$stage" && node <skill-directory>/scripts/install.ts incoming)
   ```

   Confirm `$stage/incoming` exists and staging left the live copy untouched. Skip to step 5 only if the printed bundle ID matches the live `UPSTREAM.md` and no pending merges or unresolved conflicts remain.

4. **Merge files.** Diff each staged file against the live copy. Replace a live file only if its `shasum -a 256` matches the live `UPSTREAM.md`. Merge local edits by hand. Keep local-only rules and add new rules to the entry point without enabling them yet. Account for every difference, including pending conflicts.

5. **Merge configuration.** Compare the live override with `node <skill-directory>/scripts/config.ts <runner>`, adding `--effect` only for Vitest with Effect. Merge new rules and options, keeping local file patterns, severities and baselines. List newly enabled rules and explain every omission.

6. **Verify.** Self-check with `node <skill-directory>/scripts/verify.ts <test-directory> --runner=<runner>`. Run the [runner checker](runners.md) with the test command's options. Require exit 0 from both, except for documented intentional deviations. Fix other failures in the config and rerun. Then run lint, typecheck, tests and `test:repeat`.

7. **Record.** Update `UPSTREAM.md` with the bundle, date, staged hashes for files taken as supplied, intentional local differences and pending work. Remove the staging directory.

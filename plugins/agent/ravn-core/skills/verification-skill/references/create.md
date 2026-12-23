# Create a verification skill

Inspect the real user surface, launch path, auth, data, existing automation and isolation needs. Resolve startup issues or report the blocker first. Ask only for missing decisions. Keep product code unchanged.

Write a project-local `verify-<app>/SKILL.md` with a name, description and these sections.

- **Launch.** Start from empty storage, including migrations and seed data. Give exact commands, a usable readiness check and teardown. A health endpoint can pass during initialization. Give short-lived CLIs a fresh isolated session.
- **Doctor.** Check the instance, build, port ownership and auth read-only.
- **Drive.** Use real user paths, stable selectors or commands and existing harnesses.
- **Evidence.** Capture the action, resulting state and side effects. Check what dry runs actually skip. Avoid internal setters and test-only shortcuts.
- **Cleanup.** Stop only owned processes. Remove scratch data and labeled temporary scaffolding, including failed attempts. Keep evidence.
- **Helpers.** Give runnable commands for each executable script.

Use the [feature map](feature-map-example/README.md) to write `features/README.md` and recipes for the top 3–5 features. Each needs `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>` and `Gotchas`. If seed data lacks a prerequisite, fail the journey and document why in `Gotchas`. Preserve the user's path.

## Check the driver

Set pass and fail conditions before running. Require **both** the expected status and observable result for each step, including expected errors. Compare exact output when whitespace matters. Make the driver fail on any mismatch. In scratch, prove it rejects a wrong result and a failed command with plausible output.

## Prove one journey

Follow the generated guide through launch, doctor, one mapped journey, evidence capture and cleanup. Verify evidence survived. Label unexecuted steps as draft. For a stand-in, list setup differences and what still needs the real target. Name `verification-skill maintain` for upkeep. Schedule nothing unless requested.

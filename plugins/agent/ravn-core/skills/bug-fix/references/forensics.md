# Forensics

Adapted from the pstack Runtime forensics and Trace forensics playbooks, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](../LICENSE.txt).

For diagnosis only, leave product code unchanged and stop after reporting. For a requested fix, return with a confirmed cause to [Bug Fix](../SKILL.md) Step 3, or [Optimize](../../ship-this/references/optimize/guide.md) for correct but slow behavior.

## 1. Get the evidence

Get user approval before attaching to production. Capture live evidence before restarting. For an existing capture, keep it fixed and identify format, process, duration and load. Keep captures out of commits and PRs to protect secrets and user data.

## 2. Reduce it

[Guard the Context Window](../../ship-this/references/guard-the-context-window.md). Query large captures outside context, e.g. in SQLite.

| Symptom | Evidence | Trace |
|---|---|---|
| Spin or slow path | CPU profile | Expensive frames to triggering caller |
| Leak | Two heap snapshots over time | Growing object's retainer chain to root |
| Hang | Stack or thread dump | Blocked thread, resource and holder |
| Visual glitch | Browser trace | Event to rendered frame |
| Wrong output | Failing input and observed values | First divergence from expected behavior |

## 3. Map it to source

Name the responsible file, symbol and line. Resolve missing symbols or state the limit on attribution.

## 4. Test the mechanism

Choose a check that could disprove the diagnosis. Trigger the live path and watch the predicted signal, removing any temporary instrumentation afterward. For captures, compare before and after or seek an independently predicted signal in the same capture.

Report the cause in one sentence. Label it **confirmed** only when the check ran and agreed. Otherwise label it **strongest hypothesis** and name the capture that would settle it. Include source location, reduced evidence, check, artifact paths and recommended fix workflow.

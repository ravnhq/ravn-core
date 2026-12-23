# Background mode

Use Step 3 with `--since-last` throughout. Triage `changes`, since the exit code repeats the verdict even when nothing changed.

- With background completion notifications, run the watcher without `--status-only` while doing other work. Restart after each change or timeout, even for empty `changes`.
- Otherwise run with `--status-only` at step boundaries, commits and before reporting.

Finish the current step before applying Steps 4–7. Keep PR fixes in their own commits. Push only those fixes, leaving concurrent work to the user. When other work ends, switch to drive mode until every PR reaches an end state, then report.

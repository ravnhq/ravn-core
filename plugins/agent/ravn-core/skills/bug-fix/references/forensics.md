# Forensics

Adapted from the pstack Runtime forensics and Trace forensics playbooks, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](../LICENSE.txt).

Find the cause of a spin, leak, hang, or slow path from runtime evidence. When the user asked only for a diagnosis, change no product code and end with the reply below. Otherwise take the confirmed cause back to [Bug Fix](../SKILL.md) Step 3, or to [Optimize](../../optimize/SKILL.md) when the behavior is right but slow.

## 1. Get the evidence

- **The problem is live:** capture it from the running process. Take a CPU profile for a spin, two heap snapshots over time for a leak, a stack or thread dump for a hang, a browser trace for a visual glitch. Capture before you restart anything, because a restart destroys the evidence. Attaching to a production process can pause it, so get the user's approval first.
- **A capture already exists:** treat it as a fixed dataset. Identify its format and what it recorded: which process, how long, under what load.

A capture can hold secrets and user data. Keep it out of commits and PRs.

## 2. Reduce it

Turn a large capture into something you can query, such as SQLite with one row per sample, frame, or node. Keep the raw file out of your context ([Guard the Context Window](../../ship-this/references/guard-the-context-window.md)). Then narrow:

- **Spin or slow path:** the frames that hold the most time, walked to the caller that triggers them.
- **Leak:** the retainer chain from the growing object to the root that keeps it alive.
- **Hang:** the blocked thread, what it waits on, and who holds it.

## 3. Map it to source

Name the file, symbol, and line that allocates, schedules, or blocks. If the capture has no symbols, resolve them, or say plainly that it cannot name a line.

## 4. Test the mechanism

Find a check that would come out differently if you are wrong:

- **Live:** add temporary instrumentation or trigger the suspected path, and watch the signal change. Remove the instrumentation afterwards.
- **Captured:** compare a before and after pair, or look for a second signal in the same capture that the cause predicts.

Label the diagnosis **confirmed** when that check ran and agreed. Otherwise label it the **strongest hypothesis** and name the capture that would settle it.

**Reply:** the cause in one sentence and its label, the source location, the reduced evidence, how you tested it, artifact paths, and the workflow you suggest for the fix.

---
name: why
description: >-
  Find the recorded reason behind a code choice, rule, or magic number before
  answering "why is this here", "why do we do X", or "when did this change":
  trace commits and PRs, past the newest one. For how the code runs today, use
  how; for third-party behavior, use research.
license: See LICENSE.txt
---

# Why

Adapted from pstack `why`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

Read the commits and PR discussions that introduced and later changed the behavior. Consult other sources if the trail is thin. Cite the authors’ rationale, label inference, and identify gaps in the record.

If the history spans many commits or the first search returns large output, read [Guard the Context Window](../ship-this/references/guard-the-context-window.md) before expanding the search. Keep enough of the original record to check each citation.

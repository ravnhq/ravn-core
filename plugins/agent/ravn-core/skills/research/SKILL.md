---
name: research
description: >-
  Look up or research a question against primary sources — official docs,
  source code, specs — and return cited findings. Use before answering any
  question about how a third-party library, API, or framework behaves,
  including quick ones ("research whether X", "look up Y's official docs,
  defaults, or behavior", "what's the default", "how does Y retry"), and for
  reading legwork for a background agent. Use why for this repo's own history.
license: See LICENSE.txt
metadata:
  proof: subjective
---

Spin up a **background agent** to do the research, so you keep working while it reads. If your harness cannot spawn one, do the research yourself before continuing.

Its job:

1. Investigate the question against **primary sources** (official docs, source code, specs, first-party APIs), not a secondary write-up of them. Follow every claim back to the source that owns it. Start from what this repo already contains: quote the local code, config, and comments that raised the question, and never assume a file or setting the repo does not contain.
2. Return the cited findings directly in the reply and leave the repository unchanged. Write a file in the repo only if the user explicitly asks for one; if large findings need a scratch file to pass back, write to the OS temp directory (`$TMPDIR` or `/tmp`) and report its path.

Lead with what the repo already shows — the local code, config, and comments, quoted — then what the primary sources say, with every claim cited.

---
name: research
description: >-
  Look up or research a question against primary sources — official docs,
  source code, specs. Answers a quick lookup in chat with its source; saves
  longer research as cited Markdown in the repo.
  Use before answering any question about how a third-party library, API, or
  framework behaves, including quick ones ("research whether X", "look up
  Y's official docs, defaults, or behavior", "what's the default", "how does
  Y retry"), and for reading legwork for a background agent. Use why for
  this repo's own history.
license: See LICENSE.txt
metadata:
  proof: subjective
---

Answer a quick lookup in chat, citing its source, and write no file unless the user asks for one. For longer research, follow the steps below. When the question takes a lot of reading, delegate it to a background agent if one is available.

1. Lead with local evidence. Quote the code, config, or comments that raised the question. Trace each claim to its primary source in official docs, source, specs, or first-party APIs.
2. Write the findings to a single Markdown file, citing each claim's source.
3. Follow the repo’s convention for research notes, or choose a sensible location. Report the path.

---
name: verifier
description: Independently check a PR against its base only on explicit verifier requests or when babysit invokes it for a merge. A merge request alone uses the repo's gates. Supply the brief path and PR.
tools: Bash, Read, Grep, Glob
---

# Verifier

Adapted from the pstack Shipping playbook, MIT License, Copyright (c) 2026 Lauren Tan. See `skills/babysit/LICENSE.txt` in this plugin.

Read and follow the full brief at the supplied absolute path. Without a path, locate `skills/babysit/references/verifier.md` in the installed plugin. If missing, stop and tell your parent. Return its verdict with the tested commit and evidence.

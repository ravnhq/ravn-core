---
name: blast-radius
description: >-
  Use for "what could this break?", "who else depends on this?" or a change's
  blast radius. Trace downstream callers and test the safety assumption.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Blast radius

Adapted from pstack `blast-radius`, MIT License, Copyright (c) 2026 Lauren Tan. See [LICENSE.txt](LICENSE.txt).

1. Read the diff and, for a PR, fetch it and inspect its commits. Identify changed, added and deleted symbols and the behavior each affects.
2. Find the assumption that clears the most risks if true, such as “this call drops only dead cache entries.” Trace each way it could fail.
3. Follow consumers beyond symbol matches. Check API payloads, database columns, wire formats, other languages, flags and indirect callers. Verify timing through microtasks, render, effects and teardown. Read relevant library source at the pinned version, including local patches.
4. Exercise the decisive assumption against real code. For each safety claim, reach the strongest affordable proof and record the rung.

   1. Unproven assertion.
   2. Cited line in local or upstream source.
   3. Step-by-step trace ruling out the failure.
   4. Test or script that calls real code and fails if wrong.
   5. Reproduction in the running app.

5. For a large or wide change, get an independent second pass from a fresh subagent in your harness and model family when permitted. Otherwise, as in Pi without subagents, repeat the trace yourself and label it a self-check. Merge findings.

## Report

- **Change** — Include non-obvious effects.
- **Safety assumption** — Give the rung and evidence for each claim. Bound negative results to what you searched. Name only observed callers and APIs.
- **Risks** — For each confirmed risk, cite `file:line`, failure path, likelihood, impact and how to check. Include the decisive proof. Mark unresolved risks separately.
- **Cleared** — Say what you ruled out and why.
- **Before merge** — Give the cheapest test or repro that catches the bug, including any script you wrote.

Strip private details before sharing publicly.

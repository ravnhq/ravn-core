# Ultra research

Start this workflow **only** when the user explicitly requests **Ultra research**. A long deadline, the word "comprehensive", a question about research modes, or a provider flag does not activate it.

Begin directly in Ultra research without running Deep research or drafting an answer first. Apply [Verify and deliver](../SKILL.md#verify-and-deliver) and [Source playbooks](sources.md) throughout. Hosted research reports may enter only as raw leads to verify against primary sources, never as a finished answer. The coordinator owns the run directory, budget, and final delivery. Check [Subagent dispatch and resource limits](#subagent-dispatch-and-resource-limits) before dispatching.

## 1. Lock scope and isolated run directory

Resolve ambiguous subjects before dispatch: overloaded names, unspecified versions or editions, overlapping scopes, implicit time windows, or undefined units and denominators. If interactive and ambiguity materially changes the answer, ask one focused clarifying question; otherwise lock explicit scope assumptions in `brief.md`.

Classify the brief (`Decision`, `Explanatory`, `Investigative`, or hybrid) and create a fresh temp run directory **outside the project** (for example via `mktemp -d`):

```text
brief.md   Neutral original questions, resolved scope/versions, brief type, criteria,
           local repo paths (if repo-grounded), permitted routes, caps, stop limits
best.md    Incumbent verified complete report (the ONLY draft handed across waves)
state.md   Coordinator-only telemetry: wave count, clock/budget, promotion verdicts,
           exhausted routes, pending job IDs
waves/     Disposable per-wave candidates and evaluator audits (never shown to workers)
```

- **Enforce clean-artifact amnesia.** Workers never see `state.md`, `waves/`, peer candidates, rejected drafts, or evaluator prose logs. Only `brief.md` (plus `best.md` and one stateless stretch-target list on Wave 2+) enters a worker's context. Never store secrets or raw transcripts.
- **Tight total source cap** (for example `<= 24` total sources across the whole run): add a neutral URL-indexed `cache/` of verbatim fetched pages so workers can reuse already-fetched raw text by exact URL without seeing peer fetch lists or notes. Otherwise give each worker an independent source allowance.

## 2. Wave 1: parallel uncontaminated discovery

Dispatch at least two fresh workers in parallel with clean, isolated contexts. Run Wave 1 **unhinted from scratch** with no shared conclusions and no peer visibility.

- **Complete artifacts only.** Every worker answers the **entire** `brief.md` and writes one self-contained `candidate.md` with inline primary citations, exact specifics, and explicit limits. Never split one question into partial chapter fragments stitched by a blind coordinator.
- **Diversify starting angles.** Encourage distinct starting angles or evidence classes across parallel workers while keeping full brief coverage. For repo, tool, product, tech, or current-events briefs, pair official/primary records (local code, specs, docs, source, filings, benchmarks) with failure cases, rival explanations, and practitioner evidence (GitHub issues, Reddit, live maintainer posts). Skip social routes for pure specs, statutory, academic, archival, or primary-filing briefs.

Worker brief template:

> Work strictly from `brief.md` and permitted routes. Independently investigate the full question, test plausible rival explanations or failure cases, verify decisive claims against primary originals, and write one complete, self-contained `candidate.md` at `<output-path>` with inline primary citations and explicit limits. Stay within your time, source, and length caps.

## 3. Host-isolated blind evaluation and monotonic promotion

Give a fresh evaluator who did none of the research **only** `brief.md` and the **anonymized** complete candidates (`A`, `B`, …). On Wave 2+, include incumbent `best.md` anonymized alongside the new candidates so every promotion is judged head-to-head.

1. **Brief-first checklist.** Before reading candidates, list the core questions, causal or comparative links, counter-evidence, boundary conditions, and precision standards a complete answer must establish.
2. **Primary-source spot audit.** Re-open decisive cited URLs or local files (and repeat key calculations), verify dates, versions, units, and denominators, trace copied claims to one origin, and flag unsupported leaps, missing specifics, over-hedged vagueness, or bloated repetition (restating the same figures, rules, or tables across multiple sections without adding evidence).
3. **Monotonic promotion.** Pick the single strongest verified complete candidate. On Wave 2+, replace `best.md` **only** when a new candidate strictly improves on incumbent `best.md` in blind comparison **and** preserves its verified decisive facts, relations, citations, and qualifiers without padding length through redundant restatements. If no candidate beats `best.md`, keep `best.md` unchanged.
4. **Stateless stretch targets.** Return two short target lists (3–5 sharp bullets each; zero prose summaries of losing drafts, zero style advice, and never mention candidate labels such as `A` or `B`):
   - **`tight` targets:** specific claims in `best.md` needing primary-source proof or correction, dropped specifics (exact dates, names, versions, units), weak causal links, or under-sourced counter-evidence.
   - **`bold` targets:** omitted angles, rival hypotheses, boundary/failure cases, or untouched primary or practitioner evidence classes missing from `best.md` (phrase leads from losing candidates strictly as open targets to verify independently against primary records).

## 4. Wave 2+: clean-reset climb

While budget and time permit and the [plateau referee](#5-two-gate-plateau-referee-and-delivery) says `CONTINUE`, launch two fresh parallel clean-reset workers with **total amnesia** of prior scratch work, giving each **only** `brief.md`, current `best.md`, and its assigned target list:

- **Slot 1 (`tight` — verification and precision):** audit `best.md` against `tight` targets. Verify or correct weak claims at primary sources, restore dropped specifics and relations, sharpen counter-evidence, edit in place rather than appending duplicate summaries or tables, and write one complete improved `candidate.md` preserving every verified strength of `best.md`.
- **Slot 2 (`bold` — blind spots and structural expansion):** treat `best.md`'s framing as incomplete. Independently investigate `bold` targets (omitted mechanisms, rival hypotheses, counter-examples, untouched primary records), integrate verified breakthroughs directly into the report's structure without restating existing sections, and write one complete `candidate.md` preserving `best.md`'s verified core.

Send `{incumbent best.md, Slot 1, Slot 2}` anonymized to a fresh evaluator under the monotonic promotion rule.

If `tight` fixed verified errors **and** `bold` landed major verified breakthroughs so neither single candidate dominates, either promote the stronger one and pass the remaining gap into the next clean-reset wave, or run one bounded clean synthesis over `{brief.md, Slot 1, Slot 2}` that keeps each fact, rule, and table in one canonical section — and **promote it only if a fresh blind evaluation verifies it beats `best.md`, Slot 1, and Slot 2**. Never ship an unverified merge.

## 5. Two-Gate plateau referee and delivery

Track wall clock, calls, sources, and spend in `state.md`. Count concurrent wall time once, give workers explicit return caps, and reserve capacity for evaluation and delivery.

After each evaluated wave, run the **Two-Gate plateau check** from `brief.md`, wave verdicts, and remaining budget:

1. **Gate 1 (Past initial climb):** Wave 1 and at least one clean-reset climb wave (Wave 2) have completed, **or** remaining time/budget cannot fit another full wave plus evaluation.
2. **Gate 2 (Plateau / diminishing returns):** the last wave produced no macro improvement (no newly promoted `best.md`, phrasing-only edits, repeated source origins, or no feasible remaining check in `brief.md`'s core scope likely to alter the conclusion, fix a material error, or close a substantive gap).

Stop and deliver `best.md` when **both Gate 1 and Gate 2 hold**, when permitted routes are exhausted, or on binding limits or cancellation. For a requested minimum duration, keep running clean-reset climb waves on fresh angles or deeper primary verification until the minimum time or genuine saturation is reached; never pad with repeated searches.

On resume after interruption, read `state.md` and `best.md`, recover any pending hosted jobs ([Hosted research jobs and recovery](deep-research.md#hosted-research-jobs-and-recovery)), and launch the next clean wave from `best.md`.

### Output discipline

- **Single canonical location.** State each decisive figure, date, rule, and table once in its primary section; keep the opening summary high-level and never duplicate tables or raw source lists across sections during refinement waves or merges.
- **Hard caps.** Treat any user-specified word, character, bullet, or structure cap as a hard limit in every wave and evaluation. Cut repetition and filler first; keep decisive findings, exact specifics, explicit relations, qualifiers, and primary citations.
- **Brief-matched structure.** When uncapped, match shape to brief type: recommendation and reversal conditions for `Decision`; causal model and boundary conditions for `Explanatory`; verified timeline, conflicts, and gaps for `Investigative`.

Deliver the verified `best.md` following [Verify and deliver](../SKILL.md#verify-and-deliver), noting unresolved gaps, stopping limits, and any hosted job IDs. For repo-grounded requests expecting a saved Markdown note, copy only the final verified `best.md` to the single repo note path, report that path, and clean up the temporary run directory.

## Subagent dispatch and resource limits

Spawn fresh isolated subagents using your harness's native mechanism (Claude Code `Agent`, Codex `spawn_agent` with `fork_turns: "none"`, Antigravity `invoke_subagent`, OpenCode `subagent`, Cursor `Task`). Keep workers read-only against the project repo and writing only to their assigned candidate file in the temp run directory.

- **One worker slot:** run two fresh Wave 1 passes sequentially → blind evaluate and promote `best.md` → run one clean-reset Wave 2 climb combining top `tight` and `bold` targets → evaluate monotonically against `best.md`.
- **No delegation available (such as Pi or single-agent sessions):** write a complete initial `best.md`, run an explicit brief-first audit listing weak claims and blind spots, run a separate targeted investigation pass on those gaps, and promote changes only where primary sources confirm an improvement. Disclose which independent roles were unavailable.
- **Tight total source cap:** do not fracture a tiny cap (e.g. `<= 24` sources) across four starved workers; allocate generous Wave 1 shares with the neutral URL `cache/` and reserve fresh fetches for one focused Wave 2 climb and evaluator spot-audits.
- **No temp directory outside the project:** keep compact state in session memory (never litter the repo with wave drafts) and disclose limited resumability. Never claim independence, persistence, or verification that did not occur.

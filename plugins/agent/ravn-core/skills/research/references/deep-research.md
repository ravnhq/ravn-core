# Deep research

Use Deep research when the user asks for it, or when interdependent sub-questions, many primary sources, a tool/migration comparison, or a material contradiction require sustained investigation. Keep [Quick lookup](../SKILL.md#choose-the-depth) for a specific fact, known page, or simple comparison. Words like "comprehensive" or a provider outage alone do not warrant escalating.

Briefly state the scope and proceed within user limits. Honor constraints such as "quick answer", "no deep research", "these sources only", or a cap on time, sources, or spend.

## 1. Define the finish line

List the exact questions, target versions or date range, comparison criteria, evidence required for each claim, and the requested output format or length cap.

Track elapsed time, calls, sources, and any spend across all workers and pending jobs against user caps. A maximum is a hard ceiling; reserve enough budget to verify decisive claims and deliver.

## 2. Gather evidence

- **Local first.** For repo-grounded questions, inspect and quote the local source, lockfile, config, or comment that raised the question before looking outside.
- **Primary plus practitioner.** Follow [Route to the primary source](../SKILL.md#route-to-the-primary-source) and [Source playbooks](sources.md). For tool choices, migrations, reliability, pricing/billing gotchas, or fast-moving changes, actively pair official docs/source with GitHub issues and practitioner reports (Reddit, forums, or X when recency matters). Skip social routes for pure specs, statutory, academic, or primary-filing questions.
- **Working state outside the repo.** For long or resumable runs, keep working notes (checked findings, pending job IDs, open gaps) in a temp directory outside the project so the repo workspace stays clean and contains only the single final Markdown note when one is written.

## 3. Verify each claim

Record each decisive claim alongside:
- Original URL (or repo file and line range)
- Supporting or contrary passage
- Exact date or software version
- Epistemic status: `observed` (local code or primary text), `reported` (docs, issue, or practitioner post), or `inferred` (synthesized across sources)

Follow copied or syndicated claims back to one origin. Resolve material contradictions against primary records. If extracted text drops an article's date, verify it via publisher HTML metadata ([Extraction and date verification](sources.md#extraction-and-date-verification)). If verification fails, record the gap explicitly.

## 4. Audit coverage and deliver

Match every original question to a supported answer or an explicit gap. Stop when the evidence answers the questions or no permitted check can close remaining gaps.

If the user requested a minimum duration, keep pursuing useful in-scope checks (deeper primary verification, counter-examples, missed angles) until the window or genuine saturation is reached; report any shortfall if further permitted checks are impossible. Never pad with repeated queries.

Deliver answer-first following [Verify and deliver](../SKILL.md#verify-and-deliver): cite the original passages behind decisive claims (including any counter-evidence that changed the answer), list unresolved contradictions, version mismatches, missing checks, and any limits that cut work short.

## Optional multi-agent Deep research

Use one researcher when it covers the scope cleanly. Delegate only when permitted and at least two substantial questions can be investigated independently. Around a hosted report, assign only named gaps.

- Give every worker the shared brief, comparison criteria, permitted sources and tools, stopping rule, and its share of any budget. User source restrictions bind every worker.
- Before scaling out, inspect one representative worker result and its cited passages. Correct any dropped citations, unsupported leaps, or confusion between failed retrieval and negative findings.
- Collect claim-level evidence including unresolved checks. If a criterion changes mid-run, reassess affected findings. The coordinator verifies decisive passages, reconciles conflicts, counts independent origins (not how many workers agreed), and delivers one unified answer.

## Hosted research jobs and recovery

Hosted or async deep-research services (such as vendor deep-research agents or research APIs) are optional and never required for Deep research.

- **Authorization and privacy.** Require explicit user authorization, confirmed access/budget, and privacy compatibility before starting any billable or hosted research job, and keep private repo code and sensitive data off hosted services unless the user approves. "No hosted jobs" excludes synchronous research/answer services too; "no background jobs" excludes async jobs even if polled in the foreground.
- **Existing run IDs.** When given an existing run ID, inspect and retrieve that run instead of launching a replacement. Follow the host's waiting mechanism rather than writing manual sleep loops.
- **Recover before replacing.** Before replacing a timed-out or failed long-running/billable job:
  1. Inspect the response, request ID, elapsed time, and provider status/logs to distinguish invalid input, client timeout, service deadline, auth failure, rate limit, or quota exhaustion.
  2. Retrieve any partial verified results first. Never assume a local timeout means the remote job stopped.
  3. Attempt at most one bounded recovery within the original constraints; never repeat an unchanged failure, and stop new billable attempts if prior status or cost is unknown unless the user approves the risk of duplicate spend.
  4. Switch to permitted direct research (or another allowed route) only after recovery fails, and report the failure, attempted recovery, replacement, and remaining gap.
- **Treat hosted output as leads.** Read the full report and verify decisive claims against their original primary sources before citing them. Include the job ID or saved report path in delivery.

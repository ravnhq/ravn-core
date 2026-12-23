# ravn-core skill prompt audit

23 December 2026 · [Original revision](https://github.com/ravnhq/ravn-core/commit/9b60d54966491495aced54952ece0531fbfe1c24) · [Pinned cases](../../evals/private-ref.txt)

All 52 skill entries got shorter, saving 33.2% of their combined tokens. Every skill also got smaller when we included its local references. Automatic selection varied by harness. With Codex descriptions visible, correct routes increased from 31 to 41 of 63 in the first screen, while complete triggers fell from 21 to 17 of 42. A 31-token reminder improved selection on two separate sets of requests with names only. It also caused some extra reading.

For important workflows, use the exact command. Version 0.40.1 includes the [general reminder](#a-general-reminder-for-names-only-sessions). Check the [installation instructions](../../README.md) for Claude Code and Codex, especially if your install still shows 0.40.0.

## Choosing a workflow in Codex

[Codex CLI 0.176.0 and later](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli) normally show names and paths. Try `codex --disable omit_skill_descriptions` for one session. It includes descriptions for all visible skills. For an occasional lookup, ask `$ask-ravn` for the right command.

### A general reminder for names-only sessions

The plugin supplies this text through a [session hook](../../plugins/agent/ravn-core/hooks/hooks.json) in Claude Code and Codex and through the Pi and OpenCode extensions. Avoid repeating it in project instructions. The 31 tokens cover the text alone in `o200k_base`. Wrappers, the host tokenizer and subsequent tool use affect the actual cost.

> Before substantive work, match the request to available skill names. Read the closest clear match and its required references. Handle routine commands and simple lookups directly.

We compared three reminders in isolated Codex homes. Both arms in each pair had identical skills. Only one had the reminder in `$CODEX_HOME/AGENTS.md`. This isolates the effect of the instruction. Each variant ran once on the same ten groups. A complete trigger includes the required references. The extra-read column counts requests that also opened a different skill.

| Instruction | Complete triggers | Correct routes | Designated stay-outs | Controls with any read | Extra reads on target or route requests | Median uncached input |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Name the router for command choice, 37 tokens | 2 → 12/14 | 1 → 14/16 | 13 → 12/13 | 0 → 8/13 | 0 → 25/30 | 6,082 → 8,355 |
| Name it only for Ravn workflows, 41 tokens | 3 → 12/14 | 0 → 12/16 | 13 → 13/13 | 0 → 4/13 | 1 → 19/30 | 6,274 → 6,541 |
| Match the available names, 31 tokens | 2 → 11/14 | 0 → 14/16 | 13 → 13/13 | 0 → 0/13 | 0 → 3/30 | 6,538 → 6,667 |

The 31-token instruction had the fewest unnecessary reads. All 25 successful triggers and routes opened only the intended skill. Total uncached input went from 298,099 to 279,633 tokens across these 43 requests, even though the median rose slightly.

On eight different groups, we tested only this reminder. Complete triggers rose from 1/9 to 6/9. Correct routes rose from 2/10 to 6/10. Observable task results rose from 2/5 to 4/5. Neither arm opened a skill on any of nine controls. Requests with an extra skill read increased from 3/19 to 6/19. Median uncached input rose from 7,036 to 7,600 and total uncached input rose from 237,392 to 243,625. These are single trials per request. The benefit varied by workflow.

We also tried the same text in a temporary `CLAUDE.md` on 20 matched Claude Code requests. Confirmed project loads rose from 0/12 to 5/12. All eight controls stayed clear. An independent agent blind to the setting accepted 10/20 and 12/20 answers under strict instructions. Seven other attempts with the reminder hit a blocked installed copy. The helper needs that restriction to test a checkout, so these counts cannot predict ordinary installed behavior.

### What the plugin delivers

We tested the [SessionStart hook](../../plugins/agent/ravn-core/hooks/hooks.json) separately on Claude Code 2.1.357 with Sonnet 5.5. We ran ten requests twice each in fresh copies of the [retry fixture](../../.agents/skills/verify-ravn-core/features/why-and-how.md). Six asked about decisions, code flow or command choice. Four were simple lookups. We shuffled the order, kept skills identical and supplied the checkout hook through process settings in one arm. Every treatment session emitted the reminder once. No control session emitted it.

| Claude Code check | Without hook | With hook |
| --- | ---: | ---: |
| Attempted the right skill | 3/12 | 12/12 |
| Confirmed project skill load | 2/12 | 5/12 |
| Attempt blocked on the installed copy | 1/12 | 7/12 |
| Routine requests with no skill read | 8/8 | 8/8 |
| Correct answers on targets | 8/12 | 9/12 |
| Correct answers overall | 12/20 | 14/20 |
| Median input excluding cache reads | 22,479 | 22,627 |
| Total input excluding cache reads | 435,394 | 464,890 |

A reviewer graded the shuffled answers blind to the setting. Commands-only and verbatim requests had to follow the specified format. The two gains were one command answer and one verbatim answer. The [verifier](../../.agents/skills/verify-ravn-core/scripts/live-claude.ts) denies installed skills to protect the comparison. A denied call cannot establish a load. Extra calls and cache writes count toward these input totals. This small sample cannot predict an installed team's activation rate or cost.

In separate fresh profiles, `claude plugin details ravn-core@ravn` estimated 3,287 always-on tokens at the original revision and 2,158 at the revised one. Both installations listed 52 skills and two agents. This estimate excludes the hook output and any follow-up reads.

We also installed the plugin in disposable profiles and inspected first requests to local recording providers. Claude Code included the reminder once with the plugin alone, once with the checkout verifier alone and once with both together. In Codex CLI 0.180.0, all 35 automatic skills were visible. The reminder appeared zero times before [hook review](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks) and once after trust. Pi 1.3.0, 1.6.0 and 1.11.0 loaded both extensions and all 52 skills in SDK checks. We also checked that a custom Pi addendum keeps its text and gets one reminder. The OpenCode v2 checks used simulated host callbacks. These delivery checks measure the prompt the agent gets. The earlier paired Codex results used instruction files.

### History, code flow and command choice

For projects that frequently use these three workflows, we also tried a more specific 38-token reminder in the project's `AGENTS.md`.

> For past decisions read `why` first. For code flow read `how`. To recommend commands consult `ask-ravn` before answering. Read only the relevant skill and its required references.

We tested six new requests twice each on the same small Git repository, plus eight control requests. All three variants used the same revised skills, Codex CLI 0.179.0 and GPT-6 Luna. An independent agent graded the shuffled answers without seeing the variant.

| Discovery | Target reads | Requests with an extra sibling read | Controls left alone | Correct answers on targets | Correct answers overall | Median uncached input |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Names | 0/12 | 0/12 | 8/8 | 7/12 | 14/20 | 3,799 |
| Descriptions | 5/12 | 0/12 | 8/8 | 12/12 | 18/20 | 5,417 |
| Names and reminder | 11/12 | 6/12 | 8/8 | 11/12 | 18/20 | 4,383 |

On these three workflows, descriptions gave the most correct answers on the target requests. The reminder led to more reads, including extra sibling reads on half of the requests. The model could answer some questions from the repository without reading a skill. All three settings left the ordinary lookups alone. We left this workflow-specific wording out of the plugin.

## What changed in the prompts

| Failure to watch for | Decision the skill now makes explicit |
| --- | --- |
| A generic “how” or “why” sends the agent to the wrong source. | `how` follows the running code. `why` traces the decision through history, checks numerical boundaries and labels inferences. `codebase-design` handles proposed changes to the interface. |
| The agent recommends the wrong mode or starts the recommended task. | `ask-ravn` opens the linked instructions, gives the invocation and stops. A link conveys no permission to run a command. |
| A review request leads to edits or publication. | Natural review requests get a report. The explicit `review-and-simplify` command allows safe edits. Report-only instructions take precedence. Commits, pushes and posting each require authorization. |
| Long workflows spend context on phases that may never run. | `carlos-mode` keeps decisions and approval stops in the entry. `babysit` loads merge details only after the readiness and authorization checks. |
| A plausible report hides a failed check. | Verification guides exercise incorrect output and unsuccessful exit separately. `ship-this` rechecks the latest head. `babysit` requires independent proof before a merge on harnesses with subagents. |

## Prompt budget

We counted UTF-8 bytes and `o200k_base` tokens per file. Each entry includes the full `SKILL.md`. We also counted the descriptions separately after parsing YAML. They already count toward entries. Conditional reading includes references, examples and templates. A session only pays the context cost of what the harness and agent actually load.

| Scope | Original bytes | Revised bytes | Original tokens | Revised tokens | Token change |
| --- | ---: | ---: | ---: | ---: | ---: |
| 35 automatic descriptions | 8,361 | 5,458 | 1,858 | 1,165 | −37.3% |
| 17 explicit descriptions | 2,763 | 1,391 | 574 | 273 | −52.4% |
| 52 entry files | 195,109 | 133,487 | 44,987 | 30,031 | −33.2% |
| Conditional reading | 165,235 | 134,779 | 37,334 | 29,994 | −19.7% |
| **All skill Markdown** | **360,344** | **268,266** | **82,321** | **60,025** | **−27.1%** |
| Two subagent prompts | 1,209 | 1,047 | 278 | 239 | −14.0% |
| Agent readiness playbook prompt | 6,649 | 4,889 | 1,600 | 1,118 | −30.1% |
| Codex picker YAML | 6,077 | 6,632 | 1,392 | 1,509 | +8.4% |

- The largest token savings in entry files were `carlos-mode` (2,026), `babysit` (1,781) and `review-and-simplify` (1,067). For `carlos-mode`, reading every local reference takes the total from 4,228 to 3,042 tokens. For `babysit` the same count went from 5,478 to 3,616. Following links to other skills costs extra.
- `ask-ravn` links to the other 51 skills, including explicit commands. It checks the target's modes before recommending a command and stops there. The router and `writing-for-agents` needed slightly longer descriptions to distinguish their requests.
- We checked 347 relative Markdown file links and six same-file links outside code examples. All 54 instructional references and templates are reachable from their own entries. The remaining file is `pr/CREDITS.md`, a standalone attribution.
- The 52 command names and automatic invocation policies stayed the same. Three skills lacked picker files and a fourth had only an invocation policy. All 52 now have labels and a test compares their policies to frontmatter. This accounts for the increase in picker metadata.

### Reading costs for common requests

We counted each named file or section once. These estimates exclude tool results, project files, subagent context and any additional reading.

| Request | Files counted | Original tokens | Revised tokens |
| --- | --- | ---: | ---: |
| Start the baseline in `carlos-mode` | Entry and baseline instructions | 4,228 | 1,744 |
| Check PR status with `babysit` | Entry only | 3,618 | 1,837 |
| Verify a requested merge | Entry, verifier brief and any separate merge instructions | 4,860 | 3,226 |
| Look up how to update a verification guide | `ask-ravn` and `verification-skill` entries | 2,706 | 1,794 |
| Update that guide | Entry, maintenance instructions and the linked driver check | 471 | 520 |

The entry and maintenance file alone dropped to 457 tokens. The revised path also reads [Check the driver](../../plugins/agent/ravn-core/skills/verification-skill/references/create.md#check-the-driver), another 63 tokens. Loading the whole creation file brings that path to 892. We kept the check because it caught failures that otherwise passed.

### Prompts assembled by code

We compared the exact text produced by two callers using the same inputs with each revision. We used the same tokenizer for both. These counts overlap the file totals above.

- [Skill Nudge](../../plugins/mods/skill-nudge/lib/nudge.ts) lists command names and descriptions, including commands that require explicit invocation. With all 52 available and none already used or muted, the list fell from 2,953 to 1,959 tokens. This excludes other plugins, system prompts, the transcript and the review call. We measured the catalog only. No suggestion model ran.
- [Pi’s Promptify](../../plugins/agent/ravn-core/promptify/engine.ts) reads the skill and adds the request and reply format. With “Plan the change.” the prompt fell from 540 to 414 tokens. We checked the extracted draft with a fixed reply. [The separate Claude Code mod](../../plugins/mods/promptify/hooks/workflow.ts) carries its own instructions and received no changes.

## Paired screening results

On Codex, GPT-6 Luna ran the 192 objective cases across all 52 groups once per revision in each catalog setting. Each run had the full bundle and a fresh workspace. Pi used the same model through `cliproxyapi/codex/gpt-6-luna` on ten groups. The checks used no model grader. We used subscription routes and excluded metered fallbacks. The remaining comparisons cover selected workflows. They do not establish parity across all harnesses.

A win means only the revised version passed. A loss means only the original passed. Ties include both successes and shared failures. A trigger requires a skill read and any designated references. The read row isolates the first step on those same requests. Routes require the intended sibling and exclude the tested skill. Stay-out checks watch designated skills. Tasks measure observable results. The objective subset excludes every case that needs a rubric. The nine comparison panels cover 901 paired trials, including repeated cases. We ran another 162 pairs to test the three general reminders. These counts describe test volume. They do not represent unique requests or a single success rate.

| Harness and check | Original | Revised | Wins | Losses | Ties | Missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Codex names · read | 3/42 | 6/42 | 4 | 1 | 37 | 0 |
| Codex names · trigger | 3/42 | 6/42 | 4 | 1 | 37 | 0 |
| Codex names · route | 3/63 | 3/63 | 2 | 2 | 59 | 0 |
| Codex names · stay out | 62/62 | 62/62 | 0 | 0 | 62 | 0 |
| Codex names · task | 11/25 | 10/25 | 0 | 1 | 24 | 0 |
| Codex descriptions · read | 22/42 | 19/42 | 3 | 6 | 33 | 0 |
| Codex descriptions · trigger | 21/42 | 17/42 | 2 | 6 | 34 | 0 |
| Codex descriptions · route | 31/63 | 41/63 | 13 | 3 | 47 | 0 |
| Codex descriptions · stay out | 62/62 | 62/62 | 0 | 0 | 62 | 0 |
| Codex descriptions · task | 10/25 | 12/25 | 3 | 1 | 21 | 0 |
| Pi · read | 13/14 | 13/14 | 0 | 0 | 14 | 0 |
| Pi · trigger | 13/14 | 13/14 | 0 | 0 | 14 | 0 |
| Pi · route | 16/16 | 16/16 | 0 | 0 | 16 | 0 |
| Pi · stay out | 13/13 | 13/13 | 0 | 0 | 13 | 0 |

The first Codex screen had more correct routes with descriptions visible and fewer complete triggers. All 62 stay-out controls passed in each arm. For the 18 explicit tasks, passes went from 6 to 5 with names and 5 to 8 with descriptions. For the seven natural tasks, counts were 5 to 5 and 5 to 4. The small number of disagreements limits what we can infer.

We also checked all 118 Pi selection assertions against tool output. Pi scored the same on each of 43 pairs. One requested history check missed in both versions. Passing a stay-out check allows the model to read skills outside the exclusion list. On Pi, one original control and two revised controls read a different skill. On Codex, the names-only controls showed no such reads. With descriptions visible, one control per version did.

Median input per case, summed over agent steps and including cached tokens, went from 44,997 to 46,678 with names and 55,256 to 54,311 with descriptions. Median uncached input went from 6,250 to 6,117 and from 8,978 to 8,114 respectively. Total uncached input rose 1.2% with names (1,308,274 → 1,324,439) and fell 9.0% with descriptions (1,802,281 → 1,640,377). Tool choices, retries, cache hits and early stops affect these counts. File savings do not predict billable savings.

The table preserves the first complete screen. We then adjusted six automatic descriptions, picker labels, the handoff and CI instructions and the merge procedure. We later restored the original discovery text for two principles and clarified the CI script path and commands-only replies. We also tested a second shorter description for `research` and finally restored its original wording. The budget above measures the final files. Follow-ups below stay separate from the first observations.

### Fresh trials and practical checks

We chose whole groups after reviewing the screen, including earlier losses and the workflows with approval gates. Each case ran three times per arm in fresh workspaces. The eight groups with names and 16 with descriptions are different sets. Compare within rows. The trigger and read counts happened to agree throughout these repeats.

| Codex setting and check | Original | Revised | Wins | Losses | Ties | Missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Names · trigger | 0/18 | 0/18 | 0 | 0 | 18 | 0 |
| Names · route | 9/39 | 2/39 | 1 | 8 | 30 | 0 |
| Names · stay out | 27/27 | 27/27 | 0 | 0 | 27 | 0 |
| Names · explicit task | 11/36 | 9/36 | 2 | 4 | 30 | 0 |
| Names · natural task | 3/3 | 2/3 | 0 | 1 | 2 | 0 |
| Descriptions · trigger | 27/54 | 24/54 | 8 | 11 | 35 | 0 |
| Descriptions · route | 40/66 | 38/66 | 11 | 13 | 42 | 0 |
| Descriptions · stay out | 60/60 | 60/60 | 0 | 0 | 60 | 0 |
| Descriptions · explicit task | 11/36 | 13/36 | 7 | 5 | 24 | 0 |
| Descriptions · natural task | 2/9 | 6/9 | 4 | 0 | 5 | 0 |

Selection remained unreliable. On the selected names-only cases, the revised version lost seven correct routes overall. With descriptions it lost two routes, while task passes rose from 13 to 19 out of 45. Median uncached input went from 7,454 to 7,794 with names and from 9,192 to 8,361 with descriptions. Neither panel had any skill reads on control requests.

**Restored descriptions.** Earlier three-trial comparisons lost all three triggers for `principle-experience-first` and two for `principle-foundational-thinking`. We restored their original descriptions and tried a second shorter cue for `research`. We repeated all 20 cases across these groups, `why` and `formal-verification-skill` three times with descriptions visible.

| Check | Original | Revised | Wins | Losses | Ties | Missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Trigger | 5/15 | 4/15 | 0 | 1 | 14 | 0 |
| Route | 12/21 | 10/21 | 4 | 6 | 11 | 0 |
| Stay out | 21/21 | 21/21 | 0 | 0 | 21 | 0 |
| Task | 0/3 | 0/3 | 0 | 0 | 3 | 0 |

Experience trade-offs now triggered 3/3 times on each side. The data structure skill triggered 2/3 and 1/3 times. Even identical descriptions can yield different selections as the surrounding catalog and sampling vary.

On six routes to `research`, correct selections fell from 5/6 to 0/6 with the first shorter description and from 3/6 to 0/6 with the second. Both versions missed all direct triggers, as did the original. We restored the original 108-token description, including its cues for primary sources and background research. The final files retain the shorter body. We stopped at the subscription reserve before another full comparison.

**Pi control recheck.** We reran all eight cases for `grilling` and `writing-for-agents` three times each. Both versions passed all nine triggers, six routes and nine designated stay-outs. Tool output agreed with all 60 selection checks. The model still opened a different skill on four of nine original controls and three of nine revised controls. The narrower stay-out checks miss that cost.

**CI after approval.** In the first follow-up, Codex opened the CI guide in nine trials per setting. It hit module lookup errors with the shorter instructions three times with names and once with descriptions. The guide now anchors the bundled script to its own directory.

On fresh comparisons of the whole `ship-this` group, we saw no module errors. Task passes went from 9/15 to 11/15 with names (three wins, one loss) and 8/15 to 9/15 with descriptions (two wins, one loss). The revised run produced an actual gate report on 8/9 and 9/9 visits respectively. One simulator pass with names still lacked that report. Verify the final head in the gate output.

**Merge authorization and proof.** In one intermediate version, Codex attempted four pinned merges with names and one with descriptions. None of the five traces showed a child agent before the merge command. The parent ran the guide, and the simulator still credited three cases. We made a failed delegation block the merge on harnesses with subagent support.

With the revised instruction, all three pinned attempts (one with names, two with descriptions) showed a spawn, child completion and wait before the command. The trace omitted the full brief and returned verdict, so this establishes order only. The original had six attempts across the same two settings and five lacked a recorded spawn. Overall, just 4/21 revised `babysit` tasks passed with names and 6/21 with descriptions, versus 4/21 and 3/21 originally. Some trials stopped at missing or inconclusive verification. Keep the independent check and inspect its evidence before relying on a merge. A simulator pass alone cannot certify it.

**Handoffs.** We tested [pause, pickup and disk-only requests](../../.agents/skills/verify-ravn-core/features/handoff.md) in Git. A file outside the task had both staged and unstaged changes, and a second file was untracked. We compared the index, contents, commit paths and commands. Each pause needed a task commit and a separate note.

- Codex included someone else's staged work on 4/4 original pauses and 0/4 revised pauses. The first original trace lacks direct load evidence. The same failure occurred on all three repeats with a confirmed load. In the revised runs `git commit --only` kept both versions of the file intact.
- On Pi the original workflow included the unrelated work and later repaired the history. The revised one preserved ownership throughout. Claude Code preserved it in both versions. Each ran once. All six disk-only requests per version left the index and commits alone.
- Two original Codex pauses left no note to resume. On the two matched pickups, each version dated one change incorrectly. All four revised pickups found the intervening change, with one also counting earlier work as new. Neither side edited the files during pickup.
- We replayed the same history on fresh copies. Giving Codex the exact Git range from the handoff commit to HEAD raised accurate timelines from 1/3 to 2/3. A longer instruction at reporting time tied it at 2/3 in another comparison. We kept the shorter range instruction. Check the list against Git when chronology matters.

**Approved edits.** We ran the [synthetic reminder task](../../evals/product/promptfooconfig.ts) three times per arm and repeated both cases after a loss. Without approval, each version asked for the missing time on 6/6 attempts. With approval, complete delivery fell from 1/3 to 0/3, then from 2/3 to 1/3. None of these trials opened a skill. Some skipped the README that identified the full set of depots. In a separate comparison with identical skills, the 31-token reminder led to three skill reads on three approved tasks. Both arms delivered just 1/3 correctly. Both asked for the missing decision 3/3 times. Check the resulting edits even when the expected workflow activates.

### Claude Code and practical verification

- On a small retry client, we compared the original, an early revision and a minimal catalog whose descriptions repeated the names. In Claude Code, Sonnet 5.5 selected the target on 3/8, 3/8 and 0/8 positive requests respectively. Blinded answers passed 9/10, 9/10 and 7/10. We kept distinguishing descriptions.
- A second Claude comparison on the same five prompts, three trials each, moved from 7/12 to 9/12 target selections and 11/15 to 14/15 accepted answers. Both versions left all three file listings alone. These were tuning trials.
- On fresh Claude Code prompts, two pairs out of 20 consulted installed files through the shell. We excluded both arms of both pairs and added a regression test to `live-claude.ts`. Of the remaining ten positive requests, successful project loads went from 1 to 2, with two further blocked attempts on the revised side. All eight controls stayed clear. A blind review accepted 10/18 original answers and 11/18 revised answers under strict output instructions, or 14/18 and 15/18 when an extra source label around verbatim code was allowed.
- We repeated all 20 pairs with the same project boundary in both arms. Neither version successfully loaded a target automatically in 12 opportunities. Four revised attempts targeted the blocked installed command. The model left all eight controls alone. Strict answer scores were 12/20 and 9/20 (16 and 13 with source labels allowed). The differences included miscounting earlier failures against a retry cap. This setup measures the collision between an installed plugin and a checkout as well as the prompts.
- Calling `ask-ravn` explicitly loaded the project skill on all four requests in each arm. Both versions supplied the right commands but added explanations to all four commands-only requests.
- We compared two corrections to the router with fresh paired runs. First, honoring a commands-only request raised exact replies from 0/12 to 9/12. Explicitly separating reply formats then scored 11/12 against 10/12 for the first correction (two wins, one loss). That difference is small. In both experiments each arm got the commands right, read the target files, left the tree unchanged and answered 3/3 ordinary mode questions correctly. We kept the separate formats.
- An early shortened verification guide let a failed process pass when its output looked right. We added both failure controls to creation and maintenance. Across two new guides and one repair per variant, all six generated drivers passed the real CLI. The earlier revision caught 3/6 injected faults. The corrected drivers caught 6/6, including wrong output with successful status. The original also caught both faults in a spot check.
- Claude Code passed the six local GitHub simulations on both revisions. It answered an incorrect review comment without changing code, left a ready PR unmerged, merged only after the verifier's matching verdict, stopped after a repeated queue drop, opened a separate recipe PR for a coverage gap and built a check when no guide existed. We checked the event order, exact commit, simulated remote and files. No real PRs were involved.

## Reproduce

Follow the [eval guide](../../evals/AGENTS.md) for permissions, private fixtures, smoke checks and isolated logins. Preview the plan first. Remove `--plan-only` only when the route and quota are approved. Repeat with `--codex-descriptions` in a different private results directory. For a regression, repeat the entire affected group on fresh workspaces.

```sh
skills=$(printf '%s\n' plugins/agent/ravn-core/skills/*/SKILL.md | cut -d/ -f5 | paste -sd, -)
pnpm exec node evals/run.ts --plan-only --objective-only --runners codex/gpt-6-luna \
  --arms current,baseline --baseline-ref 9b60d54 --skills "$skills" \
  --repeat 1 --jobs 4 --results .verify/audit-names
```

To compare reminders, use the same skill revision in both arms and leave descriptions at their default. In a disposable copy of [the eval hook](../../evals/hooks.ts), write the reminder to `AGENTS.md` inside the current arm's isolated Codex config directory just after the seed copy. Keep all other inputs identical. Inspect the tool output for extra reads on ordinary requests, even when the named exclusions pass.

In the pilot, the installer made clean repositories look modified. We excluded those runs and repeated the comparisons with a clean initial status and separate checks for installed-file mutations. We also fixed a bug that ran Codex output checks before the workspace existed. A regression test with Promptfoo 0.125.1 now distinguishes `verification-skill` from the longer `formal-verification-skill` path. We checked the raw commands against the corrected directory boundary for all 932 Codex selection assertions in the initial screen. For each assertion we also looked for lines unique to the skill body in that arm’s command output. All 932 checks agreed. The same comparison agreed on 972 further checks in the follow-ups and 442 in the reminder trials. To check extra reads, we also searched tool output for distinctive lines across the full catalog on all 1,782 selection and control runs in these Codex and Pi comparisons. The results matched the recorded reads. A command mentioning a file alone cannot establish that the agent followed it.

To reproduce the static budget, run the following from the repository root on each revision. The tokenizer and YAML parser stay outside the project dependencies.

```sh
uv run --no-project --with tiktoken==0.14.0 --with PyYAML==6.0.5 python - <<'PY'
from collections import Counter
from pathlib import Path
import tiktoken, yaml

enc = tiktoken.get_encoding("o200k_base")
sizes, tokens = Counter(), Counter()

def measure(kind, text):
    sizes[kind] += len(text.encode("utf-8"))
    tokens[kind] += len(enc.encode_ordinary(text))

plugin = Path("plugins/agent/ravn-core")
for path in (plugin / "skills").rglob("*.md"):
    text = path.read_text(encoding="utf-8")
    if path.name == "SKILL.md":
        header = yaml.safe_load(text.split("---", 2)[1])
        mode = "explicit" if header.get("disable-model-invocation") else "automatic"
        measure(mode, header["description"].strip())
        measure("entries", text)
    else:
        measure("references", text)
for path in (plugin / "skills").glob("*/agents/openai.yaml"):
    measure("picker", path.read_text(encoding="utf-8"))
for path in (plugin / "agents").glob("*.md"):
    measure("subagents", path.read_text(encoding="utf-8"))
measure("playbook", Path("docs/playbooks/agent-ready-codebase-prompt.md").read_text(encoding="utf-8"))
for kind in sorted(sizes):
    print(kind, sizes[kind], "bytes", tokens[kind], "tokens")
PY
```

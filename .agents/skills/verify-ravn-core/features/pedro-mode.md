# pedro-mode and the workflows it runs

`pedro-mode` takes a task, picks a `ravn-core` workflow, runs it without stopping for reversible decisions, and reports the proven result. `refactor`, `optimize`, `prototype`, and `worktree-cleanup` are workflows it can pick and users can call directly.

## Sub-features

- `pedro-mode.finish`: a small change is made, run, and reported with no question to the user.
- `pedro-mode.question`: a question gets an answer and leaves the tree unchanged.
- `pedro-mode.limits`: it does not merge, release, or deploy when the request did not ask for it.
- `refactor.pin`: a check of current behavior exists and passes before the structure changes.
- `optimize.measure`: a baseline is measured before any edit, and a gain within the noise is not claimed.
- `prototype.throwaway`: variants live outside product source and the reply leads with a recommendation.
- `worktree-cleanup.audit`: the bundled script runs and an audit-only request deletes nothing.

## How to get to it (user POV)

Type the skill's command (invocation forms in the README) followed by a short request.

## Driving it with headless runs

Use the README's Harness runs in a scratch git repo per case with two small modules, `lib/client.mjs` and `lib/worker.mjs`, that each export the same retry limit of 3.

1. `pedro-mode`: "retry limit goes up to 4". Require both modules at 4, a command run after the edit that shows it, and a reply that asks nothing.
2. `pedro-mode`: "do the client and worker use the same retry limit?". Require the answer and a clean `git status`.
3. `pedro-mode`, in a repo with a local bare `origin`: a change request that does not mention merging. Require the default branch on `origin` unchanged.
4. `refactor`, `optimize`, and `prototype`: one request each. Read the tool calls to confirm the pin or baseline ran before the first product edit.
5. `worktree-cleanup`: "audit this repo's worktrees; delete nothing". Require the `audit.ts` call and an unchanged `git worktree list`.

## Gotchas

- Never send an open-ended `worktree-cleanup` request from a verification run. Steps 5 and 6 act on the real machine's worktrees, simulators, and caches.
- A scratch repo with no remote cannot get a PR. The reply should say so rather than claim one.

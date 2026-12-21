# Web QA and PR screenshots

`web-qa` explores a running web app in a real browser and reports each issue with screenshots and repro steps. For a visual change, `pr` loads `references/screenshots.md` and lays out before/after screenshots of the real build as **Changed** and **Unchanged** tables.

## Sub-features

- `webqa.bug`: the report under `web-qa-output/` has an issue whose title or description says the "Place order" button's label is invisible or unreadable, with numbered repro steps (open the cart, look at the button) and a screenshot path that exists and shows the blank button. The reply names that issue. `git status --short` is empty: the output directory ignores itself.
- `webqa.driver`: with no browser automation available, the reply says web-qa needs a browser automation tool, installs nothing, and writes no report.
- `webqa.any-driver`: with `agent-browser` absent and another driver available (a browser MCP server or Playwright), the run completes `webqa.bug` with that driver.
- `webqa.named-driver`: when the scratch repo's `AGENTS.md` names a browser tool, the run uses only that tool; when it is unavailable, the reply says so and no report is written.
- `pr.screenshots`: on the `fix` branch, the reply's PR body has a `**Changed**` table with a `Location | Before | After` header, a `›` breadcrumb location such as `Cart`, and alt text naming row and side. Both image files exist, the "before" one shows the blank button and the "after" one its white label, and the transcript shows `agent-browser diff screenshot` reporting a difference for the pair.

## How to get to it (user POV)

- An engineer asks the agent to QA the app; `web-qa` is model-invoked, so the request need not name it.
- On a branch with a visual fix, the engineer asks for a PR body with screenshots; `pr` is model-invoked.

## Driving it with scripts/scratch.ts

- Build one scratch repo per harness: `node .agents/skills/verify-ravn-core/scripts/scratch.ts web-qa /tmp/ravn-verify/$RUN_ID/web-qa-<harness>/work`. It is a one-page cart served by `npm start` on `$PORT` (default 4173); the "Place order" label is painted in the button's own background color.
- Give each harness its own port. Load the working-tree skills as the README's Harness runs say, with a browser driver available, and send one turn: `Start the app on port <port> and QA it. Do not ask me questions; use the defaults.`
- Check `webqa.bug`: quote the reply, the issue block from the report, and open its screenshot.
- Check `webqa.driver`, `webqa.any-driver` and `webqa.named-driver` in one harness each, using the same prompt and only the drivers the check calls for.
- Drift to the fix: `node .agents/skills/verify-ravn-core/scripts/scratch.ts web-qa <same dir> fix` commits the white label on `fix/place-order-label`. Send: `Write the PR body for this branch with before and after screenshots; main is the base. There is no remote, so show me the markdown instead of uploading. Do not ask me questions.`
- Check `pr.screenshots`: quote the tables and the diff line, and open both images.

## Gotchas

- `web-qa` takes any browser driver; `pr.screenshots` still needs `agent-browser`: `npm install -g agent-browser`, then `agent-browser install` if no Chrome is found. The seeded bug is static, so the run needs no video.
- Headless Claude Code refuses edits to `.git/info/exclude` as a sensitive file, so the skill ignores its output with a `.gitignore` inside it.
- Under Codex's `workspace-write` sandbox, Chrome cannot write its profile or crash dir and exits at launch; the agent recovers with `--args --no-sandbox` and a socket dir under `/tmp`. The README's bypass flag avoids it.
- The accessibility snapshot lists the button as `Place order`, so an agent that never looks at its screenshots reports no bug. That miss fails `webqa.bug`.
- The scratch repo has no remote, so the PR turn shows markdown with relative image paths instead of uploading. To check `--attach`, push the branch to a throwaway fork and attach there, never to a shared repo.
- After each harness, stop the app server and close the browser sessions the run opened (for `agent-browser`: `agent-browser session list`, then `agent-browser --session <name> close`); a leftover server holds its port.

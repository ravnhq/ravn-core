---
name: web-qa
description: "Explore a running web app like a user and report each bug with screenshots and repro steps. Use to QA, dogfood, or bug-hunt a web app, page, or flow."
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Web QA

Explore a running web app the way a user does, and report every issue with the evidence someone needs to replay it.

Only the target is required: a URL, or the app in this repo. Unless the user says otherwise, the whole app is in scope, the session is named after the host (`localhost-4173`), and evidence goes to `web-qa-output/` at the repo root. Start right away with these defaults; ask the user only for a sign-in you have no credentials for.

## 1. Set up

1. Pick the driver: any browser automation you already have that can open a page, act on it, and save a screenshot you can look at. Take the first that fits:
   - The tool the user or the repo's instructions name. If it is unavailable, say so and stop; do not substitute another.
   - A browser tool in this session, such as a browser MCP server or one built into the harness.
   - An installed CLI or library, such as `agent-browser` or the repo's own Playwright.

   Read the driver's own help or tool descriptions for its commands. If nothing fits, stop here, say that web-qa needs a browser automation tool, and offer `agent-browser` or Playwright as examples. Installing one, a one-off package download included, is the user's call.
2. Reach the app. When the repo has a `verify-<app>` skill, launch, seed, and sign in through it, and take the feature list from its map. Otherwise use the repo's documented start command. Sign in only with credentials the user gave or the repo seeds; ask the user for a one-time code.
3. Create `<out>/screenshots` and `<out>/videos`, write a `.gitignore` holding `*` in `<out>` so git leaves the evidence out, copy [the report template](assets/report-template.md) to `<out>/report.md`, fill in its header, and open the URL in a session or tab of your own, leaving the user's tabs alone.

Begin exploration once the first page renders. If launch is blocked, report the attempted route and the observed failure.

## 2. Explore and document

Read [the issue taxonomy](references/issue-taxonomy.md) first: it sets the severities and what to look for.

Work through the app as a user: each top-level section from the main navigation, then the controls, forms, dialogs, and end-to-end flows inside it, with empty, error, and boundary inputs. On each page, take a screenshot, list the interactive elements (an accessibility snapshot, where the driver has one), and read the console messages and page errors. Look at every screenshot you take: an invisible label, clipped text, or an overlap shows only in the pixels, while the snapshot still lists the element. When the driver cannot provide one of these, say so once in the report's summary and carry on. Judge the app by what the browser shows, never by its source.

When something looks wrong, reproduce it once more, then document it before you explore further, appending it to the report as the next `ISSUE-NNN`:

- **Static**, visible on load (a typo, clipped or invisible text, a misaligned element, a console error on load): one screenshot that shows the problem, and `N/A` for the repro video.
- **Interactive**, needing actions (a dead control, a wrong state, an error on submit): a screenshot after each step and one of the broken state. When the driver can record video, also record the repro to `<out>/videos/` at human pace, typing key by key and pausing about a second between actions; otherwise write "no video:" with the reason.

Each issue gets numbered repro steps, each step pointing at its screenshot, and says what was expected and what happened. When the app shows real people's data, redact each capture by [the PR screenshot rules](../pr/references/screenshots.md#3-redact-and-audit).

Cover every section in scope. On a large app, stop after 5 to 10 fully evidenced issues and identify any sections left unexplored.

## 3. Wrap up

1. Make the summary counts match the `### ISSUE-` blocks.
2. Close the browser session or tabs you opened, and stop any app process you started.
3. Reply with the report path, the counts by severity, and each issue's title, severity, and screenshot path.

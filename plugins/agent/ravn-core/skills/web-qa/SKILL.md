---
name: web-qa
description: QA or dogfood a running web app, page or flow in a browser. Report bugs with screenshots and repro steps.
license: See LICENSE.txt
metadata:
  proof: subjective
---

# Web QA

Start with the supplied URL or repo app. Default to the whole app, a session named for the host (`localhost-4173`) and `<out>` at `web-qa-output/` in the repo root. Use a fresh subdirectory if a previous report exists.

## 1. Set up

1. Choose a driver that opens pages, interacts and saves viewable screenshots. Use only the driver named by the user or repo. If none is specified, prefer a session browser tool, then an installed CLI or library. If no eligible driver works, stop before writing a report. Explain which browser tool is required or suggest `agent-browser` or Playwright. Installation, including one-off downloads, requires user approval.
2. Read the driver's help. Open your own tab or session. Never record sign-in or secret entry. Use the repo's `verify-<app>` skill for launch, seed, sign-in and feature map when present. Otherwise follow the documented start command. Use only user-provided or seeded credentials. Ask the user to complete missing sign-in or enter one-time codes. If launch fails, report the attempted route and observed failure.
3. Once the first page renders, create `<out>/screenshots` and `<out>/videos`. Ignore evidence with `*` in `<out>/.gitignore`. Copy the [template](assets/report-template.md) to `<out>/report.md` and fill its header. [Redact private data before capture](../pr/references/screenshots.md#3-redact-and-audit) and keep secrets out of report URLs.

## 2. Explore and document

Read the [issue taxonomy](references/issue-taxonomy.md). Apply its checklist to each section in scope, including dialogs, forms, boundary inputs and complete user journeys. Use disposable data for actions with side effects. Judge behavior in the browser, never from source.

**Take a screenshot on every page and visually inspect every capture.** A label in the accessibility tree may be invisible on screen. List interactive elements, using an accessibility snapshot if available. Check console and page errors. Note unsupported checks once in the summary and continue.

Reproduce each issue once more, then append the next `ISSUE-NNN` before moving on. Include expected and actual results and numbered steps linked to relative screenshots.

- **Visible on load** (including console errors) needs one screenshot showing the problem. Set repro video to `N/A`.
- **Interactive** issues need a screenshot after each step and one of the failure. Record video under `<out>/videos/` only if supported and private data stays hidden throughout, including page transitions. Type synthetic inputs key by key and pause about a second between actions. If recording is unavailable or unsafe, write `no video:` and the reason.

On large apps stop after 5 to 10 fully evidenced issues and list any unexplored sections.

## 3. Wrap up

Remove template placeholders, check evidence links and reconcile severity totals with `### ISSUE-` blocks. Report the path, counts by severity and each issue's title, severity and screenshot path. Even on failure, close only tabs or sessions you opened and stop only processes you started.

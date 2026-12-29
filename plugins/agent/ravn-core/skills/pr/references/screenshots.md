# PR screenshots

Check `agent-browser --version`, then read `agent-browser skills get core` once. If missing, leave installation to the user. Suggest `npm install -g agent-browser` followed by `agent-browser install`, or `brew install agent-browser`. Skip one-off downloads too.

Use the project's `verify-<app>` skill for launch, seeding and sign-in when available. If the CLI, build or server is unavailable, finish the PR body with marked placeholders and explain the missing captures in Evidence.

## 1. List the locations

Trace every changed component to the pages, drawers, modals and widgets that render it. Give each location its own row, even for shared components. Include each affected state, such as loading, error, empty, hover, focus, selected, expanded, open menus, scrolling, narrow viewports and themes.

## 2. Capture from the real product

- Pair each existing UI state on the base build (“before”) and PR build (“after”). For new UI without a baseline, capture only “after”. Use a second worktree and port if helpful. Capture a story, mock or harness only when it is the changed product.
- Preserve the rendered DOM and CSS except for redaction. API stubs are fine. Seed missing data locally before declaring a state unreachable. Record exactly what failed.
- Keep each pair's region and dimensions identical even when content height changes. Use `agent-browser set viewport <w> <h>` and `agent-browser screenshot <selector> <path>`.
- Include the identifying label, nearby controls or rows, and padding. Frame a trigger and its overlay together. Show more page context only when needed. Crop browser chrome, navigation and unrelated regions. Narrow the viewport to avoid large empty bands.

## 3. Redact and audit

Use synthetic data when possible. For real data, hide only private values such as emails, usernames, customer and organization names or slugs, IDs and internal hostnames. Keep labels, keys and non-sensitive values readable.

Before capture, give each private value transparent text on a light fill, then apply CSS blur. Painting over it first prevents recovery. Leave the surrounding row and table visible.

Inspect every image before upload. Remove any credentials, tokens, auth headers, cookies, signed URLs, secret keys and webhook endpoints. Intentionally public browser keys may remain.

## 4. Choose the table shape

Pixel-diff every pair with the “after” build open at the same location and viewport. Run `agent-browser diff screenshot --baseline <before.png> -s <selector>`. For `Images match` or anti-aliasing noise alone, use **Unchanged** and one image. After comparison, close your browser session, stop servers you started and remove only worktrees you created.

Put tables under Evidence. Use the bold labels and columns below, without introductions or empty tables. Write each location as a `›` breadcrumb followed by a comma and the state. Give each image alt text naming its row and side.

```markdown
**Changed**

| Location | Before | After |
| --- | --- | --- |
| Settings › Billing, loading | ![Settings › Billing, loading before](./shots/billing-before.png) | ![Settings › Billing, loading after](./shots/billing-after.png) |

**Unchanged**

| Location | Before & After |
| --- | --- |
| Checkout › Payment method | ![Checkout › Payment method](./shots/payment-method.png) |
```

- For new UI without a baseline, introduce each “after” image with one sentence. Use a `Location | Screenshot` table for multiple locations.
- For alternatives without a baseline, use `Treatment | Screenshot`, one row each.
- For theme differences, add light and dark rows per location, or `Light | Dark` columns for new UI.
- Use Markdown unless a cell must span rows. For HTML, use `rowspan` without `align` and follow step 5 for image URLs.

## 5. Upload with gh

For a body-only request, return Markdown with local paths. For authorized publication, use only `--attach '<path>#<alt text>'` on `gh pr create`, `edit` or `comment` (also supported on matching issue commands). If `gh pr edit --help` lacks `--attach`, ask the user to upgrade. Keep images out of commits, asset branches and browser comment uploads.

Before updating an existing PR, fetch the body again and compare with your previous read. Preserve user edits, table changes and line endings while updating your rows and URLs. Removing a link leaves the uploaded file accessible by URL on public repos.

Match each relative Markdown image path to an attachment. Paths resolve from the body file's directory, then the working directory. Attach up to 50 files per command.

```bash
gh pr edit 123 --body-file pr-body.md \
  --attach './shots/billing-before.png' --attach './shots/billing-after.png'
```

- gh rewrites matching Markdown paths to uploaded URLs. Unreferenced images append as `![alt](url)`. Without a body flag, `gh pr edit --attach` appends to the existing body.
- For HTML, attach first, copy appended URLs into `<img>` tags, remove appended lines and submit with `--body-file`.
- A partial upload updates the body and prints a URL even on nonzero exit. Read it back and attach only the missing files.

## 6. Keep screenshots current

When later commits change the rendering, retake affected pairs and recheck **Changed** versus **Unchanged**. Update the body within the same authorization.

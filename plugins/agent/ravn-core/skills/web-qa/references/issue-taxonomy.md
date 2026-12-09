# Issue Taxonomy

Reference for categorizing issues found during web QA. Read it at the start of a session to calibrate what to look for.

## Contents

- [Severity Levels](#severity-levels)
- [Categories](#categories)
- [Exploration Checklist](#exploration-checklist)

## Severity Levels

| Severity | Definition |
|----------|------------|
| **critical** | Blocks a core workflow, causes data loss, or crashes the app |
| **high** | Major feature broken or unusable, no workaround |
| **medium** | Feature works but with noticeable problems, workaround exists |
| **low** | Minor cosmetic or polish issue |

## Categories

### Visual / UI

Check clipping, stacking, contrast, and rendering across themes and viewport sizes.

### Functional

Refresh and navigate back to check persistence. Double-submit and change filters mid-request to expose races. Exercise pagination and file transfers.

### UX

Look for missing feedback, destructive actions without confirmation, navigation dead ends, and unhelpful defaults.

### Content

Check for stale or placeholder copy, misleading labels, truncated text, and inconsistent terminology.

### Performance

Investigate loads over three seconds, layout shifts, excessive requests, large images, and slowdowns after repeated use.

### Console / Errors

Inspect exceptions, rejected promises, failed requests, and deprecation, cross-origin or mixed-content warnings.

### Accessibility

Navigate by keyboard to find unreachable controls and focus traps. Check accessible names, image alternatives, contrast, and announcements of dynamic content.

## Exploration Checklist

Use this as a guide for what to test on each page/feature:

1. **Visual scan** -- Take an annotated screenshot. Look for layout, alignment, and rendering issues.
2. **Interactive elements** -- Click every button, link, and control. Do they work? Is there feedback?
3. **Forms** -- Fill and submit. Test empty submission, invalid input, and edge cases.
4. **Navigation** -- Follow all navigation paths. Check breadcrumbs, back button, deep links.
5. **States** -- Check empty states, loading states, error states, and full/overflow states.
6. **Console** -- Check for JS errors, failed requests, and warnings.
7. **Responsiveness** -- If relevant, test at different viewport sizes.
8. **Auth boundaries** -- Test what happens when not logged in, with different roles if applicable.

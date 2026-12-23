# HTML Report Format

Make one offline HTML file. Use inline CSS and labeled HTML or SVG diagrams. Escape repository text before inserting it. The report must render without scripts, network access or adjacent files.

## Scaffold

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Architecture review for {{repo name}}</title>
  <style>
    body { max-width: 64rem; margin: auto; padding: 2rem; color: #172033; background: #fafaf9; font: 1rem/1.5 system-ui; }
    article { margin: 3rem 0; }
    .comparison { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); }
    figure { margin: 0; padding: 1rem; background: white; }
    svg { max-width: 100%; }
    code { overflow-wrap: anywhere; }
  </style>
</head>
<body>
  <header>…</header>
  <main>
    <section id="candidates">…</section>
    <section id="top-recommendation">…</section>
  </main>
</body>
</html>
```

## Header

Give the repo name, date and legend. Use solid boxes for modules, dashed lines for seams, red arrows for leakage and thick dark boxes for deep modules. Go straight to candidates.

## Candidate card

Give each candidate an `<article>` with a unique ID and these elements.

- A short title naming the refactor.
- A strength badge labeled **Strong** (emerald), **Worth exploring** (amber) or **Speculative** (slate), plus a dependency tag from [Deepening](../codebase-design/DEEPENING.md) (`in-process`, `local-substitutable`, `ports & adapters` or `mock`).
- Monospaced paths to the relevant code and tests.
- A `.comparison` with two figures labeled **Before** and **After**. Show both side by side on wide screens, around 320px high. Give SVGs accessible labels and a viewBox.
- One sentence each for the problem and solution. Use bullets of up to six words for concrete wins such as “Pricing tests cross one interface.”
- When reopening an ADR, cite it and explain why in a one-line amber callout.

## Diagram patterns

Pick the clearest comparison for each candidate. Vary patterns where helpful.

- For a call graph, show dependencies with labeled arrows. Fade calls that move inside the deep module.
- For repeated round trips, show the sequence and count on each side.
- For pass-through layers, stack bands and show which responsibilities collapse.
- For shallow modules, compare the interface a caller must learn to the behavior it buys. Show how much moves behind the seam.

## Top recommendation section

End with a larger card linking to the recommended candidate's ID. Give its name and the strongest reason in one sentence.

## Tone

Use plain English, the project's domain terms and the [Codebase Design](../codebase-design/SKILL.md#glossary) vocabulary. State what improves for callers or tests. If a diagram needs a paragraph to explain it, redraw it.

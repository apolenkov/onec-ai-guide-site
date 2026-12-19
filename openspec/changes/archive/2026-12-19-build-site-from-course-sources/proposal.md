## Why

The pages in the repository root were edited by hand, while the course they come from was written and redesigned elsewhere: chapters in Markdown, page templates, numbers in YAML, slide decks, the briefing and the video builds. The two copies drifted apart. The course sources now live in this repository, with their history from 14 December 2026, and the pages are built from them.

## What Changes

- `courses/ai-sdlc/` holds the sources of the guide: chapters, page templates, data, decks, briefing, video build. `courses/onec-learning/` holds the second course. `tools/` holds the build tools they share.
- `npm run build:site` builds the pages into the repository root; `npm run check:site` fails when a root page differs from its build or is neither built nor listed in `ROOT_ONLY` (only `404.html`).
- Where a published page and its build differed, the newer content was kept: the course design of 14–17 December, plus the order rule of 6 December ("warning only, no confirmation"), which the sources did not have yet and which was ported into them.
- The PDFs are printed from the built pages, including the new chapter parts and the answers inside closed `<details>`. They stay release assets; the release tag and digests are in `scripts/pdf-release.json`.
- Word and PowerPoint downloads are no longer offered: the new pages link PDFs only. `docs/tools-03.html` and `legacy.js` are removed; the content of the former is in `docs/tools-02.html`.
- `LICENSE` covers the code (MIT), `LICENSE-CONTENT` the texts and data (CC BY 4.0).

## Out of scope

- Rewriting the Playwright scenarios that describe the old landing page (first-screen routes, legacy fragments, the old map behaviour); they need a rewrite for the course map.
- Updating the voiced text and the decks to the order rule of 6 December.

## Capabilities

### New Capabilities

### Modified Capabilities

- `guide-publication`: the pages come from the course sources; Word and PowerPoint downloads and legacy fragment redirects are dropped.
- `publication-checks`: the site build comparison is added; the DOCX and PPTX fact checks no longer apply.

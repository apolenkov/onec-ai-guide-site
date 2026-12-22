## 1. Facts about a page

- [x] 1.1 Title, description, icon and canonical address of every page; an empty description stops the build. Check: `courses/ai-sdlc/site/page-facts.test.ts`.
- [x] 1.2 The last line of a page and the name of the course as a link. Check: `courses/ai-sdlc/site/page-facts.test.ts`.
- [x] 1.3 The page for an unknown address. Check: `courses/ai-sdlc/site/page-facts.test.ts`, `tests/e2e/page-details.spec.ts`.

## 2. Layout

- [x] 2.1 One vertical for the heading and the text, whole terms and times, wide spacing of letters at 320 px. Check: `tests/e2e/page-details.spec.ts`, `tests/unit/soft-hyphens.test.ts`.
- [x] 2.2 Printing without the bar and with open blocks. Check: `tests/e2e/page-details.spec.ts`.
- [x] 2.3 No skipped level of headings. Check: `npm run test:a11y`, `courses/ai-sdlc/site/page-facts.test.ts`.

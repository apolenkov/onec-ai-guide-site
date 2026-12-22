## 1. Before the pages change

- [x] 1.1 Record the published addresses and refuse to lose one. Check: `tests/unit/addresses.test.ts`.
- [x] 1.2 Answer like GitHub Pages in the local server: project path, 404 page, no release assets. Check: `tests/unit/serve.test.ts`.
- [x] 1.3 Open every recorded address with and without JavaScript, and every page from the disk. Check: `tests/e2e/addresses.spec.ts`, `tests/e2e/pdf.spec.ts`, `tests/e2e/disk.spec.ts`.
- [x] 1.4 Run axe-core on every page. Check: `npm run test:a11y`.

## 2. Texts that contradict each other

- [x] 2.1 One rule for choosing a solution and one order rule in every text, in the change `clarify-choice-rule`. Check: `courses/ai-sdlc/site/stages/choice-rule.test.ts`.
- [x] 2.2 One order of releasing the PDF and PowerPoint editions, in the archived change `2026-12-22-check-release-downloads`. Check: `npm run check:downloads`.
- [x] 2.3 Statements that match their source, check lists without raw brackets and links that open what they name. Check: `courses/ai-sdlc/site/text-facts.test.ts`.

## 3. Shared look and navigation

- [ ] 3.1 Shared style values, page grid, print styles, page metadata and the 404 page. Check: `npm run lint:css`, `tests/e2e/layout.spec.ts`.
- [ ] 3.2 Course menu, page contents, named transitions and search. Check: `tests/e2e/navigation.spec.ts`.
- [ ] 3.3 Routes by role, landing page, stage page and practice page. Check: `tests/e2e/layout.spec.ts`, `tests/e2e/navigation.spec.ts`.
- [ ] 3.4 Tables on a phone and templates with samples. Check: `tests/e2e/layout.spec.ts`.
- [x] 3.5 Every page with large text on a phone. Check: `tests/e2e/large-text.spec.ts`.

- [x] 3.6 CI starts by hand; all checks run on the computer before a merge. Check: `courses/ai-sdlc/slides/build.test.ts`.

## 4. Chapters

- [ ] 4.1 Goal, exercise and self-check in every lesson. Check: `courses/ai-sdlc/site/stages-content.test.ts`, `courses/ai-sdlc/site/stages/template-samples.test.ts`.
- [ ] 4.2 Whole chapters; the continuation addresses lead to the new places. Check: `tests/e2e/addresses.spec.ts`.
- [ ] 4.3 Diagrams, charts, 1C code and dated facts. Check: `npm run check:downloads`, `npm run check:links`.

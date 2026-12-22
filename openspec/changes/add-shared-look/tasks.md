## 1. Variables and scales

- [x] 1.1 Shared variables in one file, compared with the agreed list. Check: `tools/course/course-variables.test.ts`.
- [x] 1.2 Sizes, weights, breakpoints, header height and roles of colors. Check: `courses/ai-sdlc/site/styles.test.ts`, `npm run lint:css`.

## 2. Pages

- [x] 2.1 Every page takes its look from the variables; no rule is left without its element. Check: `courses/ai-sdlc/site/styles.test.ts`.
- [x] 2.2 Routes by role on the home page. Check: `courses/ai-sdlc/site/publication.test.ts`.
- [ ] 2.3 Practice in two columns and tables on a phone. Check: `tests/e2e/look.spec.ts`.

## 3. Checks

- [ ] 3.1 Sizes, headings, lines, borders and targets measured in a browser. Check: `tests/e2e/look.spec.ts`.
- [ ] 3.2 Five pages of the 1C learning course compared before and after. Check: screenshots at 1440 and 390 px.
- [ ] 3.3 Pages built, all checks pass. Check: `npm test`, `npm run test:e2e`.

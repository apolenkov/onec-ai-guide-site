## 1. Data and names

- [x] 1.1 One data file of the pages; headings, titles, list and transitions take the name from it. Check: `courses/ai-sdlc/site/course-pages.test.ts`.
- [x] 1.2 New names in the sources; the old ids of the headings stay. Check: `courses/ai-sdlc/site/course-pages.test.ts`, `tests/unit/addresses.test.ts`.

## 2. Menu and transitions

- [x] 2.1 Course menu and page contents without JavaScript. Check: `courses/ai-sdlc/site/chapters/course-panel.test.ts`.
- [x] 2.2 Transitions and ways back from the templates. Check: `courses/ai-sdlc/site/chapters/transitions.test.ts`.
- [ ] 2.3 The menu, the contents and the place of an opened section in a browser. Check: `tests/e2e/course-menu.spec.ts`.

## 3. Words

- [x] 3.1 One name for each role and stage. Check: `courses/ai-sdlc/site/dictionary.test.ts`.

## 4. Checks and editions

- [ ] 4.1 axe-core on opened blocks and at 320 px. Check: `npm run test:a11y`.
- [ ] 4.2 Pages built, new addresses recorded, all checks pass. Check: `npm test`, `npm run test:e2e`.
- [ ] 4.3 Printed editions made again and released. Check: `npm run check:downloads`.

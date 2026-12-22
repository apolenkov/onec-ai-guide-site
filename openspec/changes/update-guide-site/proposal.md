## Why

An audit on 22 December 2026 found that the published guide has no course menu, no page contents and no search. All twelve chapters form one line for every role, tables are hard to read on a phone, and a few texts contradict each other.

Fixing this changes the layout, the navigation and later the chapter pages. The address of a section depends on the length of the text before it, so an ordinary edit can already move a section to another page and break a bookmark. The addresses have to be protected first.

## What Changes

First, in this order, before the pages change:

- The addresses published by 22 December 2026 are recorded: every page, every id, the links with `?stage`, `?from` and `?part`, and the old PDF paths. Tests open each of them with JavaScript and without it.
- The local server answers like GitHub Pages: the project path, the site's own 404 page, no PDFs next to the pages.
- axe-core checks every page in the Playwright suite. The 404 page gets enough space between its links, and the one violation left is listed by name with its reason.
- Lighthouse measures a page with one command.

Then the site itself. Each step adds its own requirements to this change and updates the tests below together with the behaviour:

- one rule for choosing a solution and one order rule in every text;
- shared style values, one page grid, print styles, page metadata and a useful 404 page;
- a course menu, page contents, named transitions and search;
- routes for the developer, the analyst and the manager, and a landing page that states the conclusion first;
- tables that are readable on a phone, templates with samples, diagrams, charts and 1C code;
- whole chapters instead of continuation pages. The old continuation addresses lead to the new places.

## Out of scope

- A dark theme.
- New address paths for existing pages. A page may be merged into another one only when its old address leads there.
- The rule of the order example: a warning and posting without an extra answer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `publication-checks`: published addresses are recorded and opened by tests; every page passes axe-core.
- `guide-publication`: changes with the pages, in the later steps.

## Impact

Requirements that the update touches:

| Specification          | Requirement                                                     | Why                                                      |
| ---------------------- | --------------------------------------------------------------- | -------------------------------------------------------- |
| `guide-publication`    | Readable publication and consistent downloads                   | First-screen routes, addresses, tables, printed editions |
| `guide-publication`    | Actionable practice and measurement                             | Practice page and exercises                              |
| `guide-publication`    | Current evidence and access comparison                          | Comparison tables and charts                             |
| `publication-checks`   | Every change is checked before publication                      | New browser checks                                       |
| `publication-checks`   | The current PDFs can be reprinted                               | Merged chapters and page contents                        |
| `publication-checks`   | The order example behaves as the guide describes                | Question first, answer after it                          |
| `publication-checks`   | Published routes keep working                                   | Addresses, return links, 320 px                          |
| `publication` (course) | Topic map and orientation                                       | Menu, routes, page types                                 |
| `publication` (course) | Interactive learning from example to project                    | Practice page, reading without JavaScript                |
| `publication` (course) | Research by lifecycle stage                                     | Seven stages stay                                        |
| `publication` (course) | Continuous reading route                                        | Stage page and transitions                               |
| `publication` (course) | Decision-making landing page                                    | Landing page                                             |
| `publication` (course) | Orientation for a reader following a shared team guide          | A topic link opens without JavaScript                    |
| `publication` (course) | Research conclusion on the first screen                         | Landing page                                             |
| `publication` (course) | Plain-language briefing                                         | Briefing in the shared style                             |
| `publication` (course) | Chapters split under the file size limit keep their publication | Merged chapters                                          |

The specification `publication` of the course is in `courses/ai-sdlc/task/openspec/specs/`.

Tests that fix the current markup or behaviour and change together with it:

| Test file                                                    | What it fixes                                                                                  |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `courses/ai-sdlc/site/publication.test.ts`                   | Hero and card markup, chapter badges, map links, footers, link and tab colours, table wrapping |
| `courses/ai-sdlc/site/chapters/chapter-pages.test.ts`        | Splitting, part names, badges, neighbours, page size limit                                     |
| `courses/ai-sdlc/site/chapters/chapter-links.test.ts`        | Ids made from headings and links to sections                                                   |
| `courses/ai-sdlc/site/landing.test.ts`                       | Library lists, page parts, page size limit                                                     |
| `courses/ai-sdlc/site/stages-content.test.ts`                | Exercise sections, template pages                                                              |
| `courses/ai-sdlc/site/stages/choice-rule.test.ts`            | Rule and matrix of the option choice                                                           |
| `courses/ai-sdlc/site/stages/template-samples.test.ts`       | Filled samples of the templates                                                                |
| `courses/ai-sdlc/site/browser/*.test.ts`                     | Stage map, practice steps, return links, order example                                         |
| `courses/onec-learning/slides/build.test.ts`                 | The look shared with the second course                                                         |
| `tests/unit/site.test.ts`                                    | Navigation left out of the printed editions                                                    |
| `tests/unit/check-downloads.test.ts`                         | Text of the printed editions                                                                   |
| `tests/unit/release-downloads.test.ts`                       | Preparing and restoring a release                                                              |
| `tests/unit/addresses.test.ts`                               | Recorded addresses                                                                             |
| `tests/unit/serve.test.ts`                                   | The local server answers like GitHub Pages                                                     |
| `tests/e2e/layout.spec.ts`                                   | First screen of the landing page, 320 px, tables                                               |
| `tests/e2e/navigation.spec.ts`                               | One open stage, one practice step, return links                                                |
| `tests/e2e/order-example.spec.ts`                            | Order example with and without JavaScript                                                      |
| `tests/e2e/addresses.spec.ts`, `pdf.spec.ts`, `disk.spec.ts` | Old addresses over HTTP and from the disk                                                      |
| `tests/e2e/accessibility.spec.ts`                            | axe-core violations by name                                                                    |

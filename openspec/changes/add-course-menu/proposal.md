## Why

A reader of the guide cannot see where they are. The only way from a chapter is back to the list on the home page, a chapter of several pages names 32 of its 102 sections, and one page has up to four names: one in the list, one in the heading, one in the tab and one in the "Next" link. Two stages and four roles are also named differently from page to page.

This change does step 3.2 of `update-guide-site`, without the search.

## What Changes

- One file, `courses/ai-sdlc/site/course-pages.ts`, keeps the address, name, type, group, order and explanation of every page. The heading, the tab title, the menu, the list on the home page and the transitions take the name from it.
- Four menu groups follow the type of a page: the course, instructions, reference, explanations. AI-DLC stays optional, as a subgroup of the explanations.
- Every chapter, template and sample shows the course menu and the contents of the page. From 1120 px they stand at the sides of the text, below that one button opens both. They are plain HTML: a keyboard is enough and JavaScript is not needed.
- A transition says where it leads: the group or the chapter, then the name of the page. The way back from a template names the exercise it returns to.
- A section opened by its anchor stops right under the header.
- One name for each role and stage in every text of the guide.

## The way to stay under 20,000 bytes

The menu repeats on every page, and the largest page of the largest chapter had 17,900 of 20,000 bytes. Measured on the pages as they are committed: the full menu with the full contents takes 22,300 bytes there, the menu with only the current group open takes 19,335, and no page of a chapter or a template is larger. The second way is used. To leave room, the contents are plain links without a list, the browser code adds the link back to a stage, and the links at the foot take their look from the block around them. The limit stays and no page is an exception.

## Out of scope

- Search, the three routes by role and the page that picks a chapter for a task: later steps of `update-guide-site`.
- New addresses and new section headings. The ids of the renamed first-level headings stay as they were.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guide-publication`: names, menu, contents and transitions.
- `publication-checks`: the recorded ids of renamed headings, the place of a section under the header, axe-core on opened blocks.

## Impact

- The site build: `build-config.ts`, `landing.ts`, `template-pages.ts`, `chapters/`.
- The texts of the chapters, templates, the landing page, the stage page, the practice page and the briefing.
- Printed editions: the text of `docs/decision.pdf`, `docs/operating-model.pdf`, `training/briefing.pdf` and `training/briefing.pptx` changes, so they have to be printed and released again.
- The course specification `courses/ai-sdlc/task/openspec/specs/publication/spec.md` keeps its requirements.

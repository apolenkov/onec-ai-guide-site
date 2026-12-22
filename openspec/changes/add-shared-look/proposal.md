## Why

The pages of the guide have 44 sizes of text, 11 weights and 12 breakpoints. On a phone the first heading is smaller than the second on 46 of 51 pages, a line of text holds more than 90 characters, labels go down to 11 px, and the border of a quiet button has a contrast of 1.5 to 1. The guide also shares one stylesheet with the 1C learning course, so a change for one of them changes the other.

This change does the style part of step 3.1 of `update-guide-site`. Page metadata and the page for an unknown address are a separate change.

## What Changes

- Variables shared with the AI PDLC course move to a file of their own. A list with a version and a date states them, and a test compares the two.
- The guide gets its own look: seven sizes of text from 13 to 40 px, three weights, three breakpoints, one variable for the height of the header, separate variables for a link, a fill and the border of a control. Every page is one white sheet divided by lines.
- Stylelint rejects a size or a weight written as a value in the styles of the guide.
- The home page shows a route for each of the three roles, with the time of every step.
- The practice page shows the order and the expected answer side by side; on a phone the answer is on the first screen.
- On a phone every row of a table is a block with the names of its cells. Without JavaScript the table scrolls inside its box.
- Rules for elements that no page has are removed, and a selector has its rules in one file.

## What the routes replace

The home page has a limit of 20,000 bytes and had 19,548. The routes take about 3,250. Two blocks of the home page that repeated other pages are removed: "Инструменты по задаче" repeated the list of tools and the stage page, "Как организовать работу команды" repeated the chapter about roles. Their old addresses still work: `#team` opens the routes, `#tools` opens the list of tools in the contents. The home page has 19,107 bytes now.

## Out of scope

- Separate pages of the routes.
- The look of the 1C learning course: its pages stay as they are and take only the shared variables.
- A dark theme.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guide-publication`: the look of the pages, the routes by role, tables on a phone.
- `publication-checks`: the checks of the look.

## Impact

- `courses/ai-sdlc/site/styles/`, `courses/ai-sdlc/slides/training/briefing.css`, `tools/course/`.
- `courses/ai-sdlc/site/landing.ts`, `routes.ts` and the home page source.
- `courses/onec-learning/slides/build.ts` copies one more file.
- The printed briefing gets the colors of the site at its next print; its text does not change.

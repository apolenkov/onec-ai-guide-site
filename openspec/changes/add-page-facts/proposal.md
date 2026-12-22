## Why

48 of 51 pages have no description, and no page has an icon, a canonical address or a title for a link in a chat. A part of a long chapter has the same title as the chapter. The page for an unknown address has the font of the browser and no way to the contents. No page says when it was checked, what its license is and where to report a mistake. On paper the bar with the name of the course lies over the text, and closed answers are not printed. On a phone `AI-DLC` and times such as `30-45 минут` are split over two lines, and a line of a heading starts with a dot.

This change does the rest of step 3.1 of `update-guide-site`.

## What Changes

- Every page has its own title and description, an icon, the title and the description for a link in a chat and a canonical address. An empty description stops the build.
- The last line of a page has the date of the last check of all links, the license, the source and the address for a mistake. The name of the course leads to the home page.
- The page for an unknown address has the look of the course, a button to the contents and the list of printed editions.
- On paper the bar, the menu and the links between pages are left out, and closed blocks are open.
- A part of a chapter cut inside a section repeats the name of the section, so the levels of headings are not skipped. The list of known accessibility violations is gone.
- The build keeps terms with a hyphen and times on one line. The text of a chapter stands right in `<main>`, which pays for the new lines within the limit of 20,000 bytes.

## Out of scope

- A date for every page, and a date when its facts were checked: the line has the day when all links of the site, the external ones too, were checked, and a text that names the day of a check keeps it.
- A picture for a link in a chat.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guide-publication`: the facts about a page, the page for an unknown address, printing, whole terms.

## Impact

- `courses/ai-sdlc/site/page-facts.ts` and every page of the site, `404.html`, `scripts/lib/soft-hyphens.ts`.
- The printed editions leave out the header and the last line of a page; their text does not change.

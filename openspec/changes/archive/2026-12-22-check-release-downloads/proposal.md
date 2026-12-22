## Why

The decision and operating-model PDFs were released without their heading and with an empty Title field: the heading stands in the page header, outside the article that is printed, and the download check skipped it. The PowerPoint copy of the briefing was not checked at all, and the copy released on 12 December still has the old order rule. Several branches change printed text at once, so they need one order for making and publishing the files.

## What Changes

- `npm run print:pdf` prints the chapter heading and fills the Title field from it; it can print only the named files.
- `npm run check:downloads` compares the start and the Title field of each PDF, and the whole text of `training/briefing.pptx`, with the page.
- `training/briefing.pptx` becomes a file of the guide release. `404.html` lists it for its old address.
- `scripts/prepare-release.ts` records the tag, the digests and the links in a branch. The coordinator publishes the release. `CONTRIBUTING.md` describes both parts.

## Out of scope

- The text of the chapters and the briefing, and the archived knowledge map.
- Links to the PowerPoint copy on the pages of the site.
- Publishing the release.

## Capabilities

### Modified Capabilities

- `publication-checks`: headings, the PowerPoint copy and the preparation of a release are checked.

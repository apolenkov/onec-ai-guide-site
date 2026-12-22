## 1. Printing

- [x] 1.1 Print the heading of the first chapter part and use it as the document title. Check: `npm run check:downloads` after a reprint.

## 2. Checks

- [x] 2.1 Reject a PDF without its heading or Title field. Check: `tests/unit/check-downloads.test.ts`.
- [x] 2.2 Compare the PowerPoint copy with the briefing and reject a changed or damaged file. Check: `tests/unit/check-downloads.test.ts`.

## 3. Release order

- [x] 3.1 Prepare the tag, digests and links in a branch, and accept them before publication. Check: `tests/unit/release-downloads.test.ts`.
- [x] 3.2 Describe preparation and publication in `CONTRIBUTING.md`. Check: `npm run check:links`.

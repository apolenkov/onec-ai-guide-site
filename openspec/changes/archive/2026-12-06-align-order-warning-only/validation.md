# Verification record

Date: 6 December 2026. Base: `bbea0925bc8101011c3160ea2538c8b8eb8e900f`.

## Automated checks

| Check                                | Observed result                                                  | Scope                                                                                |
| ------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run check` with Node.js 26.14.0 | Passed                                                           | ESLint, HTML validation, unit tests, internal links, downloads and browser scenarios |
| Node unit tests                      | 29 passed                                                        | Publication-check utilities and shared case table                                    |
| Internal links                       | 459 links in 33 files resolve                                    | 178 external links were not checked by this command                                  |
| Download comparison                  | 48 fact checks and 773 printed-text checks passed across 6 files | HTML/PDF text agreement and listed facts in PDF, DOCX and PPTX                       |
| Playwright                           | 46 scenarios passed                                              | Browser teaching model, no-JS fallback, navigation, mobile layout and table access   |
| OneScript 2.2.0                      | 3 business rows, 6 input combinations, 0 skips                   | Execution of the warning-decision function only                                      |
| BSL Language Server 1.0.7, Java 21   | 3 files, 0 diagnostics                                           | Static analysis; platform contexts are unavailable in this repository                |

The standard Playwright Chromium download returned HTTP 403 in the local environment. Local browser tests and PDF printing used Chromium 158.0.8127.0 through `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`; the full check passed with that setting. This does not change CI's default browser installation. CI results belong to the pull request's checks rather than this local-run record.

## Direct inspection

- Opened the example, followed the tool-selection chapter to its next part and back, and inspected desktop and narrow layouts.
- Replaced the README animation with three actual captures of the warning-only example and inspected all three frames from the saved GIF.
- Reprinted all three PDFs. Inspected all 17 PDF pages, 9 rendered DOCX pages and 8 PowerPoint slides; checked the saved PPTX by reimporting and rendering it again.
- Updated the external demonstration card and read back the affected rule, preconditions, acceptance cases and test-scope wording.

## Independent review

A reviewer in a fresh context, separate from the authors, returned **APPROVE with 0 findings**. The reviewer used GPT-5.6 and the authors used GPT-6.2. That is the same model family, so this review did not satisfy the different-family rule in `REVIEW.md`; an earlier version of this record said it did, and it was corrected on 6 December 2026. The reviewer independently checked the rule, preservation of an existing refusal, shared cases, browser scenarios, OneScript output, BSL diagnostics and download comparisons.

### Review by a different family, after the merge

On 6 December 2026 a fresh-context Claude Opus 5.5 reviewed the merged commit `07e3d8b` and returned **PASS** with no blocker and no major finding. It ran the lint, the unit tests, the link and download checks and the 46 browser scenarios, and tried seven deliberate breaks of the rule and its texts. The tests caught six. The seventh, a native `window.confirm` dialog whose answer changes nothing, was not caught: `tests/e2e/order-example.spec.mjs` looks for buttons only (not changed here). For the checks it ran, the numbers in the table above matched its own run. Its other point was this record's sentence on the review families, corrected above.

## Platform acceptance still to perform

No real 1C configuration or platform was available. Displaying the message, preserving other validation refusals, writing and posting the document, its movements and user rights were **not executed**. The platform acceptance table in the guide is a plan for a configuration-specific run. A green OneScript, BSL or browser check is not evidence of a successful platform run.

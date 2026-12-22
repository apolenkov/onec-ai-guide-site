# Contributing

## Edit and preview

The pages in the repository root are built from the course sources in `courses/ai-sdlc/` (chapters in `docs/`, page templates and scripts in `site/`, numbers in `data/`). Do not edit a built page by hand: change its source, run `npm run build:site` and commit both. GitHub Pages serves the repository root of `main`. `npm run check:site` fails when a root page differs from its build or when a page is neither built nor listed in `ROOT_ONLY` in `scripts/build-site.ts`. `404.html` is the one page kept by hand.

```sh
npm ci
npx playwright install chromium
npm run build:site   # sources → root pages
npm run serve        # http://127.0.0.1:4173/
```

- **Keep URLs and ids stable.** Readers bookmark chapters and fragments. When a fragment moves to another page, keep the old id on a hidden `<span id="old" data-bookmark="page.html#new">` inside the link to the new place. Without JavaScript the old address still scrolls to that link. `scripts/published-addresses.json` lists every published page, id, link with a reading context (`?stage`, `?from`, `?part`) and old PDF path, and the tests open each of them. After adding a page or an id, run `npm run record:addresses`: it only adds addresses, and stops when a recorded one is gone. Do not edit the list by hand.
- **Long chapters are split into parts.** `docs/tools.html` and `tools-02.html` are one chapter. Links between parts carry `data-stage-link`, so `chapter-return.js` keeps the reader's way back to the map stage or landing-page section they came from.
- **Scrollable tables** use `<div class="table-wrap" role="region" aria-labelledby="…" tabindex="0">` so keyboard users can scroll them.

## Downloads

`npm run print:pdf` prints all three current PDFs with Playwright: the briefing from `training/briefing.html` using its print styles, and the decision and operating-model guides from their combined HTML chapter parts using the guide print layout in `scripts/`. The PDFs are checked against the HTML:

- every paragraph, list item, table cell and subheading of the HTML must appear in its PDF, and every line of the PDF must appear in the printed part of the HTML, without chapter navigation. The check compares text, not position: it misses a change of order, and a deleted block whose text also appears elsewhere on the page, such as a repeated table header. After a reprint, compare the PDF with the page;
- the dated facts listed in `scripts/download-facts.json` (prices, limits, dates and the agreed warning-only order rule) must stay in the HTML of their edition.

PDFs are GitHub release assets and not in Git. The unit and download checks restore the files listed in `scripts/pdf-release.json` and verify SHA-256. Existing local PDFs with a different digest stop the check to protect local work. The archived knowledge map is never reprinted. Update the release, digests and direct links together after inspecting reprints. Browser bookmarks use the Pages 404 fallback. Direct HTTP clients must use release URLs.

When printed text changes, run `npm run print:pdf` and inspect the resulting pages for layout. Upload the reprinted files to a new release, then set its tag and the digests in `scripts/pdf-release.json` and the links in the pages. When a listed fact changes, update the source text, the build, the PDF and `scripts/download-facts.json` in the same pull request. `npm run check:downloads` fails if any of them disagree or if a download is not listed.

## Checks

| Command                                              | What it proves                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                       | Page scripts pass ESLint; every page passes html-validate (`.htmlvalidate.json`: lowercase doctype and self-closed void elements are accepted, scrollable tables may use `role="region"`, ids may start with a digit)                                                                                                                          |
| `npm run test:unit`                                  | The link and download checks reject broken links, changed dates and prices, and unprinted text; the README table matches `examples/order-address/cases.json`; Dependabot covers every pinned ecosystem; no published address is lost; the local server answers like GitHub Pages (`node:test`)                                                 |
| `npm run check:site`                                 | Every root page equals its build from `courses/ai-sdlc`, and no root page is left unbuilt without being listed                                                                                                                                                                                                                                 |
| `npm run test:builds`                                | The briefing PowerPoint and the voice tools build and fail as they should (need `ffmpeg`)                                                                                                                                                                                                                                                      |
| `npm run check:links`                                | Every internal link, image, fragment and legacy bookmark resolves; in a relative link, a fragment in a Markdown file must be one of its headings (as GitHub numbers them), or a line such as `file.md?plain=1#L10` of its source view                                                                                                          |
| `npm run check:downloads`                            | Every text block of the HTML is in its PDF, and every PDF line is in the HTML and the listed dated facts and the order rule are in the HTML                                                                                                                                                                                                    |
| `npm run test:e2e`                                   | The order example, its no-JS fallback, the stage map, return routes, 320 px layout and table access work in Chromium; every published address opens with and without JavaScript, and every page opens from the disk; every page passes axe-core                                                                                                |
| `npm run test:a11y`                                  | Only the axe-core part of the browser scenarios: every page, WCAG 2.0-2.2 A and AA and best practices; the violations the site already has are listed by name in `tests/e2e/accessibility.spec.ts`                                                                                                                                             |
| `npm run check`                                      | All publication checks above; the OneScript and BSL Language Server checks run in a separate CI job                                                                                                                                                                                                                                            |
| `npm run measure:page -- <url> --output-path=<file>` | Lighthouse with its mobile profile, as JSON; not a check. Serve the pages with `npm run serve`, set `CHROME_PATH` to the Chromium of Playwright and compare the medians of three runs                                                                                                                                                          |
| `npm run print:pdf`                                  | Reprints `training/briefing.pdf`, `docs/decision.pdf` and `docs/operating-model.pdf` from their HTML; not a check                                                                                                                                                                                                                              |
| `oscript examples/order-address/test.os`             | The warning decision matches all three rows of `cases.json`, expanded into six input combinations including ordinary spaces; needs [OneScript](https://github.com/EvilBeaver/OneScript/releases) 2.2.0. CI also runs BSL Language Server on `examples/order-address/`; neither executes the document form or proves posting on the 1C platform |

If the standard Playwright browser cannot be installed locally, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/absolute/path/to/chromium` selects an existing Chromium for browser tests and PDF printing. Record its version with the local result; CI still installs the browser pinned by Playwright.

Dependabot (`.github/dependabot.yml`) proposes one grouped pull request a week for GitHub Actions and one for npm. It does not update the OneScript and BSL Language Server versions in `.github/workflows/ci.yml` or the Node.js version in `.node-version`: change those, and the two `*_SHA256` values next to them, by hand. `typescript` stays on version 6 because typescript-eslint and `tools/lib/browser.ts` need its JavaScript API; `typescript-compiler` is TypeScript 7, which checks the types, and is also updated by hand.

A separate CI job scans the files for secrets with [gitleaks](https://github.com/gitleaks/gitleaks) and the rules in `.gitleaks.toml`. To run the same scan locally: `gitleaks dir --config .gitleaks.toml --redact .`

External links do not gate pull requests: some sources are Russian sites that block or slow down CI runners. A manual run of [lychee](https://github.com/lycheeverse/lychee) (`.github/workflows/links.yml`, `gh workflow run links.yml`) reports broken ones in the HTML pages and the README; it skips astra.ru and code.1c.ai, which time out or refuse connections from GitHub runners on some runs. Check all of them before a release:

```sh
lychee --no-progress './**/*.html' README.md
```

Two checks carry exceptions that JSON files cannot comment on, so their reasons live here:

- `test:unit` excludes `**/*.browser.ts` from the coverage count: that code runs in a `vm` (or, for
  `probe.browser.ts`, in headless Chromium) without a coverage counter, so it reads 0–9 % even though
  its own tests execute it — unit tests per file, and the check-site browser check for the probe.
  Without the exclusion the shared 73 % line threshold drops to 69 % and the gate fails.
- `overrides` in `package.json` pin `image-size` 2.3.0 and `deepmerge-ts` 8.0.2. Their parents
  (`pptxgenjs` 4.0.1 and `eslint-plugin-functional` 10.0.1, both the current versions) request
  `image-size` ^1.2.1 and `deepmerge-ts` ^7.1.5, which fall into the ranges fixed by 2.0.3 and
  8.0.0. A clean install without the overrides reports four high `npm audit` vulnerabilities —
  two `image-size` advisories (GHSA-5p2g-fcmc-qvqq, GHSA-w3rx-r6r6-pgpr) and one `deepmerge-ts`
  stack-exhaustion advisory — and `npm audit` with the overrides reports none.

## Pull requests

- Describe new requirements as an OpenSpec change in `openspec/changes/` first. Archive the change in the pull request that completes it.
- Use Conventional Commits.
- The maintainer merges a pull request after CI passes and the diff is reviewed under the rules in [REVIEW.md](REVIEW.md).
- Use synthetic data only. See [SECURITY.md](SECURITY.md).

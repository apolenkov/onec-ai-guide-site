# Contributing

## Edit and preview

The pages in the repository root are built from the course sources in `courses/ai-sdlc/` (chapters in `docs/`, page templates and scripts in `site/`, numbers in `data/`). Do not edit a built page by hand: change its source, run `npm run build:site` and commit both. GitHub Pages serves the repository root of `main`. `npm run check:site` fails when a root page differs from its build or when a page is neither built nor listed in `keptFiles` in `courses/ai-sdlc/site/build-config.ts`. `404.html` is the one page kept by hand.

The publication list is the data in `build-config.ts`: chapters, template pages, copied files, landing pages, kept files and folders, course documents that pages open on GitHub (`linkedDocuments`), and the allowed extensions. `publication-guard.ts` stops the build on a file outside the list, on an unknown extension, on a link to an unpublished file of the site or of this repository, and on a path of a local machine, an internal number or a source marked `repositoryOnly`. `npm run check:downloads` looks for the same strings in the text, metadata and links of every PDF and PPTX. A new kind of file, a search index included, must be added to `publishedExtensions`; a compressed one also needs its text handed to the guard.

```sh
npm ci
npx playwright install chromium
npm run build:site   # sources → root pages
npm run serve        # http://127.0.0.1:4173/
```

- **Keep URLs and ids stable.** Readers bookmark chapters and fragments. When a fragment moves to another page, keep the old id on a hidden `<span id="old" data-bookmark="page.html#new">` inside the link to the new place. Without JavaScript the old address still scrolls to that link. `scripts/published-addresses.json` and, for the pages under `docs/`, `scripts/published-chapter-addresses.json` list every published page, id, link with a reading context (`?stage`, `?from`, `?part`) and old PDF path, and the tests open each of them. After adding a page, an id, a link with a reading context or a release file, run `npm run record:addresses`: it only adds addresses, and stops when a recorded one is gone. The unit tests fail until the new address is in the list. Do not edit the list by hand.
- **A chapter is one page.** Do not cut it by size; a page may weigh up to 120 KB and is marked as generated in `.gitattributes`. The former addresses of chapter parts such as `docs/tools-02.html` are built from the recorded lists (`moved-pages.ts`) and lead into the chapter; keep every section they held.
- **Scrollable tables** use `<div class="table-wrap" role="region" aria-labelledby="…" tabindex="0">` so keyboard users can scroll them. The build also names every table after the heading above it (`aria-label`).

## Downloads

The guide has three current PDFs and a PowerPoint copy of the briefing. They are GitHub release assets and not in Git:

| File                                            | Made by                                                                                                              |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `docs/decision.pdf`, `docs/operating-model.pdf` | `npm run print:pdf`, from the HTML page of the chapter with `scripts/guide-print.css`                                |
| `training/briefing.pdf`                         | `npm run print:pdf`, from `training/briefing.html` with its own print styles                                         |
| `training/briefing.pptx`                        | `npm run build:briefing`, from the briefing source; the site does not link it, only `404.html` lists its old address |
| `downloads/knowledge-map.pdf`                   | An archived map. It is never reprinted and goes into every release unchanged                                         |

`scripts/pdf-release.json` holds the release tag and the SHA-256 of every file. `npm run restore:pdf` downloads the missing files of that release and checks the digests. A local file with another digest stops it, to protect local work.

`npm run check:downloads` compares the files with the HTML:

- a PDF or PPTX starts with the `h1` of its first page, and the Title field of a PDF is that `h1` or the page title;
- every paragraph, list item, table cell and subheading of the HTML must appear in the file, and every line of the file must appear in the printed part of the HTML, without chapter navigation. The check compares text, not position: it misses a change of order below the `h1`, and a deleted block whose text also appears elsewhere on the page, such as a repeated table header;
- the dated facts listed in `scripts/download-facts.json` (prices, limits, dates and the agreed warning-only order rule) must stay in the HTML and in every file of their edition;
- every PDF or PPTX in the tree must be listed there, and there must be no DOCX.

### Prepare a release in a branch

A branch that changes printed text prepares its own files. It does not publish anything.

1. Before the first edit, run `npm run restore:pdf`. The next steps need all the released files, the archived map included.
2. Edit the source and run `npm run build:site`. When a listed fact changes, update `scripts/download-facts.json` too.
3. Remake only the files whose text changed. Each run gives new digests even for the same text.

   ```sh
   npm run print:pdf -- docs/decision.pdf   # without a name: all three
   npm run build:briefing                   # when the briefing changed
   cp .cache/build/standalone/courses/ai-sdlc/slides/training/briefing.pptx training/briefing.pptx
   ```

4. Look at every page of the remade files: the heading at the top, tables, page breaks, nothing cut off. Open the PPTX in PowerPoint or LibreOffice and look at every slide: no check sees text that runs off a slide.
5. Compare the text: `node scripts/check-downloads.ts`. Use this form here: `npm run check:downloads` restores first and stops on the new digests.
6. Record the digests and move the links to a new tag, `guide-pdf-YYYYMMDD` (add `-2` if that day has a release already). Then carry the links to the built pages and record new addresses.

   ```sh
   node scripts/prepare-release.ts guide-pdf-20261231
   npm run format:write       # the new tag changes the width of a table in the reading map
   npm run build:site
   npm run record:addresses   # after prepare-release.ts, which adds a new file to the release
   ```

7. Run `npm run check`. It passes before the release exists, because all the files are local and match the digests. CI has no local files. Until the release is published, its job `Lint, unit tests, links and downloads` stops at `restore:pdf`, the first step of `test:site`: the static checks before it pass, and `lint:css`, the unit tests, `test:builds`, `check:site`, `check:links` and the download checks do not run there. Only your local run covers them, so hand its result over with the commit.
8. Commit the sources, the built pages, `README.md`, `404.html` and the reading map (step 6 moves their links too), `scripts/pdf-release.json`, `scripts/published-addresses.json`, `scripts/published-chapter-addresses.json` and `scripts/download-facts.json`. Give the coordinator the commit, the tag and all the files named in `scripts/pdf-release.json`, the unchanged ones too: every link uses one tag.

### Publish a release

Only the coordinator who merges the branch publishes, one branch at a time.

1. Check that the branch started from the release now in `main`. If `main` has a newer tag, the branch merges `main`, keeps the `main` version of `scripts/pdf-release.json` and of the release links, moves its local downloads out of the tree and repeats the preparation from step 1 with a new tag.
2. In the branch, with the handed-over files in place, run `npm run restore:pdf`: the digests must match the commit under review.
3. After the review, publish the files:

   ```sh
   gh release create guide-pdf-20261231 --target main --title "Guide PDF editions of 2026-12-31" \
     --notes "PDF and PowerPoint editions of the guide" \
     docs/decision.pdf docs/operating-model.pdf training/briefing.pdf training/briefing.pptx downloads/knowledge-map.pdf
   ```

4. Check the release: remove the local copies of the files and run `npm run restore:pdf`. It downloads every file from the address the pages link to and compares the digest.
5. Merge when it passes. The release comes first, so that a merged page never links a missing file.

Never replace the files of a published release or reuse its tag: a correction gets a new tag. Keep the old releases, because readers have direct links to them. Browser bookmarks of the old site addresses go through `404.html`.

## Checks

| Command                                              | What it proves                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                       | Page scripts pass ESLint; every page passes html-validate (`.htmlvalidate.json`: lowercase doctype and self-closed void elements are accepted, scrollable tables may use `role="region"`, ids may start with a digit)                                                                                                                                                                  |
| `npm run test:unit`                                  | The link and download checks reject broken links, changed dates and prices, unprinted text, a lost heading and a damaged PowerPoint copy; a release is prepared before it is published; the README table matches `examples/order-address/cases.json`; Dependabot covers every pinned ecosystem; no published address is lost; the local server answers like GitHub Pages (`node:test`) |
| `npm run check:site`                                 | Every root page equals its build from `courses/ai-sdlc`, and no root page is left unbuilt without being listed                                                                                                                                                                                                                                                                         |
| `npm run test:builds`                                | The briefing PowerPoint and the voice tools build and fail as they should (need `ffmpeg`)                                                                                                                                                                                                                                                                                              |
| `npm run check:links`                                | Every internal link, image, fragment and legacy bookmark resolves; in a relative link, a fragment in a Markdown file must be one of its headings (as GitHub numbers them), or a line such as `file.md?plain=1#L10` of its source view                                                                                                                                                  |
| `npm run check:downloads`                            | Every PDF and PPTX starts with the heading of its page, every text block of the HTML is in it and every line of it is in the HTML; the listed dated facts and the order rule are in both                                                                                                                                                                                               |
| `npm run test:e2e`                                   | The order example, its no-JS fallback, the stage map, return routes, 320 px layout and table access work in Chromium; every published address opens with and without JavaScript, and every page opens from the disk; every page passes axe-core                                                                                                                                        |
| `npm run test:a11y`                                  | Only the axe-core part of the browser scenarios: every page, WCAG 2.0-2.2 A and AA and best practices; there is no list of accepted violations                                                                                                                                                                                                                                         |
| `npm run check`                                      | All publication checks above; the OneScript and BSL Language Server checks run in a separate CI job                                                                                                                                                                                                                                                                                    |
| `npm run measure:page -- <url> --output-path=<file>` | Lighthouse with its mobile profile, as JSON; not a check. Serve the pages with `npm run serve`, set `CHROME_PATH` to the Chromium of Playwright and compare the medians of three runs                                                                                                                                                                                                  |
| `npm run print:pdf`                                  | Reprints `training/briefing.pdf`, `docs/decision.pdf` and `docs/operating-model.pdf` from their HTML, or only the files named after `--`; not a check                                                                                                                                                                                                                                  |
| `oscript examples/order-address/test.os`             | The warning decision matches all three rows of `cases.json`, expanded into six input combinations including ordinary spaces; needs [OneScript](https://github.com/EvilBeaver/OneScript/releases) 2.2.0. CI also runs BSL Language Server on `examples/order-address/`; neither executes the document form or proves posting on the 1C platform                                         |

If the standard Playwright browser cannot be installed locally, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/absolute/path/to/chromium` selects an existing Chromium for browser tests and PDF printing. Record its version with the local result; CI still installs the browser pinned by Playwright.

Dependabot (`.github/dependabot.yml`) proposes one grouped pull request a week for GitHub Actions and one for npm. It does not update the OneScript and BSL Language Server versions in `.github/workflows/ci.yml` or the Node.js version in `.node-version`: change those, and the two `*_SHA256` values next to them, by hand. `typescript` stays on version 6 because typescript-eslint and `tools/lib/browser.ts` need its JavaScript API; `typescript-compiler` is TypeScript 7, which checks the types, and is also updated by hand.

A separate CI job scans the files for secrets with [gitleaks](https://github.com/gitleaks/gitleaks) and the rules in `.gitleaks.toml`. To run the same scan locally: `gitleaks dir --config .gitleaks.toml --redact .`

The last line of every page has the date of the last check of all links: change `LINKS_CHECKED_ON` in `courses/ai-sdlc/site/page-facts.ts` and the same line of `404.html` only after such a check. External links do not gate pull requests: some sources are Russian sites that block or slow down CI runners. A manual run of [lychee](https://github.com/lycheeverse/lychee) (`.github/workflows/links.yml`, `gh workflow run links.yml`) reports broken ones in the HTML pages and the README; it skips astra.ru and code.1c.ai, which time out or refuse connections from GitHub runners on some runs. Check all of them before a release:

```sh
lychee --no-progress './**/*.html' README.md
```

Two checks carry exceptions that JSON files cannot comment on, so their reasons live here:

- `test:unit` excludes `**/*.browser.ts` from the coverage count: that code runs in a `vm` without a
  coverage counter, so it reads 0–9 % even though its own unit tests execute it. Without the
  exclusion the count falls below the floors of `test:unit` (lines, branches, functions) and the gate fails.
- `overrides` in `package.json` pin `image-size` 2.3.0 and `deepmerge-ts` 8.0.2. Their parents
  (`pptxgenjs` 4.0.1 and `eslint-plugin-functional` 10.0.1, both the current versions) request
  `image-size` ^1.2.1 and `deepmerge-ts` ^7.1.5, which fall into the ranges fixed by 2.0.3 and
  8.0.0. A clean install without the overrides reports four high `npm audit` vulnerabilities —
  two `image-size` advisories (GHSA-5p2g-fcmc-qvqq, GHSA-w3rx-r6r6-pgpr) and one `deepmerge-ts`
  stack-exhaustion advisory — and `npm audit` with the overrides reports none.

## Pull requests

- Describe new requirements as an OpenSpec change in `openspec/changes/` first. The pull request that completes it moves the requirements to `openspec/specs/` (`openspec archive`) and deletes the finished plan: the history stays in Git.
- Use Conventional Commits.
- The maintainer runs `npm run check` on the last commit, also for a pull request of Dependabot, and merges after it passes and the diff is reviewed under the rules in [REVIEW.md](REVIEW.md). CI and CodeQL do not start by themselves: a pull request does not repeat the local run. `gh workflow run ci.yml --ref <branch>` runs what the computer cannot, for example the 1C job after a change in `examples/order-address/`; `gh workflow run codeql.yml --ref <branch>` runs the security analysis.
- Use synthetic data only. See [SECURITY.md](SECURITY.md).

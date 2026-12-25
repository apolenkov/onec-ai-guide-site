# Contributing

## Edit and preview

The pages in the repository root are built from `courses/ai-sdlc/site/`: texts in `guide/pages/`, drawings in `guide/components/`, styles in `guide/styles/`. Do not edit a built page by hand: change its source, run `npm run build:site` and commit both. GitHub Pages serves the repository root of `main`. `npm run check:site` fails when a root page differs from its build or when a page is neither built nor listed in `keptFiles` in `courses/ai-sdlc/site/build-config.ts`. `404.html` is the one page kept by hand.

The publication list is the data in `build-config.ts`: the pages of the guide, the former addresses, the addresses of the course that lead to the example on GitHub (`courseMoves`), copied files, kept files, folders that pages may open on GitHub, and the allowed extensions. `publication/publication-guard.ts` stops the build on a file outside the list, on an unknown extension, on a link to an unpublished file of the site or of this repository, and on a path of a local machine or an internal number.

```sh
npm ci
npx playwright install chromium
npm run build:site   # sources → root pages
npm run serve        # http://127.0.0.1:4173/
```

- **Pictures first.** A stage shows one scene in three parts and at most 110 words; a test counts them. The limits of the other pages are in `guide-pages.test.ts`.
- **A fact has a source and a date.** It stands on `sources.html`; what nobody checked is marked on the page.
- **Terminal output is from a real run.** `guide/start-page-run.ts` changes only after its commands are run again.
- **Keep URLs and ids stable.** Readers bookmark pages and fragments. `scripts/published-addresses.json` and, for the pages under `docs/`, `scripts/published-chapter-addresses.json` list every published page, id and old PDF path. When a page goes away, name its new place in `moves` of `publication/moved-pages.ts`: the build stops without it, and the old address becomes a small page that leads there. A subject that left the repository stays in `courseMoves` of `build-config.ts` and leads to the example on GitHub; no other repository takes a page outside the site. After adding a page or an id, run `npm run record:addresses`: it only adds addresses, and stops when a recorded one is gone. Do not edit the list by hand.

## Former downloads

The PDF and PowerPoint editions of the former guide stay in the GitHub releases as they were published. They are not remade, replaced or removed: readers have direct links to them. `scripts/pdf-release.json` holds the tag and the digests of the last release, and `404.html` leads each old address on the site to its file there.

## Checks

| Command                                              | What it proves                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                       | Scripts pass ESLint; every page passes html-validate (`.htmlvalidate.json`: lowercase doctype and self-closed void elements are accepted, ids may start with a digit)                                                                                                                                                                               |
| `npm run test:unit`                                  | Pages keep their number of words, their order and their links; the installation shows its recorded run in full; the README table matches `examples/order-address/cases.json`; the link check rejects broken links; no published address is lost; the local server answers like GitHub Pages; Dependabot covers every pinned ecosystem (`node:test`) |
| `npm run check:site`                                 | Every root page equals its build from `courses/ai-sdlc/site`, and no root page is left unbuilt without being listed                                                                                                                                                                                                                                 |
| `npm run check:links`                                | Every internal link, image and fragment resolves; in a relative link, a fragment in a Markdown file must be one of its headings (as GitHub numbers them), or a line such as `file.md?plain=1#L10` of its source view                                                                                                                                |
| `npm run test:e2e`                                   | The way through the guide with a mouse and with the keyboard, both at 1440 px and at 360 px with text of 160 % no page scrolls sideways, every page passes axe-core, every published address leads to its new page with and without JavaScript, no page has an empty strip above its header, and every page opens from the disk                     |
| `npm run test:a11y`                                  | Only the axe-core part of the browser scenarios: WCAG 2.0-2.2 A and AA and best practices; there is no list of accepted violations                                                                                                                                                                                                                  |
| `npm run check`                                      | All checks above; the OneScript and BSL Language Server checks run in a separate CI job                                                                                                                                                                                                                                                             |
| `npm run measure:page -- <url> --output-path=<file>` | Lighthouse with its mobile profile, as JSON; not a check. Serve the pages with `npm run serve`, set `CHROME_PATH` to the Chromium of Playwright and compare the medians of three runs                                                                                                                                                               |
| `oscript examples/order-address/test.os`             | The warning decision matches all three rows of `cases.json`, expanded into six input combinations including ordinary spaces; needs [OneScript](https://github.com/EvilBeaver/OneScript/releases) 2.2.0. CI also runs BSL Language Server on `examples/order-address/`; neither executes the document form or proves posting on the 1C platform      |

If the standard Playwright browser cannot be installed locally, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/absolute/path/to/chromium` selects an existing Chromium for browser tests. Record its version with the local result; CI still installs the browser pinned by Playwright.

Dependabot (`.github/dependabot.yml`) proposes one grouped pull request for GitHub Actions and npm together on the 1st and 15th of each month. It does not update the OneScript and BSL Language Server versions in `.github/workflows/ci.yml` or the Node.js version in `.node-version`: change those, and the two `*_SHA256` values next to them, by hand. `typescript` stays on version 6 because typescript-eslint and `tools/lib/browser.ts` need its JavaScript API; `typescript-compiler` is TypeScript 7, which checks the types, and is also updated by hand.

The pre-commit hook scans the staged changes for secrets with [gitleaks](https://github.com/gitleaks/gitleaks) and the rules in `.gitleaks.toml`, so gitleaks must be installed. A separate CI job scans all files. To run that scan locally: `gitleaks dir --config .gitleaks.toml --redact .`

`sources.html` has the date of the last check of the sources: change it only after such a check. External links do not gate pull requests: some sources are Russian sites that block or slow down CI runners. A manual run of [lychee](https://github.com/lycheeverse/lychee) (`.github/workflows/links.yml`, `gh workflow run links.yml`) reports broken ones in the HTML pages and the README; it skips astra.ru and code.1c.ai, which time out or refuse connections from GitHub runners on some runs. Check all of them before a release:

```sh
lychee --no-progress './**/*.html' README.md
```

Two checks carry exceptions that JSON files cannot comment on, so their reasons live here:

- `test:unit` excludes `**/*.browser.ts` from the coverage count: that code runs in a `vm` without a
  coverage counter, so it reads 0–9 % even though its own unit tests execute it. Without the
  exclusion the count falls below the floors of `test:unit` (lines, branches, functions) and the gate fails.
- `overrides` in `package.json` pin `deepmerge-ts` 8.0.2. Its parent, `eslint-plugin-functional` 10.0.1 (the current
  version), requests ^7.1.5, which falls into the range of a stack-exhaustion advisory fixed by 8.0.0.

## Pull requests

- Describe new requirements as an OpenSpec change in `openspec/changes/` first. The pull request that completes it moves the requirements to `openspec/specs/` (`openspec archive`) and deletes the finished plan: the history stays in Git.
- Use Conventional Commits.
- The maintainer runs `npm run check` on the last commit, also for a pull request of Dependabot, and merges after it passes and the diff is reviewed under the rules in [REVIEW.md](REVIEW.md). CI and CodeQL do not start by themselves: a pull request does not repeat the local run. `gh workflow run ci.yml --ref <branch>` runs what the computer cannot, for example the 1C job after a change in `examples/order-address/`. The CodeQL workflow is disabled on GitHub: the security analysis runs only after `gh workflow enable codeql.yml`, then `gh workflow run codeql.yml --ref <branch>`.
- Use synthetic data only. See [SECURITY.md](SECURITY.md).

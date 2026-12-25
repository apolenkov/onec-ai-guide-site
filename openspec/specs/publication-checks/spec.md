# publication-checks Specification

## Purpose

Gate every change to the published guide: pages equal their build, links and addresses resolve, layout and accessibility hold on every page, no secret or internal string is published.

## Requirements

### Requirement: Every change is checked before publication

The maintainer SHALL run all checks on the last commit of a pull request before the merge. CI SHALL start by hand only, for the checks that `npm run check` does not have; CodeQL SHALL start by hand and once a week, not on a push. The checks SHALL include script lint, HTML validation, unit tests, the comparison of the pages with their build, internal link and fragment checks and browser scenarios. A failure in any of them SHALL stop the merge.

#### Scenario: A change breaks an internal anchor

- **WHEN** a pull request removes an id that another page links to
- **THEN** the link check fails and names the source file and the missing fragment.

#### Scenario: A change renames a heading that a Markdown link points to

- **WHEN** a relative link in a Markdown file points to the fragment of a renamed heading
- **THEN** the link check fails and names the source file, the line and the missing fragment.

#### Scenario: An external source stops answering

- **WHEN** an external page linked from an HTML page or the README stops answering, and it is not on astra.ru or code.1c.ai
- **THEN** the manual link run fails and names the file and the link, and the merge is not blocked.

#### Scenario: A pull request gets a new commit

- **WHEN** a pull request is opened or gets a new commit
- **THEN** the pull request starts neither CI nor CodeQL, and the maintainer merges only after all checks pass on this commit.

### Requirement: Pages equal their build

Every page, style and script in the root SHALL equal its build from `courses/ai-sdlc/site`. Only `404.html` SHALL be kept by hand. A page SHALL weigh at most 120 KB. A built page SHALL be marked as generated in `.gitattributes`; a page written by hand SHALL NOT.

#### Scenario: A built page is edited by hand

- **WHEN** a page in the root differs from its build, or a page is neither built nor listed as kept by hand
- **THEN** `npm run check:site` fails and names the file.

### Requirement: Only listed files and texts are published

The build SHALL stop on a file outside the publication list, on a link to an unpublished file of the site or of this repository, on a path of a local machine and on an internal number.

#### Scenario: An internal number gets into a page

- **WHEN** the text of a page has an internal number
- **THEN** the build stops and names the page and the number.

### Requirement: Secrets do not reach a commit

The pre-commit hook SHALL scan the staged changes with gitleaks, and a CI job SHALL scan all files. A finding SHALL stop the commit or the job and SHALL NOT be printed in full.

#### Scenario: A token is staged

- **WHEN** a staged file has a token
- **THEN** the commit stops, and the report hides the token.

### Requirement: Published addresses are recorded

The repository SHALL record the published addresses in `scripts/published-addresses.json` and, for the pages under `docs/`, in `scripts/published-chapter-addresses.json`: every page with its ids and the old PDF paths. The recording command SHALL only add addresses. A recorded page that is not built any more and has no new place SHALL stop the build.

#### Scenario: A page gets a new address

- **WHEN** a page or an id is not in the list
- **THEN** the unit tests fail and name the recording command.

#### Scenario: A page is removed

- **WHEN** a recorded page is removed without a new place
- **THEN** the build stops and names the address.

### Requirement: Recorded addresses open

Over HTTP every recorded address SHALL show its place or lead to the new page, with JavaScript and without it. From the disk every page and its links SHALL open. The redirect of an old PDF address is not expected there.

#### Scenario: A reader opens an old bookmark

- **WHEN** the reader opens a recorded page with an id, with JavaScript or without it
- **THEN** the new page opens, or the link to it is in the window.

#### Scenario: A reader opens an old PDF address

- **WHEN** the reader opens the former address of a PDF under the project path
- **THEN** the 404 page of the site redirects to the release, and without JavaScript the reader picks the file from its list.

### Requirement: Every page passes the accessibility check

The browser scenarios SHALL run axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules and its best practices on every page of the guide with every closed block opened, at 1440 CSS pixels and at 360 CSS pixels with text of 160 percent. Any violation SHALL fail the run; there is no list of known violations.

#### Scenario: A change adds a violation

- **WHEN** a page gets a violation
- **THEN** the check fails and names the page, the rule and the element.

### Requirement: Every page fits the screen

The browser scenarios SHALL fail when a page scrolls sideways at 1440 CSS pixels or at 360 CSS pixels with text of 160 percent, or when a heading or a button stands outside the screen.

#### Scenario: A picture is wider than a phone

- **WHEN** a block does not fit 360 CSS pixels
- **THEN** the check fails and names the page.

### Requirement: Words are short and have no invisible marks

No page SHALL have a soft hyphen or another invisible mark inside its words, because a reader copies it with the text. A word of the guide SHALL have at most 15 letters, so that it fits its box on a phone with large text. A longer name of 1C or a path SHALL have places where the line may end, marked with `<wbr>`; they add neither a hyphen nor a sign to the copied text.

#### Scenario: A page gets a soft hyphen

- **WHEN** a page in the root has a soft hyphen or a word joiner
- **THEN** the unit test fails and names the page.

#### Scenario: An author uses a long word

- **WHEN** a page of the guide has a word of more than 15 letters without a place to end the line
- **THEN** the unit test fails and names the page and the word.

### Requirement: The README explains the example and the checks

The README SHALL start with the order example as request, agreed rule and expected outcomes. It SHALL include the repository layout, the local preview and check commands, and a link to the security policy.

#### Scenario: A reviewer reads the README without opening the site

- **WHEN** a reviewer reads the first screen of the README
- **THEN** they can state what the example checks and which command verifies it.

### Requirement: Pinned dependencies are refreshed by reviewable pull requests

The repository SHALL configure Dependabot version updates for GitHub Actions and for npm in `.github/dependabot.yml`, on the 1st and 15th of each month as one grouped branch across ecosystems, so that pinned action commits and exact package versions do not go stale unnoticed. Each update SHALL arrive as a pull request that passes the same checks as any other before the merge.

#### Scenario: A pinned action or package has a new release

- **WHEN** a new release of a pinned GitHub Action or npm package appears
- **THEN** Dependabot proposes it in the one grouped pull request of the next scheduled run, and the maintainer runs the ordinary checks on it.

#### Scenario: A new ecosystem is pinned without an updater

- **WHEN** the repository has workflow files or an npm lockfile but `.github/dependabot.yml` lacks the matching ecosystem, or its entry does not follow that schedule and group
- **THEN** the unit tests fail and name the ecosystem.

### Requirement: Workflow actions are pinned and tokens are read-only

GitHub Actions referenced by the repository workflows SHALL be pinned to full commit SHAs with a version comment, and workflows SHALL request only the permissions they need with repository contents read-only; no workflow SHALL rely on a mutable action tag or a write-capable default token.

#### Scenario: A workflow adds an unpinned action

- **WHEN** a workflow references a GitHub Action by a mutable tag or branch instead of a full commit SHA
- **THEN** the change is rejected until the action is pinned to a commit SHA.

#### Scenario: A workflow requests unnecessary write access

- **WHEN** a workflow requests write permission for repository contents that its checks do not need
- **THEN** the permission is reduced to read-only.

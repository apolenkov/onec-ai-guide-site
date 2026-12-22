# publication-checks Specification

## Purpose

Gate every change to the published guide: internal links and fragments resolve, downloads agree with their HTML, and the order example and published routes behave as described.

## Requirements

### Requirement: Every change is checked before publication

Every pull request and every manual dispatch of CI SHALL run script lint, HTML validation, unit tests of the checks, internal link and fragment checks, download consistency checks and browser scenarios. A failure in any of them SHALL fail the run.

#### Scenario: A change breaks an internal anchor

- **WHEN** a pull request removes an id that another page links to
- **THEN** the link check fails and names the source file and the missing fragment.

#### Scenario: A change renames a heading that a Markdown link points to

- **WHEN** a pull request renames or removes a heading of a Markdown file while a relative link in the same or another Markdown file points to its fragment
- **THEN** the link check fails and names the source file, the line and the missing fragment.

#### Scenario: A price changes only in the HTML

- **WHEN** a dated fact listed for a download changes in its HTML chapter but not in the PDF or DOCX, including a digit added in front of a price or a date
- **THEN** the download check fails and names the file and the fact.

#### Scenario: A download loses the agreed order rule

- **WHEN** a current DOCX or PPTX download no longer contains the warning-only rule listed in its download facts
- **THEN** the download check fails and names the missing rule and the file.

#### Scenario: A sentence changes only in the HTML of a printed edition

- **WHEN** a paragraph, list item, table cell or subheading of a chapter is added, changed or removed, its text does not repeat elsewhere in the printed part of the chapter, and its PDF is not reprinted
- **THEN** the download check fails and names the PDF and the text that differs: the HTML file and line of text missing from the PDF, or the PDF line missing from the HTML.

#### Scenario: An external source stops answering

- **WHEN** an external page linked from an HTML page or the README stops answering, and it is not on astra.ru or code.1c.ai
- **THEN** the manual link run fails and names the file and the link, and pull requests are not blocked.

### Requirement: The current PDFs can be reprinted

The repository SHALL contain a command that prints `training/briefing.pdf` from `training/briefing.html` with the page's own print styles and prints `docs/decision.pdf` and `docs/operating-model.pdf` from their combined HTML chapter parts with a versioned guide print layout. The printed guides SHALL exclude chapter navigation and preserve the content blocks checked against the HTML.

#### Scenario: A current printed edition changes

- **WHEN** the maintainer runs `npm run print:pdf` after editing the briefing or a printed guide chapter
- **THEN** all three current PDFs are printed from the repository HTML and the download check passes.

### Requirement: The order example behaves as the guide describes

The order example SHALL model three business cases: posting with an address without a warning, posting without an address with a warning and no additional user answer, and saving a draft without a warning. It SHALL NOT require confirmation or cancellation choices for the empty-address case. The page SHALL describe these as expected results of a teaching model, not as evidence that a document was posted on 1C. Without JavaScript the page SHALL show the same rules as text.

#### Scenario: The manager posts an order without an address

- **WHEN** the address is empty and the action is posting
- **THEN** the model shows the warning and the expected successful posting result without a further user decision, and asks the reader to verify the actual form and saved result on the platform.

#### Scenario: A reader has JavaScript disabled

- **WHEN** the practice page loads without JavaScript
- **THEN** the controls stay hidden and the fallback paragraph describes all three business cases without a confirmation step.

### Requirement: Published routes keep working

Legacy fragments on the landing page SHALL lead to their new pages. A chapter opened from a stage or a landing-page section SHALL offer a return link to the same place. Every page SHALL fit a 320 CSS pixel viewport without horizontal page scrolling.

#### Scenario: A reader returns from a chapter

- **WHEN** the reader opens a chapter from a stage of the map and follows its return link
- **THEN** the map opens at the same stage.

#### Scenario: A chapter address carries an unknown return parameter

- **WHEN** a chapter opens with a `stage` or `from` value the site does not know
- **THEN** the chapter links stay unchanged and no script from the address runs.

### Requirement: The README explains the example and the checks

The README SHALL start with the order example as request, agreed rule and expected outcomes that match the page. It SHALL include an English summary, the repository layout, the local preview and check commands, and a link to the security policy.

#### Scenario: A reviewer reads the README without opening the site

- **WHEN** a reviewer reads the first screen of the README
- **THEN** they can state what the example checks and which command verifies it.

### Requirement: Pinned dependencies are refreshed by reviewable pull requests

The repository SHALL configure Dependabot version updates for GitHub Actions and for npm in `.github/dependabot.yml`, monthly and grouped per ecosystem, so that pinned action commits and exact package versions do not go stale unnoticed. Each update SHALL arrive as a pull request that runs the same checks as any other.

#### Scenario: A pinned action or package has a new release

- **WHEN** a new release of a pinned GitHub Action or npm package appears
- **THEN** Dependabot proposes one grouped pull request for its ecosystem within the month, and the ordinary checks run on it.

#### Scenario: A new ecosystem is pinned without an updater

- **WHEN** the repository has workflow files or an npm lockfile but `.github/dependabot.yml` lacks the matching ecosystem, or its entry is not monthly and grouped
- **THEN** the unit tests fail and name the ecosystem.

### Requirement: Workflow actions are pinned and tokens are read-only

GitHub Actions referenced by the repository workflows SHALL be pinned to full commit SHAs with a version comment, and workflows SHALL request only the permissions they need with repository contents read-only; no workflow SHALL rely on a mutable action tag or a write-capable default token.

#### Scenario: A workflow adds an unpinned action

- **WHEN** a workflow references a GitHub Action by a mutable tag or branch instead of a full commit SHA
- **THEN** the change is rejected until the action is pinned to a commit SHA.

#### Scenario: A workflow requests unnecessary write access

- **WHEN** a workflow requests write permission for repository contents that its checks do not need
- **THEN** the permission is reduced to read-only.

### Requirement: Downloads carry the headings and text of their page

Every current PDF and PPTX download SHALL start with the first-level heading of its first HTML page. The Title field of a PDF SHALL be that heading or the title of the page. The PowerPoint copy of the briefing SHALL be compared with the briefing page in both directions, as the PDFs are: headings, numbers, dates and all other text.

#### Scenario: A guide is printed without its heading

- **WHEN** a PDF does not start with the heading of its chapter, or its Title field is empty
- **THEN** the download check fails and names the PDF and the missing heading or field.

#### Scenario: The PowerPoint copy differs from the page

- **WHEN** a number, a date or a slide heading of the PowerPoint copy differs from the briefing page
- **THEN** the download check fails and names the file and the text that differs.

#### Scenario: A download is damaged

- **WHEN** a listed download is missing or cannot be read
- **THEN** the download check fails and names the file.

### Requirement: A release is prepared before it is published

The repository SHALL contain a command that records the digests of the local downloads and moves the release links in the sources to a new tag, without uploading anything. The local checks SHALL pass with these digests before the release is published. The command SHALL refuse a changed archived file. The coordinator SHALL publish the release before merging the branch and SHALL NOT replace the files of a published release.

#### Scenario: A branch reprints a guide

- **WHEN** the branch has all the release files locally, records them under a new tag and rebuilds the pages
- **THEN** the restore check passes without downloading anything.

#### Scenario: A page keeps the previous release link

- **WHEN** a page that must link a download still has the link of another tag
- **THEN** the restore check fails and names the page and the expected link.

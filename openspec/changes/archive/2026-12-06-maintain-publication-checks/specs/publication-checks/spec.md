## MODIFIED Requirements

### Requirement: Every change is checked before publication

Every pull request and every push to `main` SHALL run script lint, HTML validation, unit tests of the checks, internal link and fragment checks, download consistency checks and browser scenarios. A failure in any of them SHALL fail the run.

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
- **THEN** the weekly link run fails and names the file and the link, and pull requests are not blocked.

## ADDED Requirements

### Requirement: Pinned dependencies are refreshed by reviewable pull requests

The repository SHALL configure Dependabot version updates for GitHub Actions and for npm in `.github/dependabot.yml`, monthly and grouped per ecosystem, so that pinned action commits and exact package versions do not go stale unnoticed. Each update SHALL arrive as a pull request that runs the same checks as any other.

#### Scenario: A pinned action or package has a new release

- **WHEN** a new release of a pinned GitHub Action or npm package appears
- **THEN** Dependabot proposes one grouped pull request for its ecosystem within the month, and the ordinary checks run on it.

#### Scenario: A new ecosystem is pinned without an updater

- **WHEN** the repository has workflow files or an npm lockfile but `.github/dependabot.yml` lacks the matching ecosystem, or its entry is not monthly and grouped
- **THEN** the unit tests fail and name the ecosystem.

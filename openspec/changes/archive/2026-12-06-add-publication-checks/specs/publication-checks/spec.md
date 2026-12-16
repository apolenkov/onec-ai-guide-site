## ADDED Requirements

### Requirement: Every change is checked before publication

Every pull request and every push to `main` SHALL run script lint, HTML validation, unit tests of the checks, internal link and fragment checks, download consistency checks and browser scenarios. A failure in any of them SHALL fail the run.

#### Scenario: A change breaks an internal anchor

- **WHEN** a pull request removes an id that another page links to
- **THEN** the link check fails and names the source file and the missing fragment.

#### Scenario: A price changes only in the HTML

- **WHEN** a dated fact listed for a download changes in its HTML chapter but not in the PDF or DOCX, including a digit added in front of a price or a date
- **THEN** the download check fails and names the file and the fact.

#### Scenario: A sentence changes only in the HTML of a printed edition

- **WHEN** a paragraph, list item, table cell or subheading of a chapter is added, changed or removed, its text does not repeat elsewhere in the printed part of the chapter, and its PDF is not reprinted
- **THEN** the download check fails and names the PDF and the text that differs: the HTML file and line of text missing from the PDF, or the PDF line missing from the HTML.

#### Scenario: An external source stops answering

- **WHEN** an external page linked from an HTML page or the README stops answering, and it is not on astra.ru or code.1c.ai
- **THEN** the weekly link run fails and names the file and the link, and pull requests are not blocked.

### Requirement: The briefing PDF can be reprinted

The repository SHALL contain a command that prints `training/briefing.pdf` from `training/briefing.html` with the page's own print styles.

#### Scenario: The briefing text changes

- **WHEN** the maintainer runs `npm run print:pdf` after editing the briefing
- **THEN** `training/briefing.pdf` is printed from the edited page and the download check passes.

### Requirement: The order example behaves as the guide describes

The order example SHALL show a warning before posting an order without an address, post the order after confirmation, leave a new order unposted after cancellation, and save a draft without a warning. Without JavaScript the page SHALL show the same rules as text.

#### Scenario: The manager cancels posting

- **WHEN** the address is empty, the action is posting and the manager cancels
- **THEN** the result says the order is not posted and the check asks to verify that no new movements exist.

#### Scenario: A reader has JavaScript disabled

- **WHEN** the practice page loads without JavaScript
- **THEN** the controls stay hidden and the fallback paragraph describes all four outcomes.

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

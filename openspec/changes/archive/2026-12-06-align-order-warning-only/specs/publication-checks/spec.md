## RENAMED Requirements

- FROM: `### Requirement: The briefing PDF can be reprinted`
- TO: `### Requirement: The current PDFs can be reprinted`

## MODIFIED Requirements

### Requirement: Every change is checked before publication

Every pull request and every push to `main` SHALL run script lint, HTML validation, unit tests of the checks, internal link and fragment checks, download consistency checks and browser scenarios. A failure in any of them SHALL fail the run.

#### Scenario: A change breaks an internal anchor

- **WHEN** a pull request removes an id that another page links to
- **THEN** the link check fails and names the source file and the missing fragment.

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

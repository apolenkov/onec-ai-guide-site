# guide-publication Specification

## Purpose

Keep the texts of the guide accurate and usable: open access, dated evidence, one rule of choice, actionable practice, safe release recovery, downloads that agree with the pages, and stated licenses. How the pages look and lead is in `guide-pages`; what the chapters must teach is in `research-library`.

## Requirements

### Requirement: Open access to the guide

The guide SHALL have one public address, open without an account on a phone and on a computer. The home page SHALL list every page, the briefing, the printed editions and the measurement sheet.

#### Scenario: A reader gets the link

- **WHEN** a reader opens the public address in a fresh browser
- **THEN** the reader can read the pages, follow the original sources and download the briefing and the measurement sheet.

### Requirement: Safe release recovery guidance

The guide SHALL distinguish code rollback from restoring an information base. The page about roles and its PDF SHALL explain how the team accounts for documents created after a backup before restoring that backup.

#### Scenario: A new order was entered before a failed release was detected

- **WHEN** the release operator reads the recovery section on the page or in the PDF
- **THEN** the instructions call for stopping affected operations, preserving the current state, coordinating new documents with the administrator and process owner, and checking affected documents and registers after recovery.

### Requirement: Current evidence and access comparison

The published guide SHALL distinguish 1C:EDT access, paid API access, actual measurements, and provider estimates. Key comparisons SHALL carry a date and a direct link to the primary evidence.

#### Scenario: A director compares the ways to use 1C:Workmate

- **WHEN** the director reads the comparison or its download
- **THEN** they can see the date and 1C:ITS condition for EDT access, the announced API beta date, the three API levels with dated VAT-inclusive prices, term, and usage limits.

#### Scenario: A page or a slide states a number

- **WHEN** the home page or a slide states a number, a date or a product capability
- **THEN** a link to an open primary source is one click away, and the value matches the source.

#### Scenario: A reader follows the evidence for time and quality

- **WHEN** the reader sees the integrator case or the benchmark results
- **THEN** each occurrence distinguishes recorded time from expert estimates, identifies the integrator's project estimate as such, and identifies the EDT and API results as separate runs.

### Requirement: Actionable practice and measurement

The guide SHALL link to the exact acceptance checks for the warning-only teaching example. It SHALL state that an empty address triggers an informational warning and does not require an additional user answer or override other validation. The baseline platform cases SHALL use a previously saved, unposted order and distinguish expected results from executed checks. Metrics SHALL define a consistent selection of tasks and distinguish an unresolved failed release from recovery.

#### Scenario: A developer follows the reference for the empty address

- **WHEN** they open the full test card or try the example
- **THEN** T2 requires a warning and posting without an additional answer, the expected saved state is explicit, and platform execution is not inferred from the browser or OneScript model.

#### Scenario: Some released tasks are still under observation

- **WHEN** the team calculates the 14-day task defect rate
- **THEN** the numerator and denominator use the same completed observation cohort and an empty cohort has no percentage.

### Requirement: The option choice always has a result

The decision chapter, the option sheet and its filled sample SHALL use one rule with three results: the allowed options, the allowed options with a possible gain, and the chosen option with its reason. Only the answers about the release method and the permitted data SHALL forbid options. Keeping the current way of work without AI SHALL be always allowed and SHALL be chosen when no allowed option offers a gain.

#### Scenario: The former rule left no option

- **WHEN** a team loses time searching the code, releases by hand from the Configurator and may send materials to an agreed service, without an HTTPS integration or an internal model
- **THEN** options А, Г and Д are allowed, no gain is expected and Д is chosen.

#### Scenario: The teaching order

- **WHEN** a team loses time on clarifications, releases by hand from the Configurator and may send only the anonymised text of a request
- **THEN** options А, Г and Д are allowed, a gain is possible for А and Г, and А is chosen because the text assistant is already agreed and there is no internal model.

#### Scenario: Neither code nor text may leave the company

- **WHEN** a team loses time on clarifications, may send neither code nor the text of a request and has no internal model
- **THEN** options Г and Д are allowed, no gain is expected and Д is chosen.

#### Scenario: Several options offer a gain

- **WHEN** more than one allowed option offers a gain
- **THEN** the rule prefers the option whose conditions are already confirmed and which changes the work least, and the chapter names the order of comparison.

### Requirement: The answer matrix is published and checked

The decision chapter SHALL show a matrix of every answer and option, including the answer about the queue for the test base. A test SHALL compare every combination of answers and conditions with expected results that are written separately from the rule.

#### Scenario: An editor changes one cell of the matrix

- **WHEN** a cell of the matrix no longer agrees with the expected results
- **THEN** the test fails and names the combination of answers.

### Requirement: Teaching results are expected results of their own task

The order figure on the landing page SHALL name its result as expected. A training task about another object SHALL state the expected results for the action of that object.

#### Scenario: A reader looks at the order figure

- **WHEN** a reader or a screen reader reaches the last block of the figure
- **THEN** it describes what should happen on the test base and does not claim that a check was run.

#### Scenario: A reader takes the phone task

- **WHEN** a reader plans the first session for a warning about an empty phone of a counterparty
- **THEN** the expected results describe saving the counterparty, not posting a document.

### Requirement: Plain-language briefing

The briefing slides SHALL open with the conclusion and use plain Russian a non-programmer can follow. They SHALL cover the seven stages with AI and human roles, tools that work today, the order of work, the evidence and its limits, the public Astra Developer Platform material with its date and the decisions the director makes next. They SHALL start from the ordinary backlog, not from a separate pilot project.

#### Scenario: Director reads the slides without a presenter

- **WHEN** the director opens the briefing as a page, a PDF or a PowerPoint file
- **THEN** every slide has a one-sentence takeaway as its title, abbreviations are explained and each number cites its source.

### Requirement: Downloads tell what the pages tell

The guide SHALL have PDF editions of the choice chapter, of the chapter about roles and of the briefing, and a PowerPoint copy of the briefing. There SHALL be no Word edition. A download SHALL carry the same conclusions, numbers and sources as its pages, and a PDF of a chapter SHALL contain every section of the chapter in order.

#### Scenario: A director downloads a chapter

- **WHEN** a director opens the PDF of the choice chapter or of the chapter about roles
- **THEN** the document contains every section of the chapter in order.

#### Scenario: A reader compares API tariffs

- **WHEN** a reader consults the tariff terms on the page or in the PDF
- **THEN** the text applies the limit of 1–100 users to a single tariff and explains that one 1C:ITS account may have multiple tariffs.

### Requirement: Reproducible guide revision

A build from the sources SHALL give the published guide again: the release recovery instructions, the dated access terms of EDT and the API, the distinction between measurements and estimates, the lesson checks and the reader navigation. The downloads SHALL come from the built pages.

#### Scenario: Rebuild the guide from source

- **WHEN** the maintainer builds the pages and prints the downloads from the sources
- **THEN** the pages equal the published ones, and the downloads keep the recovery of documents created after a backup, the separate EDT and API terms, and T2 with a warning and posting without an additional answer.

#### Scenario: A reader follows the link from the measurement formulas

- **WHEN** a reader who came from the team guide follows a continuation, a return link or the link from the formulas to the opening of the chapter
- **THEN** the reader arrives at the named content, and the route back to the team guide stays.

### Requirement: Every page names itself

Every page SHALL have a title and a description that no other page has, an icon, a title and a description for a link in a chat, and its canonical address. The build SHALL stop at a page without one of them.

#### Scenario: A chapter gets no description

- **WHEN** the line about a page in the list of pages is empty
- **THEN** the build stops and names the page.

#### Scenario: A reader finds the second part of a chapter

- **WHEN** a search shows a continuation of a chapter
- **THEN** its title has the number of the part, and its description has the theme of the part.

### Requirement: Every page states its facts

The last line of every page SHALL have the date when all links of the site were last checked, the license, a link to the source and a link to report a mistake. The name of the course in the course bar SHALL lead to the home page.

#### Scenario: A reader sees a mistake

- **WHEN** the reader opens the link to report a mistake
- **THEN** a new issue opens with the address of the page in its title.

### Requirement: Chapters split under the file size limit keep their publication

A chapter whose source approaches the 20 000-byte repository limit SHALL continue in a separate source file cut at a level-2 heading, without changes to its text. The first file SHALL link to every level-2 section of the continuation, and the continuation SHALL link back. The site build SHALL join the files into one chapter, so the published pages, their addresses and section anchors do not depend on the split.

#### Scenario: A reader follows a saved link

- **WHEN** a reader opens a saved address such as `docs/operating-model-02.html#публичные-кейсы-и-стандарты-как-читать-цифры`
- **THEN** the page shows that section with the navigation to the chapter's other pages and its topic.

#### Scenario: An editor reads the sources

- **WHEN** an editor opens the first file of a split chapter on GitHub
- **THEN** its closing section links to each section of the continuation, and the continuation links back.

### Requirement: The first file of a split chapter resolves its reference links alone

The site build SHALL stop when the first file of a split chapter, read without its continuation, renders its reference links differently than the same text in the joined chapter.

#### Scenario: A definition stays only in the continuation

- **WHEN** the first file uses a reference link whose definition is only in the continuation file
- **THEN** the build stops and names the first file.

#### Scenario: Reference-like text inside code

- **WHEN** the first file shows `[x][y]` inside a code block or inline code
- **THEN** the build passes.

### Requirement: Stated license scope

`LICENSE` and the README SHALL state which license applies to which files: CC BY 4.0 to the texts, the downloads, images, CSV templates and the data files they name, the font licenses to the fonts, and the MIT License to every other file except the two license texts. `LICENSE` SHALL hold this scope and the MIT text; `LICENSE-CONTENT` SHALL hold the text of CC BY 4.0.

#### Scenario: A reader wants to reuse a script or a passage

- **WHEN** the reader opens the README license section or `LICENSE`
- **THEN** they can tell from the file type and the named data files which license applies, and find both license texts.

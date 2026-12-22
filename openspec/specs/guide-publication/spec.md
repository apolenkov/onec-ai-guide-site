# guide-publication Specification

## Purpose

Keep the public guide accurate and usable: release recovery, dated evidence, actionable practice and readable pages with matching HTML, PDF, DOCX and PPTX editions.

## Requirements

### Requirement: Safe release recovery guidance

The guide SHALL distinguish code rollback from restoring an information base. Its release instructions and standalone DOCX and PDF SHALL explain how the team accounts for documents created after a backup before restoring that backup.

#### Scenario: A new order was entered before a failed release was detected

- **WHEN** the release operator reads the recovery section in any of the three formats
- **THEN** the instructions call for stopping affected operations, preserving the current state, coordinating new documents with the administrator and process owner, and checking affected documents and registers after recovery.

### Requirement: Current evidence and access comparison

The published guide SHALL distinguish 1C:EDT access, paid API access, actual measurements, and provider estimates. Key comparisons SHALL carry a date and a direct link to the primary evidence.

#### Scenario: A director compares the ways to use 1C:Workmate

- **WHEN** the director reads the comparison or its download
- **THEN** they can see the date and 1C:ITS condition for EDT access, the announced API beta date, the three API levels with dated VAT-inclusive prices, term, and usage limits.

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

### Requirement: Readable publication and consistent downloads

The guide SHALL preserve stable URLs and bookmarks, make the two primary landing-page routes visible at 1440 by 900 and 390 by 844 CSS pixels, and keep the whole page within a 320 CSS pixel viewport. Return links and horizontally scrolling tables SHALL be keyboard accessible. Current PDF, DOCX and PPTX downloads SHALL match the relevant HTML conclusions and sources.

#### Scenario: A reader uses the guide at a narrow width

- **WHEN** they open the landing page, tools or evidence chapter and navigate with a keyboard
- **THEN** the whole page fits, focus remains visible, chapter links retain context, and a wide table can be scrolled independently.

### Requirement: Stated license scope

`LICENSE` and the README SHALL state which license applies to which files: HTML pages, Markdown documents, the PDF, DOCX and PPTX downloads, images and CSV templates, and the data files `scripts/download-facts.json` and `examples/order-address/cases.json`, under CC BY 4.0, and every other file under the MIT License, except the two license texts `LICENSE` and `LICENSE-CC-BY-4.0`. `LICENSE` SHALL hold this scope and the MIT text; the CC BY 4.0 text SHALL be in `LICENSE-CC-BY-4.0`.

#### Scenario: A reader wants to reuse a script or a passage

- **WHEN** the reader opens the README license section or `LICENSE`
- **THEN** they can tell from the file type and the two named data files which license applies, and find the MIT text in `LICENSE` and the CC BY 4.0 text in `LICENSE-CC-BY-4.0`.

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

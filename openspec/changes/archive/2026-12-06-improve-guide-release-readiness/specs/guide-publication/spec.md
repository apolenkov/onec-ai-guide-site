## ADDED Requirements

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

The guide SHALL link to the exact acceptance checks for the teaching example and distinguish confirmation from cancellation of a new order. Metrics SHALL define a consistent selection of tasks and distinguish an unresolved failed release from recovery.

#### Scenario: A developer follows the reference for the empty address

- **WHEN** they open the full test card or try the example
- **THEN** T2 and the two choices can be found and the expected order state is explicit.

#### Scenario: Some released tasks are still under observation

- **WHEN** the team calculates the 14-day task defect rate
- **THEN** the numerator and denominator use the same completed observation cohort and an empty cohort has no percentage.

### Requirement: Readable publication and consistent downloads

The guide SHALL preserve stable URLs and bookmarks, make the two primary landing-page routes visible at 1440 by 900 and 390 by 844 CSS pixels, and keep the whole page within a 320 CSS pixel viewport. Return links and horizontally scrolling tables SHALL be keyboard accessible. Current PDF, DOCX and PPTX downloads SHALL match the relevant HTML conclusions and sources.

#### Scenario: A reader uses the guide at a narrow width

- **WHEN** they open the landing page, tools or evidence chapter and navigate with a keyboard
- **THEN** the whole page fits, focus remains visible, chapter links retain context, and a wide table can be scrolled independently.

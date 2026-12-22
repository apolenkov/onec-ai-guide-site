## ADDED Requirements

### Requirement: Renamed headings keep their ids

A renamed first-level heading SHALL keep the id it was published under. The unit tests SHALL fail when an id of a first-level heading is lost.

#### Scenario: A heading is renamed without its old id

- **WHEN** a built page no longer has the recorded id of its first-level heading
- **THEN** the check of the recorded addresses names the page and the id.

### Requirement: An opened section starts under the header

After a jump to an anchor the heading SHALL be below the fixed header and not lower than 140 CSS pixels from the top of the window, except where the page ends sooner.

#### Scenario: A reader opens a link from the contents

- **WHEN** the reader opens a section from the contents
- **THEN** the lower edge of the header is above the heading and the heading is within the first 140 CSS pixels.

### Requirement: Accessibility of opened blocks

The axe-core check SHALL also run with every stage, practice step and collapsed block opened, and at 320 CSS pixels.

#### Scenario: A violation is inside a collapsed block

- **WHEN** an element inside a collapsed stage breaks a rule
- **THEN** the check names the page, the rule and the element.

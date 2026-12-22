## ADDED Requirements

### Requirement: One look for every page

Every page of the guide SHALL take its sizes and weights of text from one scale: at most eight sizes, none smaller than 13 CSS pixels, and at most four weights. The first heading SHALL have one size on all pages and SHALL be larger than the second. A line of the main text SHALL hold at most 80 characters. The border of a control SHALL have a contrast of at least 3 to 1 with its background.

#### Scenario: A reader opens two pages on a phone

- **WHEN** the reader opens any two pages at 390 CSS pixels
- **THEN** their first headings have the same size, and it is larger than the size of the headings of sections.

#### Scenario: A reader reads a chapter on a wide screen

- **WHEN** the window is 1440 CSS pixels wide
- **THEN** no line of a paragraph, a list item or a quote is longer than 80 characters.

### Requirement: Routes by role on the home page

The home page SHALL show a route for the developer, the analyst and the lead of a team: six steps in reading order, each with a link and its time, the time of the whole route and what the reader has at the end.

#### Scenario: An analyst plans an evening

- **WHEN** the analyst reads the column of the role
- **THEN** the time of every step and of the whole route is visible without opening a page.

### Requirement: Tables on a phone

Below 760 CSS pixels a table that is wider than the screen SHALL show every row as a block, with the name of the column above each cell. Without JavaScript it SHALL scroll inside its own box.

#### Scenario: A reader compares variants on a phone

- **WHEN** the reader opens a chapter with a table at 390 CSS pixels
- **THEN** the cells of a row stand one under another, and the page does not scroll sideways.

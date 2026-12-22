## ADDED Requirements

### Requirement: Every page names itself

Every page SHALL have a title and a description that no other page has, an icon, a title and a description for a link in a chat, and its canonical address. The build SHALL stop at a page without one of them.

#### Scenario: A chapter gets no description

- **WHEN** the line about a page in the list of pages is empty
- **THEN** the build stops and names the page.

#### Scenario: A reader finds the second part of a chapter

- **WHEN** a search shows a continuation of a chapter
- **THEN** its title has the number of the part, and its description has the theme of the part.

### Requirement: Every page states its facts

The last line of every page SHALL have the date when all links of the site were last checked, the license, a link to the source and a link to report a mistake. The name of the course in the header SHALL lead to the home page.

#### Scenario: A reader sees a mistake

- **WHEN** the reader opens the link to report a mistake
- **THEN** a new issue opens with the address of the page in its title.

### Requirement: An unknown address leads to the contents

The page for an unknown address SHALL have the look of the course at any depth of the address and SHALL offer the contents and the printed editions. The former addresses of the PDF files SHALL still lead to the releases.

#### Scenario: A reader follows an old link

- **WHEN** the reader opens an address that does not exist
- **THEN** the page shows a button that opens the contents of the course.

### Requirement: A page can be printed

On paper a page SHALL have no header, menu or links between pages, and every closed block of a chapter SHALL be printed open.

#### Scenario: A lead prints a chapter with a self-check

- **WHEN** the lead prints a chapter with closed answers
- **THEN** the answers are on paper, and nothing lies over the text.

### Requirement: Terms and headings keep their lines

A term with a hyphen such as `AI-DLC` and a number with its unit of time SHALL stay on one line, and no line of a heading SHALL start with a dot. The first heading and the text SHALL stand on one vertical. At 320 CSS pixels, with the text spacing of WCAG 1.4.12 too, the name of the course SHALL be shown whole and no page SHALL scroll sideways.

#### Scenario: A reader widens the spacing of letters on a small phone

- **WHEN** the reader sets the spacing of WCAG 1.4.12 at 320 CSS pixels
- **THEN** every page fits the width of the screen, and the name of the course is not cut.

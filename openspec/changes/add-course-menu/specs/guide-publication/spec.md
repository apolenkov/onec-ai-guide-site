## ADDED Requirements

### Requirement: One name for every page

Every page SHALL have one name, one type and one explanation, kept in one data file. The first-level heading, the tab title, the course menu, the list on the home page and the transitions SHALL show that name. A name SHALL NOT carry the number of a chapter in a source document. The list on the home page SHALL show every page in the order of the menu with its explanation under the link.

#### Scenario: A chapter is renamed

- **WHEN** the name of a page changes in the data file and the heading of its source does not
- **THEN** the build stops and names the page.

#### Scenario: A reader follows a name

- **WHEN** the reader opens a page from the menu, the list or a transition
- **THEN** the heading and the tab of the page show the same name as the link.

### Requirement: Course menu and page contents

Every chapter, template and sample SHALL show the course menu and the contents of the page; the stage page and the practice page SHALL show the menu. The contents SHALL list every second-level section of the chapter, on all its pages, and each link SHALL lead to its section. The menu SHALL mark the current page. The menu MAY show the pages of the current group only and one link for each other group. Menu, contents and header SHALL be navigation landmarks with names.

#### Scenario: A reader has a wide window

- **WHEN** the window is 1120 CSS pixels wide or wider
- **THEN** the menu is visible at the left of the text and the contents at the right.

#### Scenario: A reader has a phone

- **WHEN** the window is 390 or 320 CSS pixels wide
- **THEN** one button opens the menu and the contents, with the keyboard as well and without JavaScript, and the page does not scroll sideways.

### Requirement: Any page is two links away

Without JavaScript every page of the list SHALL be at most two links away from any page of the course, and a later part of a chapter at most three.

#### Scenario: A reader needs a page of another group

- **WHEN** the reader follows the link of another group in the menu
- **THEN** the list on the home page opens at that group and links to the page.

### Requirement: Transitions that name their target

A link to the next or the previous page SHALL show what the target belongs to (a menu group, or a chapter with the number of its part) and, set apart from it, the name of the target. A link from a template or a sample back to its exercise SHALL name the exercise or its chapter. A link SHALL NOT be named by a Markdown file, except a download.

#### Scenario: A reader ends a part of a chapter

- **WHEN** the reader reaches the end of a page at 390 CSS pixels
- **THEN** both links take the whole width, and the arrow stays on the line with the last word.

### Requirement: One name for each role and stage

The guide SHALL use one name for each role of the teaching team and for each of the seven stages. "Карта" SHALL mean only the template of the seven stages and its sample.

#### Scenario: A reader moves from the stage page to a template

- **WHEN** the reader compares the stages on the two pages
- **THEN** all seven names are the same.

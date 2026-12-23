# guide-pages Specification

## Purpose

Make the guide easy to enter, read and leave on any screen: one look, one name for every page, a menu, routes by role, clear transitions, printing and a useful page for an unknown address.

## Requirements

### Requirement: The home page leads into the course

The first screen of the home page SHALL say who the course is for, where to start and what the reader gets, and SHALL show the link to the first stage and the heading of the delivery process at 1440 by 900 and 390 by 844 CSS pixels. Below them the page SHALL show the outline of the process, the routes by role, the order example with its expected result, the list of all pages and the sources. It SHALL show one case with a measurement, say which number is an estimate, and SHALL link the source.

#### Scenario: A reader arrives without context

- **WHEN** the reader opens the home page on a phone or a computer
- **THEN** the first screen says who the course is for, and its link opens the first stage.

#### Scenario: A lead looks for evidence

- **WHEN** the lead reaches the sources on the home page
- **THEN** the numbers of the integrator are named as a measurement and an estimate, with a link to the report.

### Requirement: Routes by role on the home page

The home page SHALL show a route for the developer, the analyst and the lead of a team: six steps in reading order, each with a link and its time, the time of the whole route and what the reader has at the end.

#### Scenario: An analyst plans an evening

- **WHEN** the analyst reads the column of the role
- **THEN** the time of every step and of the whole route is visible without opening a page.

### Requirement: One example through seven stages

The stage page SHALL cover seven stages of 1C delivery on one order. Each stage SHALL show what AI can do, who decides, the tool, the result that is handed over and at least one source. It SHALL distinguish the functions of a platform from native 1C support. A supporting chapter opened from a stage SHALL offer a way back to that stage.

#### Scenario: A reader studies one stage

- **WHEN** the reader opens a stage such as testing
- **THEN** the reader sees what to give the assistant, what the team runs with 1C, who decides and which stage is next.

#### Scenario: A reader compares stages

- **WHEN** the reader presses the button that opens all stages
- **THEN** all seven stages are open, and the other button closes them all.

#### Scenario: A reader follows evidence

- **WHEN** the reader opens a chapter from a stage and follows its return link
- **THEN** the stage page opens at the same stage.

### Requirement: Practice from an example to a project

The practice page SHALL lead through three steps: the behavior of the order, the choice of a tool in four team situations, and the path of a task from request to release. It SHALL name the example as a teaching model. Without JavaScript all three steps SHALL be readable.

A step SHALL have one name on its tab, in its heading and in the link of the home page. Each step SHALL end with a button that names the next step; only the button of the third step SHALL lead to a chapter, and no other button of the step SHALL pass over a later step. The help of AI SHALL be visible without opening a block. The readers SHALL be able to see all four team situations at once.

#### Scenario: A reader changes the order

- **WHEN** the reader changes the address or the action of the manager
- **THEN** the page asks what 1C will do, with three answers, and shows no expected behavior yet.

#### Scenario: A reader answers

- **WHEN** the reader chooses an answer
- **THEN** the page says whether it is right, shows the expected behavior of 1C, why, and the test to ask AI for.

#### Scenario: A reader looks for the mistake of the assistant

- **WHEN** the reader picks a line of the answer of the assistant
- **THEN** the page says whether this line asks for a confirmation against the rule.

#### Scenario: A reader has no JavaScript

- **WHEN** the practice page is read without JavaScript
- **THEN** the questions read one after another, and each answer is in a closed block.

#### Scenario: A reader opens a saved link without JavaScript

- **WHEN** the reader opens a saved address of a practice step and JavaScript is off
- **THEN** the step and its links are readable, and the browser goes back as usual.

### Requirement: The code and the prompts come from their sources

The stage of code, the practice page and the chapter about the order of development SHALL show the function `НужноПредупреждение` and its call from the form as they are written in `examples/order-address`, highlighted while the site is built. Next to the code one sentence SHALL say what was checked and what was not. Every color of the code SHALL have a contrast of at least 4.5 to 1 with its background. The stages of requirements, code, review and tests and the practice page SHALL give a ready prompt, taken from the chapter about the tasks for AI. A prompt SHALL wrap to the width of the page.

#### Scenario: An example file changes

- **WHEN** the function in the example changes and the site is built
- **THEN** all three pages show the new text.

#### Scenario: A reader copies a prompt

- **WHEN** the reader presses the copy button of a prompt
- **THEN** the prompt is in the clipboard without the marks of the build, and a screen reader hears that it was copied.

#### Scenario: A reader has no JavaScript and wants a prompt

- **WHEN** the page is read without JavaScript
- **THEN** the prompt is readable and there is no copy button.

### Requirement: Addresses and keyboard access stay

Published addresses and bookmarks SHALL keep working. A page opened by a direct link SHALL lead to the contents, and a chapter or a template SHALL name its place in the course. Links, buttons and tables that scroll sideways SHALL be reachable with the keyboard, with a visible focus.

#### Scenario: A reader uses only the keyboard

- **WHEN** the reader moves through a chapter with a wide table
- **THEN** the focus is always visible, and the table scrolls inside its own box.

#### Scenario: A reader arrives by a direct link

- **WHEN** the reader opens a chapter by its address
- **THEN** the page names its group and its number in it, and one link leads to the contents.

### Requirement: The team guide opens with its conclusion

The guide for the team SHALL start with a practical conclusion and the experience of the integrator, with the measured time apart from the estimated time. It SHALL have direct named links to its tasks for AI, the acceptance example and the metrics. The build SHALL stop when one of these sections is missing.

#### Scenario: A lead follows a shared link to the guide

- **WHEN** the lead opens the guide for the team on a phone or a computer
- **THEN** the conclusion comes first, and one link leads to the tasks, the example or the metrics, without JavaScript too.

### Requirement: The briefing keeps the header of a deck

The briefing SHALL have a header of its own instead of the course bar: a link to its place in the contents, a link to the next page and a link to its PDF. The menu, the page contents and the labels of the transitions SHALL NOT be required on it.

#### Scenario: A director leaves the briefing

- **WHEN** the director follows the first link of the header
- **THEN** the contents open at the briefing.

### Requirement: One name for every page

Every page SHALL have one name, one type and one explanation, kept in one data file. The first-level heading, the tab title, the course menu, the list on the home page and the transitions SHALL show that name. A name SHALL NOT carry the number of a chapter in a source document. The list on the home page SHALL show every page in the order of the menu with its explanation under the link.

#### Scenario: A chapter is renamed

- **WHEN** the name of a page changes in the data file and the heading of its source does not
- **THEN** the build stops and names the page.

#### Scenario: A reader follows a name

- **WHEN** the reader opens a page from the menu, the list or a transition
- **THEN** the heading and the tab of the page show the same name as the link.

### Requirement: Course menu and page contents

Every chapter, template and sample SHALL show the course menu and the contents of the page; the stage page and the practice page SHALL show the menu. The contents SHALL list every second-level section of the chapter, and each link SHALL lead to its section. The menu SHALL mark the current page. The menu MAY show the pages of the current group only and one link for each other group. Menu, contents and header SHALL be navigation landmarks with names.

#### Scenario: A reader has a wide window

- **WHEN** the window is 1120 CSS pixels wide or wider
- **THEN** the menu is visible at the left of the text and the contents at the right.

#### Scenario: A reader has a phone

- **WHEN** the window is 390 or 320 CSS pixels wide
- **THEN** one button opens the menu and the contents, with the keyboard as well and without JavaScript, and the page does not scroll sideways.

### Requirement: One page for every chapter

A chapter SHALL be one page: it SHALL NOT be cut by size, and no page SHALL be a continuation of another. A part with a theme of its own MAY be a page of its own under a name that says the theme. A page SHALL weigh at most 120 KB. A built page SHALL be marked as generated in `.gitattributes`; a source and a page written by hand SHALL NOT.

#### Scenario: A reader does the exercise of a long chapter

- **WHEN** the reader opens a chapter with an exercise and a self-check
- **THEN** both are on one page, and the contents lead to each of its sections.

#### Scenario: A chapter grows past the limit

- **WHEN** the page of a chapter would weigh more than 120 KB
- **THEN** the build stops and names the page.

### Requirement: Former addresses of chapter parts lead into the chapter

Every former address of a chapter part SHALL open a small page that links each section it held to its place on the page of the chapter. Over HTTP with JavaScript it SHALL move there at once and keep the fragment and the query. Without JavaScript and from a disk it SHALL show the links. It SHALL ask robots not to index it, SHALL name the chapter as canonical, and SHALL NOT be in the menu, the contents or any link of the site.

#### Scenario: A reader opens a saved address of a part

- **WHEN** the reader opens `docs/decision-02.html?from=choice#доступ-и-цены` on the site
- **THEN** the page of the chapter opens at that section and keeps `?from=choice`.

#### Scenario: A reader opens the saved address without JavaScript

- **WHEN** the reader opens it with JavaScript off or from a disk
- **THEN** a link to the section in the chapter is shown.

### Requirement: Any page is two links away

Without JavaScript every page of the list SHALL be at most two links away from any page of the course.

#### Scenario: A reader needs a page of another group

- **WHEN** the reader follows the link of another group in the menu
- **THEN** the list on the home page opens at that group and links to the page.

### Requirement: Transitions that name their target

A link to the next or the previous page SHALL show the menu group of the target and, set apart from it, the name of the target. A link from a template or a sample back to its exercise SHALL name the exercise or its chapter. A link SHALL NOT be named by a Markdown file, except a download.

#### Scenario: A reader ends a chapter

- **WHEN** the reader reaches the end of a page at 390 CSS pixels
- **THEN** both links take the whole width, and the arrow stays on the line with the last word.

### Requirement: One name for each role and stage

The guide SHALL use one name for each role of the teaching team and for each of the seven stages. "Карта" SHALL mean only the template of the seven stages and its sample.

#### Scenario: A reader moves from the stage page to a template

- **WHEN** the reader compares the stages on the two pages
- **THEN** all seven names are the same.

### Requirement: One look for every page

Every page of the guide SHALL take its sizes and weights of text from one scale: at most eight sizes, none smaller than 13 CSS pixels, and at most four weights. The first heading SHALL have one size on all pages and SHALL be larger than the second. A line of the main text SHALL hold at most 80 characters. The border of a control SHALL have a contrast of at least 3 to 1 with its background.

#### Scenario: A reader opens two pages on a phone

- **WHEN** the reader opens any two pages at 390 CSS pixels
- **THEN** their first headings have the same size, and it is larger than the size of the headings of sections.

#### Scenario: A reader reads a chapter on a wide screen

- **WHEN** the window is 1440 CSS pixels wide
- **THEN** no line of a paragraph, a list item or a quote is longer than 80 characters.

### Requirement: Tables on a phone

Below 760 CSS pixels a table that is wider than the screen SHALL show every row as a block, with the name of the column above each cell; that name SHALL be at least 14 CSS pixels. Without JavaScript the table of a chapter SHALL scroll inside its own box, and the tables of the briefing SHALL still show blocks. Every table SHALL have a caption or an accessible name.

#### Scenario: A reader compares variants on a phone

- **WHEN** the reader opens a chapter with a table at 390 CSS pixels
- **THEN** the cells of a row stand one under another, and the page does not scroll sideways.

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

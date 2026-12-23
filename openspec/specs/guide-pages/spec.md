# guide-pages Specification

## Purpose

Show how a 1C change is made and what AI takes on at each stage, in pictures a reader takes in at a glance: one process, seven stages, one installation and one page of sources.

## Requirements

### Requirement: Three items in the menu

The menu of every page SHALL have three items: the process, the installation on a Mac and the sources. It SHALL mark the item a page belongs to. A stage belongs to the process. The site SHALL have no other sections.

#### Scenario: A reader is on a stage

- **WHEN** the reader opens the page of a stage
- **THEN** the item of the process is marked, and one link leads back to the whole process.

### Requirement: The process is one picture

The home page SHALL show the seven stages in order: requirements, design, code, review, tests, delivery and support. For each stage it SHALL show the usual practice of 1C with its counterpart for a TypeScript developer, what AI does, with which tool, and who decides. An estimate SHALL carry the word "оценка" next to its number and a link to its source. At 1440 by 900 CSS pixels all seven stages SHALL be on the first screen. The picture SHALL show where the work goes back to: from the review and the tests to the code, from the support to the requirements. The ways back SHALL be arrows on a computer and one short line at the stage on a phone. The sources SHALL say that the hours behind the estimate are those of one company, and how many of its tasks were code.

#### Scenario: A reader arrives without context

- **WHEN** the reader opens the home page on a computer
- **THEN** the whole process is visible without scrolling, and one button opens the first stage.

#### Scenario: A reader looks for the tool

- **WHEN** the reader follows the name of an AI tool
- **THEN** the line of this tool in the sources opens.

#### Scenario: A check finds a mistake

- **WHEN** the reader looks at the review, the tests or the support in the process
- **THEN** an arrow leads from it to the stage where the work starts again.

### Requirement: A stage is one scene

The page of a stage SHALL show the line of seven stages with the current one marked, one scene in three parts (what there was, what AI gave, what the person decided), the result that is handed on and one button to the next stage. All stages SHALL use the same order of a customer without a delivery address. The last stage SHALL lead back to the requirements as well. The stage of delivery SHALL say that 1C keeps its changes in the configuration storage or, with EDT, in Git.

#### Scenario: A reader walks through the process

- **WHEN** the reader presses the button of each stage
- **THEN** the reader passes the seven stages in order and comes to the installation.

#### Scenario: A complaint shows a gap

- **WHEN** the reader finishes the stage of support
- **THEN** the new request is shown, and a link leads to the stage of requirements.

### Requirement: A stage gives a task for the AI

The stages of requirements, code, review and tests SHALL have one closed block under the scene with a task for the AI and a button that copies it. The task SHALL be about the order without an address, SHALL say what is given, what to return and what not to do, and SHALL have at most 80 words with its names. It SHALL use the names of `examples/order-address` and SHALL NOT ask for what the documentation of the tool does not offer: the AI writes a test and does not run it, a specification is a TXT file, an MD file or a picture. A task nobody has run SHALL say so.

#### Scenario: A reader takes the task

- **WHEN** the reader opens the block and presses the copy button
- **THEN** the clipboard has the whole task without the names around it.

#### Scenario: A reader only looks at the scene

- **WHEN** the reader does not open the block
- **THEN** the page shows its name in one line, and its words do not count in the limit of the stage.

### Requirement: Pictures carry the meaning

A stage SHALL have at most 110 words, the home page 170, the sources 350 and the installation 450 without commands. No phrase of four words SHALL stand on two pages. A drawn window of 1C SHALL be called a drawing once on its page.

#### Scenario: An author adds a paragraph

- **WHEN** a page goes over its number of words or repeats a phrase of another page
- **THEN** the unit test fails and names the page.

### Requirement: The code comes from the example

The code of the rule on the pages SHALL agree with `examples/order-address`. Added and removed lines SHALL be marked with a sign as well as a color. A line of 1C code SHALL end only after a dot, a bracket, a comma, an equals sign, a semicolon or a keyword, never inside a name or a string; a longer name SHALL scroll inside its own box with a visible edge. Every color of the code SHALL have a contrast of at least 4.5 to 1 with its background.

#### Scenario: The rule changes in the example

- **WHEN** the function changes and a page still shows the former one
- **THEN** the unit test fails.

### Requirement: The installation is a run that somebody made

The page of the installation SHALL show, for each step, what the reader gets, the time, the price and whether it was run, with the system and the date. Commands SHALL stand apart from the answer of the terminal. The commands and answers SHALL be the ones of a recorded run. A step nobody has run SHALL be marked and closed. A drawn answer SHALL be called a drawing.

#### Scenario: A reader copies commands

- **WHEN** the reader presses the copy button of a block of commands
- **THEN** the clipboard has the commands without the sign before them and without the answer.

#### Scenario: A step was not run

- **WHEN** the reader looks at the way through the steps
- **THEN** the step says that it was not checked.

### Requirement: One look from one set of variables

Colors, fonts and radii SHALL be variables in one stylesheet. Yellow means 1C, violet means AI, green means the decision of a person. Every size of text SHALL be relative, so that it grows with the setting of the reader. The site SHALL use system fonts.

#### Scenario: The maintainer changes the look

- **WHEN** the maintainer changes the one word that names the look
- **THEN** every page takes the other set of colors.

### Requirement: Every page is usable with a phone, a keyboard and a screen reader

At 360 CSS pixels with text of 160 percent and at 1440 CSS pixels no page SHALL scroll sideways. Every link, button and scrolling block SHALL take the focus and show it. The first stop SHALL be a link past the menu. The pages SHALL be readable without JavaScript.

#### Scenario: A reader uses only the keyboard

- **WHEN** the reader moves through a stage with the Tab key
- **THEN** the focus is always visible and ends at the button to the next stage.

#### Scenario: A reader has set large text on the phone

- **WHEN** the reader opens a page at 360 CSS pixels with text of 160 percent
- **THEN** the pictures stand one under another inside the screen.

### Requirement: A former address leads to its new page

Every former address SHALL open a small page with one button to the page that has the subject now. Over HTTP with JavaScript it SHALL move there at once; a former stage SHALL open its own page. It SHALL ask robots not to index it and SHALL name the new page as canonical. No page of the guide SHALL link to it.

#### Scenario: A reader opens an old bookmark

- **WHEN** the reader opens a former chapter, template or practice step
- **THEN** the new page opens.

#### Scenario: A reader opens an old bookmark without JavaScript

- **WHEN** JavaScript is off or the page is opened from a disk
- **THEN** the button to the new page is on the screen.

### Requirement: An unknown address leads to the process

The page for an unknown address SHALL have the look of the site at any depth of the address, SHALL offer the process and SHALL lead the former addresses of the PDF and PowerPoint files to their release.

#### Scenario: A reader follows a wrong link

- **WHEN** the reader opens an address that does not exist
- **THEN** the page shows a button that opens the process.

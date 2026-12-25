# guide-pages Specification

## Purpose

Show how a 1C change is made, first as a standard of the team and then with AI, in pictures a reader takes in at a glance: two pictures of one process with the seven stages walked through under each, one installation on three systems, one page of the infrastructure with what stands beside Astra Dev Platform, a page of prices and one page of sources.

## Requirements

### Requirement: Six items in the menu

The menu of every page SHALL have six items: the standard, the process with AI, the prices, the infrastructure, the sources and, last, the page for a newcomer (the installation from nothing). It SHALL mark the item a page belongs to. The menu SHALL stay at the top of the screen. On a phone a button of at least 44 by 44 CSS pixels SHALL open the list of the items over the page. On a computer the items that do not fit in the line SHALL stand under the more button; when all of them fit, that button SHALL be hidden. A section without a page SHALL NOT be in the menu.

#### Scenario: A reader is on the prices

- **WHEN** the reader opens the page of prices
- **THEN** the item of the prices is marked, and the button leads back to the tools of the process with AI.

### Requirement: A place after # stands under the menu

The menu SHALL NOT cover a place that an address names after `#`, on any page, on a computer and at 360 CSS pixels with text of 160 percent. The name of a block that holds the place SHALL stay readable.

#### Scenario: A reader follows a link to a place

- **WHEN** the reader opens an address with a place after `#`
- **THEN** the place is on the screen under the menu.

### Requirement: One process in two pictures

The home page (the standard) and the page of the process with AI SHALL show the seven stages in the same order: requirements, design, code, review, tests, delivery and support, from one record of each stage. A switch in the same place SHALL lead from one picture to the other. Each picture SHALL show the tools, who does the work, the result and where the work goes back to: from the review and the tests to the code, from the support to the requirements. The ways back SHALL be arrows on a computer; on a phone the picture SHALL leave them out, and the link of the stage of support SHALL lead back to the requirements. The circle and the name of a stage SHALL lead to this stage under the picture of the same page. Below 75rem the picture SHALL be the seven circles alone. At 1440 by 900 CSS pixels all seven stages SHALL be on the first screen.

The standard SHALL show the work without AI, in the words of 1C: the readers are 1C developers, so no tool SHALL be explained through another language. The process with AI SHALL show at each stage what AI does, with which tool, and what the person decides. A work the maker of the tool does not promise SHALL be marked, and the note about it SHALL stand under the picture on a computer and at the stage under the picture on a phone.

#### Scenario: A reader arrives without context

- **WHEN** the reader opens the home page on a computer
- **THEN** the whole process without AI is visible without scrolling, and one button adds AI.

#### Scenario: A reader adds AI

- **WHEN** the reader presses the button or the switch of the standard
- **THEN** the same stages stand on the same places, and one button opens the infrastructure.

#### Scenario: A reader looks for the tool

- **WHEN** the reader follows the name of an AI tool
- **THEN** the line of this tool in the sources opens.

#### Scenario: A check finds a mistake

- **WHEN** the reader looks at the review, the tests or the support in a picture
- **THEN** an arrow leads from it to the stage where the work starts again.

### Requirement: The speed is shown for a team, and as an estimate

The process with AI SHALL show what a team of 20 developers saves in a week as 20 figures with one of them filled, so the filled figures agree with the numbers of the text. It SHALL name the source and the year, say that it is an estimate of the participants of a survey and how many of them saw no saving, and say that it is not proven that a team delivers faster. The sources SHALL link the slides of the survey, say which counts are ours and that the measured speed of the teams was not stable. They SHALL say that the hours of the other estimate are those of one company, and how many of its tasks were code.

#### Scenario: A reader doubts the saving

- **WHEN** the reader follows the link of the survey
- **THEN** the slides of the report open.

### Requirement: The stages are walked through under each picture

Under each picture the seven stages SHALL follow one another, each at the place of its id, with a picture. On the standard a stage SHALL say what came, who does what with which tool, and the result that is handed on; it SHALL NOT name AI except in the link to the same stage with AI. With AI a stage SHALL say what the tool did and what the person decided. Each stage SHALL lead to the same stage of the other picture. All stages SHALL use the same order of a customer without a delivery address. The stage of support SHALL lead back to the requirements. A stage SHALL say in words what was done on the training version of 1C and what was not and why; the standard SHALL say that the rest is from the documents, and the process with AI SHALL say which AI made the tried change and that the tools it names were not run. Below 75rem what came at the stages 2 to 6 SHALL be left out, as it is the result of the stage before.

#### Scenario: A reader walks through the process

- **WHEN** the reader scrolls down a picture
- **THEN** the reader passes the seven stages in order without opening another page.

#### Scenario: A reader compares a stage

- **WHEN** the reader follows the link of a stage to the other picture
- **THEN** the same stage of the other picture opens.

### Requirement: A team finds its way of work

The standard and the process with AI SHALL each have the tools of a team at `#tools`, and a link under the picture SHALL lead there. Each SHALL show one row for each way of work: the configuration storage, the Designer with Git and EDT with Git. Each row SHALL say what to add, what is new and what stays. The standard SHALL show additions without AI and say who does what on the first day, in the first week and in the month, and who decides. The process with AI SHALL warn that a cloud AI receives the code, SHALL link the agreement of the tool and the page of prices, SHALL say how to begin, and SHALL show ready skills of 1C for an AI agent with their links, what each needs and whether it was run here.

#### Scenario: A team writes in the Designer

- **WHEN** the reader finds the row of the team
- **THEN** the row says what to add, what changes and what stays as it was.

### Requirement: The infrastructure is one page, read in documents

The page of the infrastructure SHALL show in one picture where the screen, the code, the job of the build and the update go, which of it is inside the company, and that the security chooses between a model of the company and a cloud tool. A line of jumps SHALL lead to its sections in their order: the place of a workplace (`#place`), the connection (`#connect`), the day of a developer (`#day`), the parts of ADP (`#adp`), what to buy (`#buy`) and the pilot (`#pilot`). It SHALL compare three places for a workplace and three ways to connect and advise one of each. It SHALL number the steps a pilot has to make. It SHALL say the date of the documents and that nobody ran it, and SHALL NOT say that ADP supports 1C or gives a developer a remote workplace. On a computer the picture SHALL be a scheme with arrows, on a phone one column.

#### Scenario: A manager chooses where to put the workplace

- **WHEN** the reader looks at the three variants
- **THEN** the advised one is marked, and the steps of the pilot are marked as not made.

### Requirement: What to buy beside Astra Dev Platform

The infrastructure SHALL show what to buy and whom to call for a trial and for a team, and every cell of this table SHALL name the kind of its source: an estimate, a documentation or the price of a seller. The servers of the table SHALL add up to the totals counted in the sources. The parts of ADP SHALL each have the answer whether 1C needs it. The page SHALL NOT say that the GPU are needed for AI, that a price is one of Astra, or that the minimum is enough for a number of people.

#### Scenario: A manager asks how many servers are needed

- **WHEN** the reader follows the link of the prices to what to buy
- **THEN** the picture numbers the places, and the table says the servers of a trial and of a team.

### Requirement: Pictures carry the meaning

The standard SHALL have at most 743 words, the process with AI 676, the infrastructure 672, the prices 777, the sources 673. A page of the installation SHALL show at most 193 words without commands and closed blocks. No phrase of four words SHALL stand on two pages; the two pictures of the process are one picture, and the three systems are one installation. A drawn window of 1C SHALL be called a drawing once on its page.

#### Scenario: An author adds a paragraph

- **WHEN** a page goes over its number of words or repeats a phrase of another page
- **THEN** the unit test fails and names the page.

### Requirement: The code comes from the example

The code of the rule on the pages SHALL agree with `examples/order-address`. Added and removed lines SHALL be marked with a sign as well as a color. A line of 1C code SHALL end only after a dot, a bracket, a comma, an equals sign, a semicolon or a keyword, never inside a name or a string; a longer name SHALL scroll inside its own box with a visible edge. Every color of the code SHALL have a contrast of at least 4.5 to 1 with its background.

#### Scenario: The rule changes in the example

- **WHEN** the function changes and a page still shows the former one
- **THEN** the unit test fails.

### Requirement: A newcomer chooses a system

The installation SHALL stand on one page for each system, Windows, Mac and Debian, in the same view: `start-windows.html`, `start.html` and `start-debian.html`. Three links in the same place SHALL lead between them. An address with `?os=` SHALL lead to the page of that system and keep the place after `#`. The choice SHALL be remembered, and the arrows of the keyboard SHALL move between the systems. Without JavaScript the address of the installation SHALL show the Mac and the links to the other two. A page SHALL NOT have a command of another system.

#### Scenario: A reader opens a saved place of a step

- **WHEN** a reader who chose Windows opens `start.html#step-3`
- **THEN** the third step opens on the page of Windows.

### Requirement: One step is open

A page of the installation SHALL show a map of six steps and one open step; the others and the removal SHALL be closed, and the map and the former addresses `step-1` to `step-6` and `remove` SHALL open them. Buttons of a program to press SHALL stand as a line of pictures, not as a paragraph. The step of the task for AI SHALL give two ways, GigaChat and Claude Code. The step of EDT SHALL say that EDT does not name the learning platform of the fourth step, and SHALL give the module of the clone, without the new rule. Each step before the sixth SHALL end with a button to the next one, and the map SHALL mark the open step. The removal SHALL give the traces of the course apart from the programs a reader may have had before it.

#### Scenario: A reader presses a step on the map

- **WHEN** the reader presses the fourth step
- **THEN** the fourth step opens and the open one closes.

### Requirement: The installation is a run that somebody made

A page of the installation SHALL show, for each step, what the reader gets, what to install, the time and the price. Commands SHALL stand apart from the answer of the terminal, and a long command SHALL scroll inside its box. The answers of the Mac and of Debian SHALL be the ones of a run on that system, and the page SHALL give its system and date. An answer nobody has seen SHALL be called what should come. Every step nobody has run SHALL say so, on the map and at its name. A drawn answer SHALL be called a drawing. A check of the second way that was made without asking the tool SHALL say so.

#### Scenario: A reader copies commands

- **WHEN** the reader presses the copy button of a block of commands
- **THEN** the clipboard has the commands without the sign before them and without the answer.

#### Scenario: A step was not run

- **WHEN** the reader opens the installation of Windows
- **THEN** every step says that it was not run, and the steps in 1C say that the Docker environment was run only on a Mac with an Apple processor.

### Requirement: One look from one set of variables

Colors, fonts and radii SHALL be variables in one stylesheet. Yellow means 1C, violet means AI, green means the decision of a person. Every size of text SHALL be relative, so that it grows with the setting of the reader. The site SHALL use system fonts.

#### Scenario: The maintainer changes the look

- **WHEN** the maintainer changes the one word that names the look
- **THEN** every page takes the other set of colors.

### Requirement: Every page is usable with a phone, a keyboard and a screen reader

At 360 CSS pixels with text of 160 percent and at 1440 CSS pixels no page SHALL scroll sideways. Every link, button and scrolling block SHALL take the focus and show it. The first stop SHALL be a link past the menu. The pages SHALL be readable without JavaScript.

#### Scenario: A reader uses only the keyboard

- **WHEN** the reader moves through a picture with the Tab key
- **THEN** the focus is always visible and ends at the button to the next page.

#### Scenario: A reader has set large text on the phone

- **WHEN** the reader opens a page at 360 CSS pixels with text of 160 percent
- **THEN** the pictures stand one under another inside the screen.

### Requirement: A former address leads to its new page

Every former address SHALL open a small page with one button to the page that has the subject now. The former page and chapter on ADP SHALL lead to `infra.html#adp`, the former page and chapter on the work of a team to `ai.html#tools`, the former page of a stage to its stage on the process with AI, each in one step. Over HTTP with JavaScript it SHALL move there at once; a former stage SHALL open its own place. It SHALL ask robots not to index it and SHALL name the new page as canonical. No page of the guide SHALL link to it.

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

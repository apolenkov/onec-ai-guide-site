# guide-publication Specification

## Purpose

Keep the texts of the guide accurate: facts with sources and dates, marked gaps, stated licenses. How the pages look and lead is in `guide-pages`.

## Requirements

### Requirement: Open access to the guide

The guide SHALL have one public address, open without an account on a phone and on a computer.

#### Scenario: A reader gets the link

- **WHEN** a reader opens the public address in a fresh browser
- **THEN** the reader can read every page and follow the sources.

### Requirement: A fact has a source and a date

Every number, price and statement about a tool SHALL have a link to its source on the page of sources, and that page SHALL carry the date of the last check. A measurement SHALL be kept apart from an estimate. What nobody checked and what the authors concluded themselves SHALL be named so.

#### Scenario: A reader doubts a number

- **WHEN** the reader follows the link next to the number on the page of the process with AI
- **THEN** the source and what was only estimated are shown; the size of the sample stands next to the number itself.

#### Scenario: A fact was not checked

- **WHEN** the guide states something without a check
- **THEN** the page says that it was not checked.

### Requirement: The tools are compared by access, price and data

The page of sources SHALL say for each AI tool whether it is available from Russia, what it costs and where the data goes, with a link for each statement that was checked. It SHALL say why the stages show a different tool from the installation.

#### Scenario: A lead chooses a tool

- **WHEN** the lead reads a line of the table
- **THEN** the access, the price and the place of the data are in this line.

### Requirement: Answers of AI are named as examples

The guide SHALL say that the answers of AI on the stages were written by the authors for the teaching example. It SHALL NOT present them as recorded answers of a product.

#### Scenario: A reader compares an answer with a real tool

- **WHEN** the reader opens the page of sources
- **THEN** the page says who wrote the answers.

### Requirement: The example promises only what was checked

The pages SHALL say that the rule was tested with OneScript, that the form was only analysed and that nothing was run on the 1C platform. An empty address SHALL lead to a warning without an additional answer.

#### Scenario: A developer reads the stage of code

- **WHEN** the developer looks at the result of the stage
- **THEN** the page names what was tested and says that it was not run in 1C yet.

### Requirement: Return of a copy names its cost

The stage of delivery SHALL show a copy of the base before the update and SHALL say that documents entered after the copy are lost when it is returned.

#### Scenario: An update fails

- **WHEN** the reader looks at the choice to return the copy
- **THEN** the loss of later orders is stated next to it.

### Requirement: Every page names itself

Every page of the guide SHALL have a title and a description that no other page has, an icon, a title and a description for a link in a chat, and its canonical address. The build SHALL stop at a page without one of them.

#### Scenario: A page gets no description

- **WHEN** the description of a page is empty
- **THEN** the build stops and names the page.

### Requirement: Former downloads stay as they were

The PDF and PowerPoint files of the former guide SHALL stay in the GitHub releases unchanged. The site SHALL NOT offer them as current.

#### Scenario: A reader has a direct link to a PDF

- **WHEN** the reader opens the link
- **THEN** the file of the release opens.

### Requirement: Stated license scope

`LICENSE` and the README SHALL state which license applies to which files: CC BY 4.0 to the texts, images, the files of the releases and the rows of the order example, and the MIT License to every other file except the two license texts. `LICENSE` SHALL hold this scope and the MIT text; `LICENSE-CONTENT` SHALL hold the text of CC BY 4.0.

#### Scenario: A reader wants to reuse a script or a passage

- **WHEN** the reader opens the README license section or `LICENSE`
- **THEN** they can tell which license applies and find both license texts.

# publication Specification

## Purpose

Give readers anonymous access to current research about AI across the 1C development lifecycle, source evidence and interactive learning materials.

## Requirements

### Requirement: Anonymous access to the report

The publication SHALL give a director one public URL for the executive summary, all research chapters, sources, templates and slides, usable on mobile and desktop without authentication.

#### Scenario: Read and share the report

- **WHEN** a reader opens the public URL in a fresh browser
- **THEN** the reader can read the dated summary, navigate the chapters, follow original sources and download the slide deck and measurement sheet.

### Requirement: Topic map and orientation

The publication SHALL provide an overview on the landing page and a complete, grouped library on the stage map. Every research chapter SHALL identify its topic and offer a route back to that topic in the library.

#### Scenario: A reader arrives without prior context

- **WHEN** the reader opens the shared landing page
- **THEN** the reader can proceed to the stage map, compare alternatives or open the library of chapters and downloads.

#### Scenario: A reader arrives through a deep link

- **WHEN** the reader opens any chapter or continuation directly
- **THEN** the page names its topic and links to the corresponding group in the library.

### Requirement: Interactive learning from example to project

The publication SHALL link to an optional example-based lesson that lets readers explore order behavior, compare team situations and inspect the steps from request to release.

#### Scenario: A reader learns without context

- **WHEN** the reader changes whether an order has an address and whether to save or post it
- **THEN** the lesson explains the expected 1C behavior and how the team would check it, identifying the example as instructional.

#### Scenario: A reader connects the example to work

- **WHEN** the reader moves to tool choice or project delivery
- **THEN** contextual options change the visible explanation and the reader can go back, follow a source, or open deeper material directly.

#### Scenario: A reader arrives by a saved link

- **WHEN** the reader opens a prior topic URL or disables JavaScript
- **THEN** a direct route to the topic and its linked materials remains readable and regular browser navigation continues to work.

### Requirement: Research by lifecycle stage

The separate stage map SHALL cover seven stages of 1C delivery. Each stage SHALL identify what AI can do, which tools the team can use, which person decides, the resulting handoff and at least one source. The publication SHALL distinguish infrastructure capabilities from native 1C support, and measurements from estimates.

#### Scenario: Studying options before choosing a process

- **WHEN** a reader selects a stage such as testing
- **THEN** the reader can identify what to give the assistant, what the team runs with 1C, and how to inspect the evidence and product limitations.

#### Scenario: Existing lesson bookmark

- **WHEN** a reader follows a saved example or project link
- **THEN** the learning guide and its materials remain reachable.

### Requirement: Continuous reading route

The landing page SHALL show the outline of the delivery process and link to the separate stage map. On the map, readers SHALL be able to follow a single example across all stages. Each stage SHALL show the contribution of AI, the human decision, the handoff and a next action.

#### Scenario: A reader loses track after seeing the stage list

- **WHEN** a reader opens a stage or follows the next-stage action
- **THEN** the map identifies the current stage, explains a concrete outcome and shows where to go next.

#### Scenario: A reader follows evidence

- **WHEN** a reader opens a supporting chapter from the stage map
- **THEN** the resource link describes the material and the chapter offers a route back to the stage.

### Requirement: Decision-making landing page

The public root SHALL explain the development lifecycle in plain language, state the research conclusion and evidence limits, and link to the full comparison of options. It SHALL summarize how the team assigns responsibility for checking and releasing a change.

#### Scenario: Director needs the full picture on the first visit

- **WHEN** the director scrolls the home page
- **THEN** the page shows a sourced case with its limitations, a process outline, a summary of tools and the order in which people accept the work.

### Requirement: Orientation for a reader following a shared team guide

The publication SHALL help a first-time reader reach the team guide from the opening overview and understand its conclusion before detailed instructions. The guide SHALL offer direct named links to its AI tasks, acceptance example and measured evidence.

#### Scenario: A director follows the shared link

- **WHEN** the director opens the guide on a phone or desktop
- **THEN** the entry shows the practical takeaway, distinguishes measured time from estimated time and provides a path to the relevant evidence or example.

#### Scenario: A reader follows a topic

- **WHEN** a reader uses a topic link, the section opens without requiring JavaScript
- **THEN** the reader can read the section and navigate back to the guide, preserving return context when available.

### Requirement: Research conclusion on the first screen

The landing page SHALL state the research conclusion, the limits of the published evidence and the route to the stage map within the first screen at 1440×900 and on a 390 px wide phone. The conclusion SHALL say that AI helps a 1C team when the team has an agreed order of work and has chosen the tool and process after studying the options.

#### Scenario: Director opens the shared link

- **WHEN** a director opens the landing page on a desktop or phone
- **THEN** the first screen shows the conclusion, one sentence on how strong the public evidence is and visible links to the stage map and to a comparison of options, including continuing without AI

#### Scenario: Claims are sourced

- **WHEN** the landing page or a slide states a number, date or product capability
- **THEN** a link to an open primary source is one click away and the stated value matches the source

### Requirement: Plain-language briefing

The briefing slides SHALL open with the conclusion and use plain Russian a non-programmer can follow. They SHALL cover the stage map with AI and human roles, tools that work today, the order of work, the evidence and its limits, the latest public Astra Developer Platform material and the decisions the director makes next. The slides SHALL NOT propose a pilot stage or mention Herdr.

#### Scenario: Director reads the slides without a presenter

- **WHEN** the director opens the HTML, PPTX or PDF briefing
- **THEN** every slide has a one-sentence takeaway as its title, unexplained abbreviations are absent and each number cites its source

### Requirement: Legacy anchors stay out of navigation

Legacy bookmark anchors SHALL route old URLs to their sections when JavaScript runs. When JavaScript is disabled, the landing page SHALL bring the reader to the corresponding section or a named route to that section. Alias markers SHALL add no links, text or accessibility stops.

#### Scenario: Keyboard user tabs through the landing page

- **WHEN** a reader moves through the landing page with Tab
- **THEN** focus visits only visible controls, and an old bookmark such as `#experience` still reaches its section

### Requirement: Chapters split under the file size limit keep their publication

A chapter whose source approaches the 20 000-byte repository limit SHALL continue in a separate source file cut at a level-2 heading, without changes to its text. The first file SHALL link to every level-2 section of the continuation, and the continuation SHALL link back to the first file. The site build SHALL join the files into one chapter, so the published pages, their addresses and section anchors do not depend on the split.

#### Scenario: A reader follows a saved link

- **WHEN** a reader opens a saved address such as `docs/operating-model-02.html#публичные-кейсы-и-стандарты-как-читать-цифры`
- **THEN** the page shows that section with the navigation to the chapter's other pages and its topic.

#### Scenario: An editor reads the sources

- **WHEN** an editor opens the first file of a split chapter on GitHub
- **THEN** its closing section links to each section of the continuation, and the continuation links back.

#### Scenario: A director downloads the working order

- **WHEN** a director opens the DOCX or PDF of the decision guide or the working order from the release
- **THEN** the document contains every section of the chapter in order.

### Requirement: The first file of a split chapter resolves its reference links alone

The site build SHALL stop when the first file of a split chapter, read without its continuation, renders its reference links differently than the same text in the joined chapter.

#### Scenario: A definition stays only in the continuation

- **WHEN** the first file uses a reference link whose definition is only in the continuation file
- **THEN** the build stops and names the first file.

#### Scenario: Reference-like text inside code

- **WHEN** the first file shows `[x][y]` inside a code block or inline code
- **THEN** the build passes.

### Requirement: Reproducible guide revision

The source build SHALL reproduce the release recovery instructions, the dated access terms of EDT and the API, the distinction between measurements and estimates, the lesson checks and the reader navigation. The chapter and briefing downloads SHALL carry the same conclusions and sources as the relevant HTML.

#### Scenario: Rebuild the guide from source

- **WHEN** the guide and downloads are generated from the project sources
- **THEN** the recovery instructions cover documents created after the backup, the evidence distinguishes measurements from estimates, the access comparison distinguishes EDT and API terms, and T2 distinguishes confirmation from cancellation.

#### Scenario: Follow a link into a chapter

- **WHEN** a reader opens a chapter fragment or follows a continuation or return link
- **THEN** the reader arrives at the named content on its generated page with a route back to the relevant topic or originating page.

#### Scenario: Compare API tariff capacity and continue reading from the team guide

- **WHEN** a reader consults the API tariff terms or follows the link from the measurement formulas back to the chapter opening
- **THEN** the tariff text applies the 1–100 user limit to a single tariff, explains that one 1C:ITS account may have multiple tariffs, and the measurement link preserves the team context when present.

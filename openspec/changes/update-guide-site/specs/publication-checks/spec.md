## ADDED Requirements

### Requirement: Published addresses are recorded

The repository SHALL record the published addresses in `scripts/published-addresses.json`: every page with its ids, the links with a reading context (`stage`, `from` or `part`) and the old PDF paths. The recording command SHALL only add addresses.

#### Scenario: A page gets a new address

- **WHEN** a page, an id, a link with a reading context or a release file is not in the list
- **THEN** the unit tests fail and name the recording command.

#### Scenario: An edit moves a section to another page

- **WHEN** a recorded id is no longer on its page
- **THEN** the unit tests fail and name the address, and the recording command fails without writing the list.

### Requirement: Recorded addresses open

Over HTTP every recorded address SHALL show its place or a visible link to the new place, with JavaScript and without it. From the disk the existing pages, their links and the links to the releases SHALL open. The redirect of an old PDF address is not expected there.

#### Scenario: A reader opens an old bookmark

- **WHEN** the reader opens a recorded page with an id, with JavaScript or without it
- **THEN** the section, or the link to its new place, is in the window.

#### Scenario: A reader opens an old PDF address

- **WHEN** the reader opens the former address of a PDF under the project path
- **THEN** the site's 404 page redirects to the release, and without JavaScript the reader picks the PDF from its list.

### Requirement: Every page passes the accessibility check

The browser scenarios SHALL run axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules and its best practices on every page. Violations the site already has SHALL be listed by page, rule and element with a reason. A violation outside the list and a listed violation that is gone SHALL both fail the run.

#### Scenario: A change adds a violation

- **WHEN** a page gets a violation that is not in the list
- **THEN** the check fails and names the page, the rule and the element.

#### Scenario: A known violation is fixed

- **WHEN** a listed violation no longer occurs
- **THEN** the check fails until its line is removed from the list.

### Requirement: Pages keep their layout with large text on a phone

On screens 320, 360, 390 and 412 CSS pixels wide, with the text at 100, 130, 160 and 200 percent, every page SHALL stay within the width of the screen. No text SHALL be cut off, lie over other text or be covered by a block that stays on the screen. The lines of a text SHALL NOT stand closer than the size of its letters. A link or a button outside running text SHALL be at least 24 CSS pixels high.

#### Scenario: A reader has set large text on the phone

- **WHEN** the reader opens a page at 360 CSS pixels with the text at 160 percent
- **THEN** the bar with the link to the map grows and moves the page down, and long words and buttons wrap inside the screen.

#### Scenario: A reader follows a link to a place inside a page

- **WHEN** a link leads to a stage, a tab or a heading by its address
- **THEN** the heading is on the screen as a whole and nothing lies over it.

### Requirement: Long words are divided with a hyphen

The build SHALL mark where long Russian words may be divided, so that the hyphens do not depend on the browser. A wide screen and the printed editions SHALL NOT use the marks. A word SHALL NOT break without a hyphen, except for addresses and code and, at 200 percent, a word wider than its line.

#### Scenario: The browser has no hyphenation for Russian

- **WHEN** such a browser shows a long word at the end of a line on a phone
- **THEN** the word is divided at a mark of the build and gets a hyphen.

### Requirement: The large text check covers every kind of fault

The browser scenarios SHALL enlarge the text in three ways: every font size, the text size setting of Chrome on Android and the font size of the browser. The labels of a drawing follow the same rules as the text. Every kind of fault SHALL have a small example page.

#### Scenario: A change breaks a page with large text

- **WHEN** text is cut off, overlapped or covered, or the page is wider than the screen, at any of these sizes
- **THEN** the check fails and names the page, the size and the text.

#### Scenario: The check itself loses a kind of fault

- **WHEN** a change of the check stops it from finding one kind of fault
- **THEN** the example page with this fault fails.

## MODIFIED Requirements

### Requirement: Every change is checked before publication

CI SHALL start by hand only. The maintainer SHALL run it on the last commit of a pull request before the merge, and a merge without its successful result SHALL be refused. A run SHALL include script lint, HTML validation, unit tests of the checks, internal link and fragment checks, download consistency checks and browser scenarios. A failure in any of them SHALL fail the run.

#### Scenario: A change breaks an internal anchor

- **WHEN** a pull request removes an id that another page links to
- **THEN** the link check fails and names the source file and the missing fragment.

#### Scenario: A change renames a heading that a Markdown link points to

- **WHEN** a pull request renames or removes a heading of a Markdown file while a relative link in the same or another Markdown file points to its fragment
- **THEN** the link check fails and names the source file, the line and the missing fragment.

#### Scenario: A price changes only in the HTML

- **WHEN** a dated fact listed for a download changes in its HTML chapter but not in the PDF or DOCX, including a digit added in front of a price or a date
- **THEN** the download check fails and names the file and the fact.

#### Scenario: A download loses the agreed order rule

- **WHEN** a current DOCX or PPTX download no longer contains the warning-only rule listed in its download facts
- **THEN** the download check fails and names the missing rule and the file.

#### Scenario: A sentence changes only in the HTML of a printed edition

- **WHEN** a paragraph, list item, table cell or subheading of a chapter is added, changed or removed, its text does not repeat elsewhere in the printed part of the chapter, and its PDF is not reprinted
- **THEN** the download check fails and names the PDF and the text that differs: the HTML file and line of text missing from the PDF, or the PDF line missing from the HTML.

#### Scenario: An external source stops answering

- **WHEN** an external page linked from an HTML page or the README stops answering, and it is not on astra.ru or code.1c.ai
- **THEN** the manual link run fails and names the file and the link, and pull requests are not blocked.

#### Scenario: A pull request has not been checked yet

- **WHEN** a pull request is opened or gets a new commit and nobody has started CI on this commit
- **THEN** GitHub does not start CI by itself and refuses the merge until a manual run on this commit passes.

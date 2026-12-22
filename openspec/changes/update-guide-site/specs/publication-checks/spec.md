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

On screens 320, 360, 390 and 412 CSS pixels wide, with the text at 100, 130, 160 and 200 percent, every page SHALL stay within the width of the screen. No text SHALL be cut off, lie over other text, break inside a word without a hyphen or be covered by a block that stays on the screen when the page opens. The lines of a text SHALL NOT stand closer than the size of its letters, and the labels of a drawing follow the same rules. After a jump to a stage, a tab or a heading by its address, the heading SHALL be on the screen as a whole. The build SHALL mark where long Russian words may be divided, so that the hyphens do not depend on the browser; a wide screen and the printed editions SHALL NOT use the marks. Addresses and code MAY break anywhere, and at 200 percent so MAY a word wider than its line. A link or a button outside running text SHALL be at least 24 CSS pixels high. The browser scenarios SHALL enlarge the text in three ways: every font size, the text size setting of Chrome on Android and the font size of the browser.

#### Scenario: A reader has set large text on the phone

- **WHEN** the reader opens a page at 360 CSS pixels with the text at 160 percent
- **THEN** the bar with the link to the map grows and moves the page down, and long words and buttons wrap inside the screen.

#### Scenario: A change breaks a page with large text

- **WHEN** text is cut off, overlapped or covered, or the page is wider than the screen, at any of these sizes
- **THEN** the check fails and names the page, the size and the text.

#### Scenario: The check itself loses a kind of fault

- **WHEN** a change of the check stops it from finding one of the faults above
- **THEN** the small example page with this fault fails.

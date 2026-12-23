# publication-checks Specification

## Purpose

Gate every change to the published guide: links and addresses resolve, downloads agree with their pages, the look, the layout and the accessibility hold on every page, and the order example behaves as described.

## Requirements

### Requirement: Every change is checked before publication

The maintainer SHALL run all checks on the last commit of a pull request before the merge. CI and CodeQL SHALL start by hand only, for the checks that `npm run check` does not have. The checks SHALL include script lint, HTML validation, unit tests of the checks, the comparison of the pages with their build, internal link and fragment checks, download consistency checks and browser scenarios. A failure in any of them SHALL stop the merge.

#### Scenario: A change breaks an internal anchor

- **WHEN** a pull request removes an id that another page links to
- **THEN** the link check fails and names the source file and the missing fragment.

#### Scenario: A change renames a heading that a Markdown link points to

- **WHEN** a pull request renames or removes a heading of a Markdown file while a relative link in the same or another Markdown file points to its fragment
- **THEN** the link check fails and names the source file, the line and the missing fragment.

#### Scenario: A price changes only in the HTML

- **WHEN** a dated fact listed for a download changes in its HTML chapter but not in the PDF or the PowerPoint copy, including a digit added in front of a price or a date
- **THEN** the download check fails and names the file and the fact.

#### Scenario: A download loses the agreed order rule

- **WHEN** a current PDF or PPTX download no longer contains the warning-only rule listed in its download facts
- **THEN** the download check fails and names the missing rule and the file.

#### Scenario: A sentence changes only in the HTML of a printed edition

- **WHEN** a paragraph, list item, table cell or subheading of a chapter is added, changed or removed, its text does not repeat elsewhere in the printed part of the chapter, and its PDF is not reprinted
- **THEN** the download check fails and names the PDF and the text that differs: the HTML file and line of text missing from the PDF, or the PDF line missing from the HTML.

#### Scenario: An external source stops answering

- **WHEN** an external page linked from an HTML page or the README stops answering, and it is not on astra.ru or code.1c.ai
- **THEN** the manual link run fails and names the file and the link, and the merge is not blocked.

#### Scenario: A pull request gets a new commit

- **WHEN** a pull request is opened or gets a new commit
- **THEN** GitHub starts neither CI nor CodeQL by itself, and the maintainer merges only after all checks pass on this commit.

#### Scenario: A Word file gets into the tree

- **WHEN** a DOCX is in the repository folder, even a listed one, or a PDF or PPTX is not in the list of downloads
- **THEN** the download check fails and names the file.

### Requirement: Pages equal their build

Every page, style and script in the root SHALL equal its build from `courses/ai-sdlc`. Only `404.html` SHALL be kept by hand. The text of a release instruction, a price or a term SHALL therefore be edited in its source.

#### Scenario: A built page is edited by hand

- **WHEN** a page in the root differs from its build, or a page is neither built nor listed as kept by hand
- **THEN** `npm run check:site` fails and names the file.

### Requirement: The current PDFs can be reprinted

The repository SHALL contain a command that prints `training/briefing.pdf` from `training/briefing.html` with the page's own print styles and prints `docs/decision.pdf` and `docs/operating-model.pdf` from the pages of their chapters with a versioned guide print layout. The printed guides SHALL exclude chapter navigation and preserve the content blocks checked against the HTML.

#### Scenario: A current printed edition changes

- **WHEN** the maintainer runs `npm run print:pdf` after editing the briefing or a printed guide chapter
- **THEN** all three current PDFs are printed from the repository HTML and the download check passes.

### Requirement: The order example behaves as the guide describes

The order example SHALL model three business cases: posting with an address without a warning, posting without an address with a warning and no additional user answer, and saving a draft without a warning. It SHALL NOT require confirmation or cancellation choices for the empty-address case. The page SHALL describe these as expected results of a teaching model, not as evidence that a document was posted on 1C. Without JavaScript the page SHALL show the same rules as text.

#### Scenario: The manager posts an order without an address

- **WHEN** the address is empty and the action is posting
- **THEN** the model shows the warning and the expected successful posting result without a further user decision, and asks the reader to verify the actual form and saved result on the platform.

#### Scenario: A reader has JavaScript disabled

- **WHEN** the practice page loads without JavaScript
- **THEN** the controls stay hidden and the fallback paragraph describes all three business cases without a confirmation step.

### Requirement: Published routes keep working

Legacy fragments on the landing page SHALL lead to their new pages. A chapter opened from a stage, a practice step or a landing-page section SHALL offer a return link to the same place. The links to other chapters, their parts and templates SHALL keep that context.

#### Scenario: A reader returns from a chapter

- **WHEN** the reader opens a chapter from a stage and follows its return link
- **THEN** the stage page opens at the same stage.

#### Scenario: A reader reads the second part before going back

- **WHEN** the reader opens a chapter from a stage, goes to its second part and follows the return link
- **THEN** the stage page opens at the stage the reader came from.

#### Scenario: A chapter address carries an unknown return parameter

- **WHEN** a chapter opens with a `stage` or `from` value the site does not know
- **THEN** the chapter links stay unchanged and no script from the address runs.

### Requirement: The README explains the example and the checks

The README SHALL start with the order example as request, agreed rule and expected outcomes that match the page. It SHALL include an English summary, the repository layout, the local preview and check commands, and a link to the security policy.

#### Scenario: A reviewer reads the README without opening the site

- **WHEN** a reviewer reads the first screen of the README
- **THEN** they can state what the example checks and which command verifies it.

### Requirement: Pinned dependencies are refreshed by reviewable pull requests

The repository SHALL configure Dependabot version updates for GitHub Actions and for npm in `.github/dependabot.yml`, weekly and grouped per ecosystem, so that pinned action commits and exact package versions do not go stale unnoticed. Each update SHALL arrive as a pull request that passes the same checks as any other before the merge.

#### Scenario: A pinned action or package has a new release

- **WHEN** a new release of a pinned GitHub Action or npm package appears
- **THEN** Dependabot proposes one grouped pull request for its ecosystem within the week, and the maintainer runs the ordinary checks on it.

#### Scenario: A new ecosystem is pinned without an updater

- **WHEN** the repository has workflow files or an npm lockfile but `.github/dependabot.yml` lacks the matching ecosystem, or its entry is not weekly and grouped
- **THEN** the unit tests fail and name the ecosystem.

### Requirement: Workflow actions are pinned and tokens are read-only

GitHub Actions referenced by the repository workflows SHALL be pinned to full commit SHAs with a version comment, and workflows SHALL request only the permissions they need with repository contents read-only; no workflow SHALL rely on a mutable action tag or a write-capable default token.

#### Scenario: A workflow adds an unpinned action

- **WHEN** a workflow references a GitHub Action by a mutable tag or branch instead of a full commit SHA
- **THEN** the change is rejected until the action is pinned to a commit SHA.

#### Scenario: A workflow requests unnecessary write access

- **WHEN** a workflow requests write permission for repository contents that its checks do not need
- **THEN** the permission is reduced to read-only.

### Requirement: Downloads carry the headings and text of their page

Every current PDF and PPTX download SHALL start with the first-level heading of its first HTML page. The Title field of a PDF SHALL be that heading or the title of the page. The PowerPoint copy of the briefing SHALL be compared with the briefing page in both directions, as the PDFs are: headings, numbers, dates and all other text.

#### Scenario: A guide is printed without its heading

- **WHEN** a PDF does not start with the heading of its chapter, or its Title field is empty
- **THEN** the download check fails and names the PDF and the missing heading or field.

#### Scenario: The PowerPoint copy differs from the page

- **WHEN** a number, a date or a slide heading of the PowerPoint copy differs from the briefing page
- **THEN** the download check fails and names the file and the text that differs.

#### Scenario: A download is damaged

- **WHEN** a listed download is missing or cannot be read
- **THEN** the download check fails and names the file.

### Requirement: A release is prepared before it is published

The repository SHALL contain a command that records the digests of the local downloads and moves the release links in the sources to a new tag, without uploading anything. The local checks SHALL pass with these digests before the release is published. The command SHALL refuse a changed archived file. The coordinator SHALL publish the release before merging the branch and SHALL NOT replace the files of a published release.

#### Scenario: A branch reprints a guide

- **WHEN** the branch has all the release files locally, records them under a new tag and rebuilds the pages
- **THEN** the restore check passes without downloading anything.

#### Scenario: A page keeps the previous release link

- **WHEN** a page that must link a download still has the link of another tag
- **THEN** the restore check fails and names the page and the expected link.

### Requirement: Renamed headings keep their ids

A renamed first-level heading SHALL keep the id it was published under. The unit tests SHALL fail when an id of a first-level heading is lost.

#### Scenario: A heading is renamed without its old id

- **WHEN** a built page no longer has the recorded id of its first-level heading
- **THEN** the check of the recorded addresses names the page and the id.

### Requirement: An opened section starts under the header

After a jump to an anchor the heading SHALL be below the fixed header and not lower than 140 CSS pixels from the top of the window, except where the page ends sooner.

#### Scenario: A reader opens a link from the contents

- **WHEN** the reader opens a section from the contents
- **THEN** the lower edge of the header is above the heading and the heading is within the first 140 CSS pixels.

### Requirement: Accessibility of opened blocks

The axe-core check SHALL also run with every stage, practice step and collapsed block opened, and at 320 CSS pixels.

#### Scenario: A violation is inside a collapsed block

- **WHEN** an element inside a collapsed stage breaks a rule
- **THEN** the check names the page, the rule and the element.

### Requirement: The look is checked

The checks SHALL reject a size or a weight of text written as a value in the styles of the guide, a fourth breakpoint, a rule for a class or an element that no page has, and a selector with rules in two stylesheets. They SHALL compare the variables shared with the other course with a list that has a version and a date.

#### Scenario: An author writes a size as a number

- **WHEN** a stylesheet of the guide sets a font size in pixels
- **THEN** `npm run lint:css` fails and names the line.

#### Scenario: A shared variable changes in one place

- **WHEN** a shared variable gets a new value and the agreed list does not
- **THEN** the unit test fails and shows the variable.

### Requirement: Published addresses are recorded

The repository SHALL record the published addresses in `scripts/published-addresses.json` and, for the pages under `docs/`, in `scripts/published-chapter-addresses.json`: every page with its ids, the links with a reading context (`stage`, `from` or `part`) and the old PDF paths. The recording command SHALL only add addresses.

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

The browser scenarios SHALL run axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules and its best practices on every page. Any violation SHALL fail the run; there is no list of known violations.

#### Scenario: A change adds a violation

- **WHEN** a page gets a violation
- **THEN** the check fails and names the page, the rule and the element.

### Requirement: Pages keep their layout with large text on a phone

On screens 320, 360, 390 and 412 CSS pixels wide, with the text at 100, 130, 160 and 200 percent, every page SHALL stay within the width of the screen. No text SHALL be cut off, lie over other text or be covered by a block that stays on the screen. The lines of a text SHALL NOT stand closer than the size of its letters. A link or a button outside running text SHALL be at least 24 CSS pixels high.

#### Scenario: A reader has set large text on the phone

- **WHEN** the reader opens a page at 360 CSS pixels with the text at 160 percent
- **THEN** the bar with the link to the contents grows and moves the page down, and long words and buttons wrap inside the screen.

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

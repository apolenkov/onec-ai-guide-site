## ADDED Requirements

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

# onec-order-rule Specification

## Purpose

Show the agreed warning-only order rule in the 1C language, with a test of the README table that CI runs without the 1C platform.

## Requirements

### Requirement: The order rule is written and tested in the 1C language

The repository SHALL contain the order rule as a 1C common-module function that decides whether to show an informational warning. The function SHALL return true only when the operation is posting and the address is empty, including a string of ordinary spaces. It SHALL take no confirmation flag. The form example SHALL display the message without asking for an answer, stopping the write because of the address, resetting another validation's refusal, or repeating the write. A test SHALL check the function against every row of the README table. CI SHALL run the test with OneScript and SHALL fail when a row disagrees or when BSL Language Server reports a diagnostic in the module.

#### Scenario: An order is posted without an address

- **WHEN** the operation is posting and the address is empty or contains only ordinary spaces
- **THEN** the function returns true to request an informational warning, with no additional user decision in the agreed rule.

#### Scenario: A draft is saved without an address

- **WHEN** the manager saves a draft with an empty address
- **THEN** the function returns false, regardless of whether the address is empty or filled.

### Requirement: The README table and the tests share one list of rows

The three rows of the README table SHALL also be kept in `examples/order-address/cases.json`, with the `warning-only` policy and a boolean warning expectation. The OneScript test SHALL check every row, including filled, empty and ordinary-space input values where applicable, and SHALL report the checked rows and input combinations without claiming that a document was posted. The browser test SHALL fail when a row has no scenario or when posting an empty-address order requires another answer. A unit test SHALL fail when the file and the README table differ. Browser result text is checked by the browser scenarios; matching the row list alone does not prove a real platform result.

#### Scenario: A README row changes

- **WHEN** a row of the README table changes and `cases.json` does not
- **THEN** the unit test fails and shows both tables.

### Requirement: The example states its platform scope and evidence limits

The documentation SHALL identify the scenario as posting from the form of a previously saved, unposted order with other validation conditions met. It SHALL distinguish the OneScript decision test, BSL static analysis, the browser model and tests on a real 1C configuration. It SHALL NOT claim platform execution from the first three checks. Posting from a list, programmatic writing, exchange and the Post and close command SHALL require separate configuration-specific acceptance if included in a real task.

#### Scenario: A reviewer sees a successful OneScript run

- **WHEN** the decision test passes
- **THEN** the documentation still identifies real message display, form execution, writing, posting, rights and movements as requiring platform verification.

### Requirement: OneScript and BSL Language Server are pinned and verified

CI SHALL pin the OneScript and BSL Language Server releases to explicit versions and SHA-256 digests, and SHALL verify each downloaded archive or executable JAR against its digest before use. A checksum mismatch SHALL fail the job before the tool runs.

#### Scenario: Pinned OneScript archive is verified

- **WHEN** CI installs OneScript
- **THEN** the downloaded archive is checked against the pinned SHA-256, and a mismatch fails the run before the test executes.

#### Scenario: Pinned BSL Language Server JAR is verified

- **WHEN** CI installs BSL Language Server
- **THEN** the downloaded JAR is checked against the pinned SHA-256, and a mismatch fails the run before analysis.

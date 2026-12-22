# onec-order-rule Specification

## Purpose

Show the agreed warning-only order rule in the 1C language, with a test of the README table that runs without the 1C platform.

## Requirements

### Requirement: The order rule is written in the 1C language

The repository SHALL contain the order rule as a 1C common-module function that decides whether to show an informational warning. It SHALL return true only when the operation is posting and the address is empty, including a string of ordinary spaces. It SHALL take no confirmation flag.

#### Scenario: An order is posted without an address

- **WHEN** the operation is posting and the address is empty or contains only ordinary spaces
- **THEN** the function returns true to request an informational warning, with no additional user decision in the agreed rule.

#### Scenario: A draft is saved without an address

- **WHEN** the manager saves a draft with an empty address
- **THEN** the function returns false, regardless of whether the address is empty or filled.

### Requirement: The form example does not stop the order

The form example SHALL display the message without asking for an answer. It SHALL NOT stop the write because of the address, reset the refusal of another validation or repeat the write.

#### Scenario: Another check refuses the order

- **WHEN** the address is empty and another validation refuses the write
- **THEN** the message is shown and the refusal stays.

### Requirement: The rule is tested without the 1C platform

A OneScript test SHALL check the function against every row of the README table, and BSL Language Server SHALL analyze the 1C files. Both SHALL run in the 1C job of CI, started by hand after a change in `examples/order-address/`. The job SHALL fail when a row disagrees or when the analyzer reports a diagnostic.

#### Scenario: The 1C rule changes

- **WHEN** a pull request changes a file in `examples/order-address/`
- **THEN** it is merged only after the OneScript test and the analysis pass on its last commit.

### Requirement: The README table and the tests share one list of rows

The three rows of the README table SHALL also be kept in `examples/order-address/cases.json`, with the `warning-only` policy and a boolean warning expectation. A unit test SHALL fail when the file and the README table differ.

#### Scenario: A README row changes

- **WHEN** a row of the README table changes and `cases.json` does not
- **THEN** the unit test fails and shows both tables.

### Requirement: Every row is checked by the 1C test and in the browser

The OneScript test SHALL check every row, including filled, empty and ordinary-space addresses where applicable, and SHALL report the checked rows and input combinations without claiming that a document was posted. The browser test SHALL fail when a row has no scenario or when posting an order with an empty address requires another answer.

#### Scenario: A new row has no browser scenario

- **WHEN** a row is added to `cases.json` and to the README table only
- **THEN** the browser test fails and names the row.

### Requirement: The example states its platform scope and evidence limits

The documentation SHALL identify the scenario as posting from the form of a previously saved, unposted order with other validation conditions met. It SHALL distinguish the OneScript test, the static analysis, the browser model and tests on a real 1C configuration, and SHALL NOT claim platform execution from the first three.

#### Scenario: A reviewer sees a successful OneScript run

- **WHEN** the decision test passes
- **THEN** the documentation still identifies real message display, form execution, writing, posting, rights and movements as requiring platform verification.

### Requirement: Other ways of posting need their own acceptance

Posting from a list, programmatic writing, exchange and the Post and close command SHALL require separate acceptance on the configuration if a real task includes them.

#### Scenario: A real task includes exchange

- **WHEN** a team applies the rule to orders that come from an exchange
- **THEN** the documentation tells it to accept this way of posting separately.

### Requirement: OneScript and BSL Language Server are pinned and verified

CI SHALL pin the OneScript and BSL Language Server releases to explicit versions and SHA-256 digests, and SHALL verify each downloaded archive or executable JAR against its digest before use. A checksum mismatch SHALL fail the job before the tool runs.

#### Scenario: Pinned OneScript archive is verified

- **WHEN** CI installs OneScript
- **THEN** the downloaded archive is checked against the pinned SHA-256, and a mismatch fails the run before the test executes.

#### Scenario: Pinned BSL Language Server JAR is verified

- **WHEN** CI installs BSL Language Server
- **THEN** the downloaded JAR is checked against the pinned SHA-256, and a mismatch fails the run before analysis.

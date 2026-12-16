## ADDED Requirements

### Requirement: The order rule is written and tested in the 1C language

The repository SHALL contain the order rule as a 1C common-module function that decides whether a write must stop and ask the manager. A test SHALL check the function against every row of the README table that does not depend on the form. CI SHALL run the test with OneScript and SHALL fail when a row disagrees or when BSL Language Server reports a diagnostic in the module.

#### Scenario: The rule forbids posting without an address

- **WHEN** the function keeps asking after the manager has confirmed posting without an address
- **THEN** the test fails and names the row "Пустой, провести, затем подтвердить".

#### Scenario: A draft is saved without an address

- **WHEN** the manager saves a draft with an empty address
- **THEN** the function does not ask, and the test passes.

### Requirement: The README table and the tests share one list of rows

The rows of the README table SHALL also be kept in `examples/order-address/cases.json`. The OneScript test SHALL check the answer of the function for each row that does not depend on the form, the browser test SHALL fail when a row has no scenario on the practice page, and a unit test SHALL fail when the file and the README table differ. The result text of a row is not compared with the page.

#### Scenario: A README row changes

- **WHEN** a row of the README table changes and `cases.json` does not
- **THEN** the unit test fails and shows both tables.

## ADDED Requirements

### Requirement: The option choice always has a result

The decision chapter, the option sheet and its filled sample SHALL use one rule with three results: the allowed options, the allowed options with a possible gain, and the chosen option with its reason. Only the answers about the release method and the permitted data SHALL forbid options. Keeping the current way of work without AI SHALL be always allowed and SHALL be chosen when no allowed option offers a gain.

#### Scenario: The former rule left no option

- **WHEN** a team loses time searching the code, releases by hand from the Configurator and may send materials to an agreed service, without an HTTPS integration or an internal model
- **THEN** options А, Г and Д are allowed, no gain is expected and Д is chosen.

#### Scenario: The teaching order

- **WHEN** a team loses time on clarifications, releases by hand from the Configurator and may send only the anonymised text of a request
- **THEN** options А, Г and Д are allowed, a gain is possible for А and Г, and А is chosen because the text assistant is already agreed and there is no internal model.

#### Scenario: Neither code nor text may leave the company

- **WHEN** a team loses time on clarifications, may send neither code nor the text of a request and has no internal model
- **THEN** options Г and Д are allowed, no gain is expected and Д is chosen.

#### Scenario: Several options offer a gain

- **WHEN** more than one allowed option offers a gain
- **THEN** the rule prefers the option whose conditions are already confirmed and which changes the work least, and the chapter names the order of comparison.

### Requirement: The answer matrix is published and checked

The decision chapter SHALL show a matrix of every answer and option, including the answer about the queue for the test base. A test SHALL compare every combination of answers and conditions with expected results that are written separately from the rule.

#### Scenario: An editor changes one cell of the matrix

- **WHEN** a cell of the matrix no longer agrees with the expected results
- **THEN** the test fails and names the combination of answers.

### Requirement: Teaching results are expected results of their own task

The order figure on the landing page SHALL name its result as expected. A training task about another object SHALL state the expected results for the action of that object.

#### Scenario: A reader looks at the order figure

- **WHEN** a reader or a screen reader reaches the last block of the figure
- **THEN** it describes what should happen on the test base and does not claim that a check was run.

#### Scenario: A reader takes the phone task

- **WHEN** a reader plans the first session for a warning about an empty phone of a counterparty
- **THEN** the expected results describe saving the counterparty, not posting a document.

## MODIFIED Requirements

### Requirement: Actionable practice and measurement

The guide SHALL link to the exact acceptance checks for the warning-only teaching example. It SHALL state that an empty address triggers an informational warning and does not require an additional user answer or override other validation. The baseline platform cases SHALL use a previously saved, unposted order and distinguish expected results from executed checks. Metrics SHALL define a consistent selection of tasks and distinguish an unresolved failed release from recovery.

#### Scenario: A developer follows the reference for the empty address

- **WHEN** they open the full test card or try the example
- **THEN** T2 requires a warning and posting without an additional answer, the expected saved state is explicit, and platform execution is not inferred from the browser or OneScript model.

#### Scenario: Some released tasks are still under observation

- **WHEN** the team calculates the 14-day task defect rate
- **THEN** the numerator and denominator use the same completed observation cohort and an empty cohort has no percentage.

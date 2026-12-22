## ADDED Requirements

### Requirement: The look is checked

The checks SHALL reject a size or a weight of text written as a value in the styles of the guide, a fourth breakpoint, a rule for a class or an element that no page has, and a selector with rules in two stylesheets. They SHALL compare the variables shared with the other course with a list that has a version and a date.

#### Scenario: An author writes a size as a number

- **WHEN** a stylesheet of the guide sets a font size in pixels
- **THEN** `npm run lint:css` fails and names the line.

#### Scenario: A shared variable changes in one place

- **WHEN** a shared variable gets a new value and the agreed list does not
- **THEN** the unit test fails and shows the variable.

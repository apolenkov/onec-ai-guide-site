# onec-phone-example Specification

## Purpose

Show, on a real configuration dump whose address warning already respects self-pickup, how to
add a phone attribute, and check the whole example with one command: BSL format,
BSL lint and the rule decision test, none of which needs the 1C platform.

## Requirements

### Requirement: The example ships a starting dump and a finished solution

The repository SHALL keep two 1C configuration dumps under `examples/order-phone/`:
`start/` without the phone attribute and `config/` with the finished rule. The finished
solution SHALL keep the rule in the exported functions of the common module
`ЗаказыПокупателейКлиентСервер` only, and the document form SHALL call those functions
instead of carrying the rule.

#### Scenario: A newcomer starts from the plain dump

- **WHEN** a reader loads `start/` in the Configurator and repeats the README steps
- **THEN** the dump already contains the address rule with self-pickup and no phone code, and
  `npm run check:order-phone -- --dir examples/order-phone/start` reports what is still missing.

### Requirement: Warning texts follow the user-visible text standards

The form module SHALL show both warnings with `СообщениеПользователю` and wrap each user-visible
text in `НСтр`, with tab indentation and no leftover exclamation marks from earlier drafts.

#### Scenario: The phone message is localized

- **WHEN** the posting from the form misses a phone
- **THEN** the form shows the `НСтр` text about the empty phone and the write continues, and the
  address message keeps the single sentence ending with a period.

### Requirement: Both decisions are tested without the 1C platform

A OneScript 2.2.0 test SHALL check both common-module functions against every row of
`examples/order-phone/cases.json`: empty phone, spaces, filled phone and draft save for the
phone; empty address without self-pickup, empty address with self-pickup, filled address,
spaces and draft save for the address. The test SHALL print each case, SHALL take the module
path as an optional argument, and SHALL exit with code 1 on any mismatch and when no case ran.
A dump whose common module lacks the phone function SHALL fail with a message that names the
step to add it.

#### Scenario: The phone rule flips a condition

- **WHEN** `И` becomes `Или` in the phone function
- **THEN** the test fails with code 1 and shows the failed case.

#### Scenario: Self-pickup stays silent

- **WHEN** the address is empty and self-pickup is true and the order is posted
- **THEN** the test confirms the function returns false and no warning is requested.

### Requirement: One command checks format, lint and decisions

`examples/order-phone/check.ts` SHALL run with the Node.js standard library only and, with no
arguments: copy the checked dump to a temporary directory, run the BSL Language Server 1.1.0-rc.11
`format` command on the copy and fail with the file and line when any `.bsl` differs from the
formatted copy after dropping BOM, CR and the final newline; run the 1.0.7 `analyze` command and
fail on any diagnostic, on a missing or empty report, or when the report covers a number of files
other than the number of `.bsl` files; then run the OneScript test. `--dir <folder>` SHALL check
that dump instead of `config/`. `--fix` SHALL write the formatter result back preserving each
original's BOM, line endings and final newline. `--self-test` SHALL corrupt a temporary copy
(`И` to `Или` in the rule, one line indentation, and a call to the outdated `Сообщить` that the
linter must catch) and fail unless the format check, the lint and the test all fail. `--install`
SHALL download the pinned toolchain into `.cache/order-phone/`, verify
each artifact against its pinned SHA-256, and delete a mismatched download with exit code 1.
`JAVA`, `OSCRIPT`, `BSLLS_JAR` and `BSLLS_FORMAT_JAR` SHALL override the cached paths. A missing
Java 21, or a Java older than 21, SHALL produce a message that says `Нужна Java 21`.

#### Scenario: A rule edit misses the format

- **WHEN** a contributor edits a `.bsl` with space indentation and runs the command
- **THEN** the command exits 1, prints the file and the first differing line, and `--fix` repairs it.

#### Scenario: The formatter pre-release is pinned on purpose

- **WHEN** the format check runs
- **THEN** it uses 1.1.0-rc.11 because `format` crashes in the stable 1.0.7 (issue 4575) and
  rc.12 already requires Java 25, and both JARs were verified against pinned digests.

### Requirement: The check code passes the strict repository gates

`check.ts` SHALL pass the repository's strict ESLint and TypeScript checks without any
suppression comment, and `package.json` SHALL expose it as `npm run check:order-phone`.

#### Scenario: The tooling itself degrades

- **WHEN** a change adds an ESLint suppression or a type error to `check.ts`
- **THEN** `npm run check:static` fails.

### Requirement: CI runs the example in the manual 1C job

The `onec` job of CI SHALL install the pinned toolchain, run `npm run check:order-phone` and run
the `--self-test` mode, while keeping the existing order-address test and analysis steps.

#### Scenario: The example changes

- **WHEN** a change in `examples/order-phone/` is ready
- **THEN** the maintainer runs `npm run check:order-phone` locally and the manual CI job repeats
  install, check and self-test with the pinned digests.

### Requirement: The README separates checked from unchecked

The example README SHALL give the manual steps with a TypeScript counterpart each, the install
and command list, what each check proves and what it does not (OneScript does not execute the
form, the linter does not catch a missing `НСтр`, the formatter is a pre-release), the practice
table with links and the check date, a `Проверено на учебной платформе` section that says
`ещё не проверено` until a platform run exists, and a `Следующий уровень` section that promises
no unexecuted YAxUnit, Vanessa or vanessa-runner run.

#### Scenario: Platform evidence is missing

- **WHEN** no platform run of the example exists
- **THEN** the README states `ещё не проверено` and does not claim form or posting behavior.

# research-library Specification

## Purpose

Help a 1C team select an AI use case from public evidence and evaluate it against comparable work, acceptance tests and delivery metrics.

## Requirements

### Requirement: Evidence-based 1C AI development operating model

The library SHALL provide dated evidence on AI in 1C, distinguish measurements from estimates, and show a director how to organize human responsibilities, AI tasks and verifiable handoffs throughout the development lifecycle for ordinary backlog work, without requiring a separate pilot.

#### Scenario: A lead organizes the regular backlog

- **WHEN** a lead opens the library
- **THEN** the lead can find original sources, cases, tool prerequisites, learning material, a worked example from request to release and a comparison protocol with quality checks.

#### Scenario: A team applies the operating model

- **WHEN** a team follows the public guide or presentation
- **THEN** it can select a 1C change, assign people, supply bounded context to AI, validate implementation on a test base and decide about release using recorded results.

#### Scenario: The director compares alternatives before adopting a process

- **WHEN** a director studies the evidence before deciding what to implement
- **THEN** the director can compare tool and data routes, compare process options independently, identify missing information, and choose adoption, a bounded technical check or the current way of working.

### Requirement: Reusable AI-assisted delivery patterns for a 1C team

The guide SHALL distinguish normal 1C team practice from AI assistance and describe how a team using either the configuration repository or EDT/Git can perform and accept the same change. Patterns SHALL name a trigger, a bounded AI action, the accountable person, an observable acceptance artifact and the condition for escalation or rework.

#### Scenario: Choosing the checks for an extension or an update

- **WHEN** a team works on an extension or upgrades a supplier configuration
- **THEN** it can identify which versions to compare, which 1C checks and tests to run, and how to record the release and data recovery decision.

#### Scenario: Adopting the process in ordinary work

- **WHEN** a lead reads the follow-up
- **THEN** they can identify a minimum operating agreement, role handoffs and measurement boundaries, and trace facts to public primary sources.

### Requirement: AWS AI-DLC transition guide for a 1C team

The library SHALL describe AWS AI-DLC from dated primary sources, separate the method description from the agent rules package and its version, and show how a 1C team working in the Designer or EDT can run one ordinary request through the phases with recorded human approvals and compare it with its current process.

#### Scenario: A lead learns what AI-DLC changes

- **WHEN** a lead opens the AI-DLC document
- **THEN** the lead can see who starts each step, where people approve, which artifacts pass between phases, and the source and date of each fact.

#### Scenario: A team plans the transition

- **WHEN** a team prepares to try AI-DLC
- **THEN** it can measure a baseline on a comparable request, check the technical conditions for an agent in 1C (sources as text, command-line build, automated tests, the same delivery file on the test base) and decide on the next step from compared lead time, rework and defects.

### Requirement: AI-DLC findings in the existing chapters

The library chapters on lifecycle stages, choice, roles, team practice, delivery order, learning, measurement, evidence, business results, tools and the Astra platform SHALL state where AWS AI-DLC changes their advice, cite a primary source for each added fact and link to the AI-DLC guide. The library SHALL distinguish the stage catalog of the agent rules package from the route of a single request.

#### Scenario: A lead reads the stage map before trying AI-DLC

- **WHEN** a lead compares the package with a request from the team's queue
- **THEN** the lead can tell the number of stages in the package catalog from the stages that request passes through under its profile, and see whether the team is ready only for joint elaboration or also for an agent to build and test.

#### Scenario: A reader opens an existing chapter

- **WHEN** a reader opens a chapter listed in section 7 of the AI-DLC guide
- **THEN** the chapter shows the AI-DLC addition relevant to it, such as who approves the code plan and the release, the check of the tested delivery file or the waiting time for approvals, with a source and the limits of the evidence.

### Requirement: SDLC standard for a 1C team without AI

The library SHALL provide an SDLC standard for 1C teams without AI, with a minimum level for the Designer with the configuration repository and a target level for EDT with Git and continuous integration. Every practice SHALL cite an opened public source.

#### Scenario: A lead adopts the minimum level

- **WHEN** a team still works in the Designer with the configuration repository
- **THEN** the lead can find roles, task flow, source storage, branches and environments, review, automated checks, build and delivery, test bases, release, support and metrics with units at the minimum level, and the step towards the target level.

### Requirement: AI layer over the standard

For each step of the standard the library SHALL state what AI does, what a person checks, how the result is measured, and which data, security and model limits apply.

#### Scenario: A lead adds AI to one step

- **WHEN** a lead considers AI for a step of the standard
- **THEN** the lead sees the AI action, the human check, the metric and the limits for closed configurations and Russian models.

### Requirement: Worked example and adoption appendix

One ordinary 1C change SHALL run from request to release through the standard and the AI layer. The library SHALL give one screen that explains how a sound 1C SDLC works and how AI fits on it, without asking the reader for a decision, and an appendix that describes adoption on the ordinary backlog as ordered stages with exit conditions and no calendar dates.

#### Scenario: The executive director reads one screen

- **WHEN** the director opens the standard
- **THEN** one screen shows the current way of working, the standard, the AI layer, the benefit, what the team needs and where it starts, and links to the adoption appendix.

### Requirement: Adoption starts from the team's real work

The library SHALL NOT assume that automation or other practices already work in a team. It SHALL begin adoption with a conversation about the last real change, and SHALL show a 1C developer what the standard gives them without judging the current way of working.

#### Scenario: A developer sees the deck

- **WHEN** a 1C developer opens the deck
- **THEN** one slide names what gets easier for the developer and how the work with the team begins.

### Requirement: Stage A reaches other teams by a decision

The library SHALL state that teams other than the pilot team get stage A after the pilot by decision of the head of development, who owns the transition, and SHALL NOT give a date for it.

#### Scenario: A reader of another team looks for the next step

- **WHEN** the reader opens the adoption appendix of the standard
- **THEN** it says who decides that other teams get stage A, after the pilot, without a date.

### Requirement: Lead interview kit for a process audit

The library SHALL provide a 45-minute interview plan for a 1C team lead, grouped by the steps of the SDLC standard, where each question states what it finds out and which answer signals manual work, and a glossary of 1C terms with an opened source for each.

#### Scenario: The auditor talks to a lead

- **WHEN** the auditor prepares a conversation with a 1C team lead
- **THEN** the auditor has timed questions about the last real change, neutral replies to defensive answers and a sheet that records which operations are manual.

### Requirement: One-team pilot frame

The library SHALL provide a one-page pilot frame for one team: goal, 4-6 week time box, measures before and after and a success criterion, run on the ordinary backlog as stage A of the transition.

#### Scenario: The manager asks what the pilot proves

- **WHEN** the owner presents the pilot
- **THEN** the page states what is measured, what counts as success and what is out of scope.

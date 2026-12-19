# AI Toolkit English Expression Skill Specification

## Purpose

Create English Expression notes through the Toolkit Anki connection and show the result in chat.

## Requirements

### Requirement: English expression card creation

The Toolkit SHALL distribute an `anki-create-english-expression-card` skill wherever its remote Anki binding is supported. It SHALL use the shared `anki` skill's sync and write workflow.

#### Scenario: Marked expressions

- **WHEN** a user asks for cards from one or more marked English expressions
- **THEN** the skill creates one `English Expression` note per expression in deck `0.English`, with `Sentence`, `Expression`, and `Explanation` fields
- **AND** each `Sentence` uses Anki cloze syntax around only its own expression
- **AND** the explanation uses Definition, Synonyms, and Other Examples sections

#### Scenario: Unclear target or duplicate

- **WHEN** the target sentence, expression boundary, schema, or duplicate status is unresolved
- **THEN** the skill resolves that uncertainty before writing

### Requirement: Chat review of created cards

The skill SHALL report created card fields and write state in chat without requesting a local Anki window.

#### Scenario: A note is created

- **WHEN** a write has a confirmed result
- **THEN** the skill follows the shared Anki post-write sync workflow
- **AND** shows the stored card fields, tags, note ID, and separate write/sync status in chat
- **AND** it does not request a Browser window or a batch-validation call

#### Scenario: Preview requested

- **WHEN** the user requests only a preview
- **THEN** the skill shows the candidate fields without writing a note

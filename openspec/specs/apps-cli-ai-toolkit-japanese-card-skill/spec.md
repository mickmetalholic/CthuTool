# AI Toolkit Japanese Card Skill Specification

## Purpose

Create Japanese Vocabulary and Japanese Sentence notes through one Toolkit skill and show the result in chat.

## Requirements

### Requirement: Route Japanese targets to their note models

The Toolkit SHALL distribute an `anki-create-japanese-card` skill wherever its remote Anki binding is supported. It SHALL use the shared `anki` skill's sync and write workflow.

#### Scenario: Vocabulary target

- **WHEN** the user marks a Japanese word or expression to study
- **THEN** the skill prepares a `Japanese Vocabulary` note in `0.Japanese::Japanese Vocabulary`
- **AND** it fills `単語`, `読み方`, `穴埋め例文`, `例文`, and `意味`
- **AND** the blank replaces the sentence surface form with a short contextual English cue

#### Scenario: Grammar target

- **WHEN** the user marks a Japanese grammar construction to study
- **THEN** the skill prepares a `Japanese Sentence` note in `0.Japanese::Japanese Sentences`
- **AND** it fills `文`, `ヒント`, `訳`, and `メモ`
- **AND** it stores a canonical grammar point in `ヒント` and a natural construction cloze in `文`

#### Scenario: Ambiguous target

- **WHEN** the card type, target span, dictionary form, reading, or grammar pattern remains unclear
- **THEN** the skill asks for the needed clarification before writing

### Requirement: Chat review of created cards

The skill SHALL report created card fields and write state in chat without requesting a local Anki window.

#### Scenario: A note is created

- **WHEN** a write has a confirmed result
- **THEN** the skill follows the shared Anki post-write sync workflow
- **AND** shows the card type, stored fields, tags, note ID, and separate write/sync status in chat
- **AND** it does not request a Browser window or a batch-validation call

#### Scenario: Preview requested

- **WHEN** the user requests only a preview
- **THEN** the skill shows the candidate fields without writing a note

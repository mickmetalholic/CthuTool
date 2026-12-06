## Purpose

Connect Codex users of Cthu AI Toolkit to the remote Anki collection and keep note operations coordinated with AnkiWeb synchronization.

## ADDED Requirements

### Requirement: Codex Toolkit packages the Anki binding and skill

The Codex target SHALL package an MCP server named `anki` at `https://anki.example.invalid/mcp` and an `anki` skill that requires that binding. The Toolkit SHALL scope the integration to its existing Codex plugin identity.

#### Scenario: The Codex plugin discovers its bundled Anki tools

- **WHEN** `cthu-ai-toolkit-codex` is installed in a Codex profile without a user-level Anki MCP connection
- **THEN** Codex can load the plugin's `anki` skill and its bundled remote Anki tools
- **AND** the plugin exposes only the tools needed for connection checks, synchronization, collection inspection, note lookup, creation, and targeted field edits

#### Scenario: Other targets and existing plugins retain their configuration

- **WHEN** the Toolkit plans all targets or installs the Codex update alongside existing plugins
- **THEN** the `anki` skill and binding appear only in the Codex Toolkit package
- **AND** the configuration and installation of `cthu-codex`, `cthu-chat`, and the user-level `anki_shadowsnexus` connection remain intact

### Requirement: Anki operations establish a synchronized starting point

The `anki` skill SHALL check synchronization status before each user-requested collection operation and wait for any required normal synchronization before starting the operation.

#### Scenario: The collection is current or can merge normally

- **WHEN** a user asks the skill to query, create, or edit notes
- **THEN** the skill first checks the synchronization status of the Toolkit's `anki` connection
- **AND** it proceeds only if the collection is already current or a required normal sync has completed successfully

#### Scenario: The synchronization preflight cannot complete

- **WHEN** the status request fails, requests a full sync, or the normal sync fails or returns an unexpected full-sync result
- **THEN** the skill reports the observed state and pauses before the requested collection operation
- **AND** a known full-sync requirement is surfaced before requesting any synchronization that could replace either collection

### Requirement: Anki writes are followed by immediate synchronization

The `anki` skill SHALL resolve the deck, note type and fields before creating a note, and SHALL verify the note ID and current fields before editing. It SHALL initiate post-write synchronization immediately after each confirmed create or edit and report the write and sync outcomes separately when they differ.

#### Scenario: A note is created or changed and synchronized

- **WHEN** Anki confirms a requested create or field update
- **THEN** the skill immediately performs the post-write synchronization, with the same check for a full-sync requirement
- **AND** it waits for a final successful result before reporting the operation as synchronized and includes the affected note ID

#### Scenario: Post-write synchronization fails or requires intervention

- **WHEN** Anki confirms the write but the subsequent synchronization fails, cannot be verified, or requires a full sync
- **THEN** the skill reports the note ID and the separate write and synchronization outcomes
- **AND** a synchronization retry reuses the existing note and never repeats the create or edit

#### Scenario: The write result is uncertain

- **WHEN** an Anki write times out or returns an ambiguous result
- **THEN** the skill checks the collection to resolve the note state before attempting another write
- **AND** if the write is confirmed, the skill follows the same post-write synchronization path

#### Scenario: A lookup completes without a note write

- **WHEN** the user only asks to query or inspect Anki notes
- **THEN** the skill returns the requested information after the preflight and performs no post-write synchronization

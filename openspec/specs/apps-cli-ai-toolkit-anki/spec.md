# Cthu AI Toolkit Anki Specification

## Purpose

Connect users of Cthu AI Toolkit to Anki and keep collection operations coordinated with AnkiWeb synchronization.

## Requirements

### Requirement: Prefer the local Anki collection

The Toolkit SHALL package `anki-local` on the same five targets that support the remote `anki` MCP. The local connection SHALL use the configured loopback URL or its default and SHALL require no API key. The skill SHALL prefer AnkiConnect v1 on loopback and choose the configured remote connection when the local listener is absent or local tooling is unavailable. An explicit remote request MAY select the remote connection at the beginning of the operation.

#### Scenario: Anki is open on an intended local profile

- **WHEN** the local MCP can identify the active AnkiConnect v1 collection
- **THEN** it SHALL bind subsequent calls to that collection session and wait for confirmed collection synchronization before reads or writes
- **AND** after a write it SHALL immediately start synchronization and report the mutation and sync outcomes

#### Scenario: The local service is unreachable

- **WHEN** the loopback listener is absent during the initial probe
- **THEN** the skill SHALL use the configured remote MCP for the entire operation and apply its existing synchronization checks
- **AND** if the remote connection is absent, the skill SHALL request local Anki availability or remote setup

#### Scenario: Local synchronization requires intervention

- **WHEN** Anki requires a native sync decision, the local API version is unsupported, or the local result cannot be verified
- **THEN** the skill SHALL report the local state and preserve the selected connection
- **AND** pending sync work SHALL be checked on its existing operation before another sync or write

#### Scenario: Local write result is uncertain

- **WHEN** the write request may have reached the local collection
- **THEN** the skill SHALL reconcile through the selected collection before retrying or starting a new write
- **AND** it SHALL never replay the write through the remote MCP

### Requirement: Local Toolkit targets package the Anki binding and skill

The Toolkit SHALL distribute the Anki skill and local and remote MCPs to ChatGPT Desktop, Antigravity, Hermes, Claude Desktop 3P, and DeepSeek Harness using effective addresses, including the default remote endpoint. All five SHALL expose the configured tool allowlist. ChatGPT Desktop and Antigravity SHALL use native HTTP MCP OAuth support. Hermes, Claude Desktop 3P, and DeepSeek Harness SHALL use the local allowlisted stdio adapter, initiating browser OAuth through an OAuth-capable MCP client if HTTP initialization requires authorization. Tracked source SHALL exclude user-specific remote address overrides; previews, routine output, receipts, and the ChatGPT Web package SHALL exclude the resolved remote address.

#### Scenario: The ChatGPT Desktop plugin discovers its bundled Anki tools

- **WHEN** an address is saved and `cthu-ai-toolkit-chatgpt-desktop` is installed in a ChatGPT Desktop profile without a user-level Anki MCP connection
- **THEN** ChatGPT Desktop can load the plugin's `anki` skill and its bundled remote Anki tools at the configured endpoint
- **AND** the plugin exposes the allowlisted connection, sync, query, note creation and editing, tag, and card move tools

#### Scenario: The remote address uses its default or is invalid

- **WHEN** distribution or its preview plans the Toolkit without a saved remote Anki URL
- **THEN** the remote binding uses `https://anki.shadowsnexus.com/mcp` while the local binding is also distributed
- **AND** an invalid saved remote address is reported before artifacts or installation are changed
- **AND** the ChatGPT Web target has no Anki configuration dependency

#### Scenario: The user changes the address

- **WHEN** a user saves a different valid Anki URL
- **THEN** a subsequent ChatGPT Desktop or Antigravity distribution writes the updated connection under the same plugin identity, even if the Toolkit version is unchanged
- **AND** a fresh local Anki adapter session for Hermes, Claude Desktop 3P, or DeepSeek Harness reads the new address

#### Scenario: Other targets and existing plugins retain their configuration

- **WHEN** the Toolkit plans all targets or installs alongside existing plugins
- **THEN** the Anki skill and local binding appear in the five local packages and the configured remote binding is included
- **AND** Anki is absent from the ChatGPT Web package
- **AND** the configuration and installation of `cthu-codex`, `cthu-chat`, and the user-level `anki_shadowsnexus` connection remain intact

### Requirement: Anki operations establish a synchronized starting point

For a remote operation, the `anki` skill SHALL check synchronization status before each user-requested collection operation and wait for required normal synchronization.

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

### Requirement: Anki supports card queries and targeted organization

The ChatGPT Desktop Anki allowlist SHALL include `find_cards`, `get_cards_info`, `cards_to_notes`, `are_due`, `are_suspended`, `get_all_tags`, `add_tags`, `remove_tags`, and `change_deck`. The Toolkit SHALL keep note, deck, media, and model-field deletion tools outside the allowlist. The skill SHALL apply its existing synchronization preflight to these operations and immediately synchronize confirmed tag writes and card moves.

#### Scenario: Inspecting card and tag information

- **WHEN** the user asks to find cards, inspect review status, or list tags
- **THEN** the skill performs its synchronization preflight and returns the requested information without a post-write sync

#### Scenario: Updating selected notes' tags

- **WHEN** the user asks to add or remove specified tags from selected notes
- **THEN** the skill checks synchronization, verifies the note IDs and current tags, and changes the requested tags while preserving unrelated tags
- **AND** it immediately synchronizes a confirmed write and tracks the affected note IDs

#### Scenario: Moving cards to an existing deck

- **WHEN** the user asks to move selected cards to another deck
- **THEN** the skill checks synchronization, verifies the card IDs and existing destination, and moves the selected cards
- **AND** it immediately synchronizes a confirmed move and tracks the affected card IDs

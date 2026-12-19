## MODIFIED Requirements

### Requirement: Codex Toolkit packages the Anki binding and skill

The Toolkit SHALL declare Anki as an independently maintained MCP named `anki` with a Codex-only target list. The Codex package SHALL include that MCP and the existing `anki` skill that requires it, under the existing Toolkit Codex plugin identity. The MCP definition SHALL reference `mcp.anki.url` and resolve the address from the user's saved CHC configuration while planning Codex distribution. The endpoint SHALL be materialized in the generated local Codex plugin configuration. Tracked Toolkit source, distribution previews, routine output, receipts, and non-Codex packages SHALL exclude the resolved address.

#### Scenario: The Codex plugin discovers its bundled Anki tools

- **WHEN** an address is saved and `cthu-ai-toolkit-codex` is installed in a Codex profile without a user-level Anki MCP connection
- **THEN** Codex can load the plugin's `anki` skill and its bundled remote Anki tools at the configured endpoint
- **AND** the plugin exposes the allowlisted connection, sync, query, note creation and editing, tag, and card move tools

#### Scenario: The local address is missing

- **WHEN** Codex distribution or its preview plans the Anki MCP with an unset or invalid `mcp.anki.url`
- **THEN** the CLI reports which key to set and leaves Codex artifacts and the existing installation untouched
- **AND** other selected targets continue independently and have no Anki configuration dependency

#### Scenario: The user changes the address

- **WHEN** a user saves a different valid Anki URL and distributes Codex again
- **THEN** the installed Toolkit Anki connection uses the new address under the same plugin identity, even if the Toolkit version is unchanged

#### Scenario: Other targets and existing plugins retain their configuration

- **WHEN** the Toolkit plans all targets or installs the Codex update alongside existing plugins
- **THEN** the `anki` skill and binding appear only in the Codex Toolkit package
- **AND** the configuration and installation of `cthu-codex`, `cthu-chat`, and the user-level `anki_shadowsnexus` connection remain intact

## ADDED Requirements

### Requirement: Anki supports card queries and targeted organization

The Codex Anki allowlist SHALL include `find_cards`, `get_cards_info`, `cards_to_notes`, `are_due`, `are_suspended`, `get_all_tags`, `add_tags`, `remove_tags`, and `change_deck`. The Toolkit SHALL keep note, deck, media, and model-field deletion tools outside the allowlist. The skill SHALL apply its existing synchronization preflight to these operations and immediately synchronize confirmed tag writes and card moves.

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

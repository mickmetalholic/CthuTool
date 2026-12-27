# CHC Doctor

## Purpose

Provide a consolidated diagnostic view of CHC, its configured integrations, and the installed AI Toolkit.

## Requirements

### Requirement: CHC provides an aggregated diagnostic command

The public `chc doctor` command SHALL report the active CHC installation and runtime, update availability, configuration state, connection health, Toolkit inventory, Dotfiles health, and completion state. Results SHALL be grouped and distinguish successful checks, available updates, warnings, failures, and skipped checks. A failed check SHALL include an actionable diagnosis or repair command. Optional or intentionally inactive integrations SHALL be distinguishable from blocking failures. Diagnostic checks SHALL continue when an independent check fails.

#### Scenario: Running the interactive human view

- **WHEN** a user runs `chc doctor` in a supported interactive terminal
- **THEN** an OpenTUI dashboard shows groups of checks and counts by outcome
- **AND** users can select checks and groups with the mouse or keyboard, scroll diagnostic details, and exit with Escape after the checks complete
- **AND** warnings, failures and available updates include relevant next actions
- **AND** the selected check includes its diagnostic evidence
- **AND** redirected output, `--no-interactive`, or an unavailable TUI use the static width-aware summary, with `--details` including further evidence

#### Scenario: Reviewing configuration

- **WHEN** a user inspects Configuration in Doctor
- **THEN** the dashboard and static summary follow the groups in `chc config` and show each platform setting's name, full key and status, including unset credentials
- **AND** JSON includes the category and key for each setting
- **AND** credential values are excluded and connection checks are reported separately

#### Scenario: Running the command unattended

- **WHEN** a user runs `chc doctor --json` or `chc doctor --quiet`
- **THEN** the JSON mode writes exactly one structured result and the quiet mode suppresses routine output
- **AND** an error outcome returns a non-zero exit code while warnings and available updates alone return success
- **AND** output excludes credentials and resolved sensitive connection addresses

### Requirement: Doctor reuses existing diagnostics without applying changes

Doctor SHALL reuse the configuration providers, source-aware update planning, Dotfiles catalog and health checks, Obsidian connection check, Notion verification, and host-specific Toolkit inventory logic. It SHALL NOT install plugins, apply updates, change settings, authenticate on behalf of an operator, synchronize Anki, or invoke Anki collection modification tools. The remote update check MAY refresh Git metadata as required by the existing check workflow.

#### Scenario: Checking configured connections

- **WHEN** Doctor checks configured Anki, Obsidian, and Notion integrations
- **THEN** Doctor SHALL read the active AnkiConnect collection and deck list, list remote Anki decks using `get_deck_names` and list each configured Obsidian vault root
- **AND** Doctor SHALL verify the Notion API token with `GET /v1/users/me` without requiring a Dotfiles checkout or reading database metadata or rows
- **AND** Anki connection checks SHALL be independent of sync state and SHALL NOT query sync status or initiate sync
- **AND** Doctor SHALL NOT contact the host-managed Notion MCP endpoint or inspect its OAuth session

- **AND** it checks each configured Obsidian MCP connection, marks unconfigured endpoints as skipped and indicates whether the Toolkit will include Obsidian
- **AND** it distinguishes an OAuth challenge from a verified remote connection
- **AND** it uses bounded connection requests and reports failures without exposing credentials

#### Scenario: Checking both routes of each graph

- **WHEN** Doctor checks a Logseq graph
- **THEN** it SHALL report separate `.local` and `.remote` checks for that graph
- **AND** the local check SHALL invoke the Markdown listing operation independently of the HTTPS probe
- **AND** a missing remote key SHALL be reported on the remote row with the corresponding key setup command
- **AND** a configured remote SHALL initialize, discover tools and verify a known read-only operation even when the local operation succeeds or fails
- **AND** the checks SHALL preserve each service's evidence, omit private paths and payloads, and keep the selected distribution route unchanged

#### Scenario: One endpoint fails

- **WHEN** a Logseq or Obsidian endpoint passes the read check and the other fails without blocking distribution
- **THEN** the failing endpoint SHALL show a warning and the working endpoint SHALL keep its own result
- **AND** the failure SHALL NOT be hidden by a healthy fallback

#### Scenario: Local Logseq route prevents distribution

- **WHEN** a configured local graph is invalid or automatic graph discovery is ambiguous
- **THEN** Doctor SHALL report a local error even when the remote check succeeds or is skipped offline
- **AND** Doctor SHALL retain independent remote evidence and identify that distribution cannot select that remote route

#### Scenario: No usable route

- **WHEN** an online check verifies neither enabled endpoint for a Logseq graph, Obsidian, or Anki
- **THEN** the failed routes SHALL be errors and Doctor SHALL exit with a nonzero status
- **AND** another Logseq graph SHALL NOT satisfy the unavailable graph
- **AND** a reachable server requesting authentication SHALL NOT count as a verified read

#### Scenario: Distinguishing skipped from unverified

- **WHEN** Doctor skips a network check in offline mode, a local graph explicitly disabled by the operator, or an inapplicable host
- **THEN** it SHALL show why the check was skipped and SHALL NOT infer a network outage from offline mode
- **AND** missing connection credentials, failed probes, missing software bindings and unverified host authorization SHALL NOT be reported as skipped in online mode
- **AND** a current web publication receipt alone SHALL be a warning with a manual verification action

#### Scenario: Verifying a tool response

- **WHEN** a server authenticates and lists tools but lacks a required capability, refuses the read, or returns an invalid result
- **THEN** Doctor SHALL report a non-passing result with a safe diagnostic and the discovered tool names
- **AND** it SHALL never invoke sync, editing, or deletion operations during connection checks
- **AND** the dashboard, detailed text and JSON SHALL distinguish the operation verified from the remaining listed tools
- **AND** output SHALL exclude tool payloads and server-supplied error text

#### Scenario: Checking bundled display MCPs

- **WHEN** a bundled display server is selected directly or by a hook
- **THEN** Doctor SHALL initialize stdio, discover its declared tool, and read its UI resource without displaying a card

#### Scenario: Checking Toolkit installations

- **WHEN** Doctor inspects the configured Toolkit release
- **THEN** it compares local plugin manifests or native inventory versions to the release across all supported targets and reports disabled, missing, outdated, and unverifiable states
- **AND** Claude Work and Code are shown separately
- **AND** the ChatGPT Web publication receipt and Claude Work sync receipt are identified as local evidence rather than live account verification

#### Scenario: Running offline

- **WHEN** the user runs `chc doctor --offline`
- **THEN** network connection probes, remote update planning, and network-capable software health checks are skipped
- **AND** local configuration, runtime, installation inventory, Dotfiles binding and snapshot, prerequisites, and shell completion are still inspected
- **AND** the TUI uses an existing local runtime or falls back to static output without downloading a runtime

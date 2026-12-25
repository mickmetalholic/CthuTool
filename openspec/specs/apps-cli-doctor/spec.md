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

#### Scenario: Running the command unattended

- **WHEN** a user runs `chc doctor --json` or `chc doctor --quiet`
- **THEN** the JSON mode writes exactly one structured result and the quiet mode suppresses routine output
- **AND** an error outcome returns a non-zero exit code while warnings and available updates alone return success
- **AND** output excludes credentials and resolved sensitive connection addresses

### Requirement: Doctor reuses existing diagnostics without applying changes

Doctor SHALL reuse the configuration providers, source-aware update planning, Dotfiles catalog and health checks, Obsidian connection check, Notion verification, and host-specific Toolkit inventory logic. It SHALL NOT install plugins, apply updates, change settings, authenticate on behalf of an operator, synchronize Anki, or invoke Anki collection modification tools. The remote update check MAY refresh Git metadata as required by the existing check workflow.

#### Scenario: Checking configured connections

- **WHEN** Doctor checks configured Anki, Obsidian, and Notion integrations
- **THEN** it verifies local AnkiConnect v1, remote MCP initialization and read-only tool discovery, Obsidian MCP authentication, and the Notion token and data source permissions

- **AND** it checks each configured Obsidian MCP connection and reports whether at least one endpoint has an API key for Toolkit distribution
- **AND** it distinguishes an OAuth challenge from a verified remote connection
- **AND** it uses bounded connection requests and reports failures without exposing credentials

#### Scenario: Checking Logseq graphs independently

- **WHEN** a local graph is selected
- **THEN** Doctor SHALL validate its directory even offline and skip its HTTPS probe

#### Scenario: Checking remote Logseq authentication

- **WHEN** Doctor runs online with a saved remote Logseq key
- **THEN** it SHALL initialize that graph's MCP connection and report the discovered tool count without invoking a tool
- **AND** it SHALL skip unconfigured graphs and offline probes without exposing credentials

#### Scenario: Checking Toolkit installations

- **WHEN** Doctor inspects the configured Toolkit release
- **THEN** it compares local plugin manifests or native inventory versions to the release across all supported targets and reports disabled, missing, outdated, and unverifiable states
- **AND** Claude Work and Code are shown separately
- **AND** the ChatGPT Web publication receipt and Claude Work sync receipt are identified as local evidence rather than live account verification

#### Scenario: Running offline

- **WHEN** the user runs `chc doctor --offline`
- **THEN** connection probes, remote update planning, and network-capable software health checks are skipped
- **AND** local configuration, runtime, installation inventory, Dotfiles binding and snapshot, prerequisites, and shell completion are still inspected
- **AND** the TUI uses an existing local runtime or falls back to static output without downloading a runtime

# CHC Global Configuration Specification

## Purpose

Let local CHC users discover supported settings, inspect the value and source currently in effect, and update their configuration through a shared command group.

## Requirements

### Requirement: Global configuration lists effective settings

The CLI SHALL expose `chc config list [namespace]` as the read-only configuration view. The default human view SHALL present a table with the configuration key, effective value, and source, including registered keys with unset values. The inventory SHALL cover the active CLI source, managed PowerShell and zsh completion, the Dotfiles source and host, the local Anki URL, the local Obsidian Vault path, the two Logseq graph paths, and the read-only Notion token presence check. The CLI SHALL provide `chc config get <key>` and support the shared single-result JSON contract for reads. Raw credentials, legacy Codex plugin sources, and Toolkit install receipts SHALL stay outside this inventory.

#### Scenario: Viewing settings with mixed sources

- **WHEN** a user runs `chc config list` from any working directory
- **THEN** CHC shows all registered keys with the effective value and source, identifies unset or unavailable entries, and offers the update command when a value needs setup
- **AND** long values are readable without losing any content
- **AND** terminals that support color display default values in gray
- **AND** the command does not install tools, contact a remote service, or modify configuration

#### Scenario: Reading a namespace or key

- **WHEN** a user runs `chc config list mcp --json` or `chc config get mcp.anki.local.url --json`
- **THEN** CHC returns one structured result containing the selected key, effective value or unset state, and provenance, with no table text on stdout

#### Scenario: An existing settings provider cannot be read

- **WHEN** one subsystem's saved settings are invalid or the provider is unavailable
- **THEN** the table reports the issue for those settings and still shows values from the other readable subsystems

#### Scenario: Checking the Notion token

- **WHEN** a user reads `notion.token`
- **THEN** CHC reports whether the inherited `NOTION_TOKEN` environment variable contains a non-empty token, without disclosing its value or contacting Notion
- **AND** the key is read-only, and `set` and `unset` reject it without changing the environment or local configuration
- **AND** the separate Notion configuration category displays token status and the root menu includes a missing token in the required settings notice

### Requirement: Global configuration reuses existing update workflows

The CLI SHALL expose Dotfiles binding and local application configuration through the `chc config` command. The configuration service SHALL derive `chc.source` from the active runtime and `completion.powershell` and `completion.zsh` from the managed shell profile blocks. Its setters SHALL invoke the existing source switch and profile workflows without duplicating values in CHC configuration storage. Existing settings SHALL continue to use their current authoritative storage, validation, and update workflows. The generic `set` and `unset` commands SHALL accept only supported keys and validated values. The `set` command SHALL dispatch supported keys through the existing subsystem workflows.

#### Scenario: Updating an existing subsystem setting

- **WHEN** a user changes a supported setting through `chc config` or its existing subsystem command
- **THEN** the corresponding subsystem and the configuration table observe the same value
- **AND** the change is applied through the existing persistence and validation rules, without a second copy of the setting

#### Scenario: Attempting an unsupported scalar update

- **WHEN** a user sets an unknown key, provides an invalid value, or supplies options incompatible with the selected key
- **THEN** CHC reports the issue and leaves the current settings unchanged

### Requirement: CHC persists the local Anki address per user

`mcp.anki.local.url` SHALL default to `http://127.0.0.1:8765/api/v1` and accept a loopback HTTP endpoint. CHC SHALL persist this override per OS user. Remote Anki, Obsidian and Logseq access SHALL use the shared CthuAgent gateway. CHC SHALL ignore retired direct endpoints and keys without deleting user credentials.

#### Scenario: Saving the URL for later distribution

- **WHEN** a user sets a valid local Anki URL and runs CHC again from a different checkout or working directory under the same OS user
- **THEN** `chc config get` shows the saved value and its local source
- **AND** the setter has not modified any installed plugin

#### Scenario: Clearing a saved URL

- **WHEN** a user unsets `mcp.anki.local.url`
- **THEN** the selected setting returns to its default and its persisted override is removed
- **AND** the next distribution supports both Anki connections without saved addresses
- **AND** other settings and the current installation remain intact

### Requirement: Unified interactive configuration and command discovery

Bare `chc config` SHALL open the interactive configuration dashboard when the terminal supports OpenTUI and report an actionable error when the dashboard is unavailable. The public subcommands SHALL
be `list`, `get`, `set`, and `unset`. `chc update` SHALL be the public CLI update
and check command. The previous `chc config menu`, `chc config source`, and
`chc config completion` routes and top-level source and completion aliases
SHALL remain callable for compatibility.

#### Scenario: Discovering the configuration hub

- **WHEN** a user runs `chc --help`, `chc config --help`, or requests shell completion
- **THEN** `config` and `update` are public root commands
- **AND** config exposes `list`, `get`, `set`, and `unset`
- **AND** completion offers registered keys and supported source and Boolean values

#### Scenario: Managing configuration interactively

- **WHEN** a user runs `chc config` in an interactive terminal
- **THEN** the dashboard offers CHC source, Shell completion, Dotfiles, Notion, Anki, Obsidian and Logseq categories
- **AND** each category shows selectable settings, including categories with a single setting, with their effective values and sources
- **AND** mouse and keyboard navigation, scrolling, editing, and Escape are supported; Escape cancels an editor or exits the dashboard
- **AND** the root menu reports how many feature-required settings are missing or unavailable and marks the corresponding categories, refreshing the notice after edits
- **AND** the menu reuses the unified setters, displaying current values in the input or selection prompt and read-only token status in the Notion category
- **AND** all setting changes, including multi-step Dotfiles binding, use dashboard editors and refresh the same view after saving or resetting
- **AND** changing the global CLI source keeps the current dashboard active, with source-aware settings and subsequent source switches using the newly selected checkout

#### Scenario: Running configuration without an interactive terminal

- **WHEN** bare `chc config` is invoked without an interactive terminal or with JSON, quiet, or non-interactive options
- **THEN** it reports an actionable error directing the caller to `chc config list` or the direct commands without changing settings

#### Scenario: Inspecting and changing a managed setting

- **WHEN** a user gets or sets `chc.source` or the platform's completion key (`completion.powershell` on Windows, `completion.zsh` elsewhere)
- **THEN** CHC reads or updates the actual runtime source or managed shell profile
- **AND** `chc.source` accepts existing selectors and paths, and completion keys accept `true` or `false`
- **AND** the configuration inventory, interactive dashboard, and key completion expose only the applicable completion setting
- **AND** only the existing source registry or shell profile is updated as appropriate

### Requirement: Obsidian Vault selection

The CLI SHALL use the optional absolute `obsidian.vaultPath` for local Toolkit access.
A usable Vault SHALL be a readable directory containing a real `.obsidian` directory.
When unset, CHC SHALL inspect the platform's Obsidian registry on Windows, macOS,
and Linux. Local access SHALL require neither a URL nor a key. CHC SHALL ignore
legacy local HTTP settings and leave existing credentials untouched.

#### Scenario: Selecting a Vault automatically

- **WHEN** exactly one usable Vault is registered and no explicit path is saved
- **THEN** CHC shows that path with source System without persisting it

#### Scenario: Avoiding an unintended Vault

- **WHEN** several registered Vaults are usable without a saved path or the saved path is invalid
- **THEN** CHC skips local access and suggests `chc config set obsidian.vaultPath <path>`
- **AND** the available remote connection remains independent

### Requirement: Unified configuration setters

The CLI SHALL expose `chc config set <key> [value]` for all writable configuration keys.
Omitting a value in an interactive terminal SHALL open a selection prompt for enumerable values, including CLI source, completion switches, and published hosts, with the current option selected when available. Free-form values SHALL use a text prompt with the effective non-secret value displayed as a placeholder and accepted on empty submission. Non-interactive callers SHALL supply explicit
values. Source and host setters SHALL apply the
existing Dotfiles binding validation and migration workflow. The interactive menu SHALL
invoke the same setters. The older `chc config dotfiles bind` invocation SHALL remain a hidden compatibility alias.

#### Scenario: Configuring a local connection

- **WHEN** a user runs `chc config set mcp.anki.local.url <url>`
- **THEN** CHC validates and persists the local endpoint without changing the gateway

#### Scenario: Selecting a local Logseq graph

- **WHEN** a user sets `mcp.logseq.reading.localPath` or `mcp.logseq.techLearning.localPath`
- **THEN** CHC SHALL accept an absolute graph directory or `remote` independently for each graph
- **AND** the default SHALL discover OneDrive on Windows and macOS, accepting either 应用 or Apps and rejecting ambiguous matches
- **AND** unset paths SHALL show the platform-specific default in gray as an editor placeholder without persisting it
- **AND** `chc logseq status` SHALL show the selected route for each graph without credentials

#### Scenario: Retired backend configuration

- **WHEN** a user tries to set a direct remote backend URL or API key
- **THEN** CHC rejects the unsupported setting and leaves saved settings unchanged
- **AND** the inventory, completion and interactive dashboard omit the retired keys
#### Scenario: Configuring the Dotfiles binding

- **WHEN** a user sets `dotfiles.source` or `dotfiles.host`
- **THEN** CHC validates the compatible published host and checkout together
- **AND** setting the source reuses a compatible saved host, or requires an explicit or interactive host selection
- **AND** setting the host uses the effective source
- **AND** a source migration still requires the previous path or interactive confirmation

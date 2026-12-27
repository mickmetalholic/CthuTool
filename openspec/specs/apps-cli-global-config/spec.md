# CHC Global Configuration Specification

## Purpose

Let local CHC users discover supported settings, inspect the value and source currently in effect, and update their configuration through a shared command group.

## Requirements

### Requirement: Global configuration lists effective settings

The CLI SHALL expose `chc config list [namespace]` as the read-only configuration view. The default human view SHALL present a table with the configuration key, effective value, and source, including registered keys with unset values. The inventory SHALL cover the active CLI source, managed PowerShell and zsh completion, the Dotfiles source and host, the local and remote Anki URLs, Obsidian local MCP settings including the endpoint and credential status, and the read-only Notion token presence check. The CLI SHALL provide `chc config get <key>` and support the shared single-result JSON contract for reads. Raw credentials, legacy Codex plugin sources, and Toolkit install receipts SHALL stay outside this inventory.

#### Scenario: Viewing settings with mixed sources

- **WHEN** a user runs `chc config list` from any working directory
- **THEN** CHC shows all registered keys with the effective value and source, identifies unset or unavailable entries, and offers the update command when a value needs setup
- **AND** long values are readable without losing any content
- **AND** terminals that support color display default values in gray
- **AND** the command does not install tools, contact a remote service, or modify configuration

#### Scenario: Reading a namespace or key

- **WHEN** a user runs `chc config list mcp --json` or `chc config get mcp.anki.remote.url --json`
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

The CLI SHALL expose Dotfiles binding and Obsidian MCP configuration through the `chc config` command. The configuration service SHALL derive `chc.source` from the active runtime and `completion.powershell` and `completion.zsh` from the managed shell profile blocks. Its setters SHALL invoke the existing source switch and profile workflows without duplicating values in CHC configuration storage. Existing settings SHALL continue to use their current authoritative storage, validation, and update workflows. The generic `set` and `unset` commands SHALL accept only supported keys and validated values. The `set` command SHALL dispatch supported keys through the existing subsystem workflows.

#### Scenario: Updating an existing subsystem setting

- **WHEN** a user changes a supported setting through `chc config` or its existing subsystem command
- **THEN** the corresponding subsystem and the configuration table observe the same value
- **AND** the change is applied through the existing persistence and validation rules, without a second copy of the setting

#### Scenario: Attempting an unsupported scalar update

- **WHEN** a user sets an unknown key, provides an invalid value, or supplies options incompatible with the selected key
- **THEN** CHC reports the issue and leaves the current settings unchanged

### Requirement: CHC persists local and remote Anki addresses per user

`mcp.anki.local.url` SHALL default to `http://127.0.0.1:8765/api/v1` and accept a loopback HTTP endpoint. `mcp.anki.remote.url` SHALL default to `https://anki.shadowsnexus.com/mcp` and accept an absolute HTTPS endpoint without embedded credentials. Both SHALL use the current OS user's CHC configuration, and setting or unsetting one SHALL preserve the other. The original `mcp.anki.url` SHALL remain a compatibility alias and its saved value SHALL migrate on the next Anki configuration write. CHC SHALL expose no Anki API key setting.

#### Scenario: Saving the URL for later distribution

- **WHEN** a user sets a valid local or remote Anki URL and runs CHC again from a different checkout or working directory under the same OS user
- **THEN** `chc config get` shows the saved value and its local source
- **AND** the setter has not modified any installed plugin

#### Scenario: Clearing a saved URL

- **WHEN** a user unsets `mcp.anki.remote.url` or `mcp.anki.local.url`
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
- **THEN** the dashboard offers CHC source, Shell completion, Dotfiles, Notion, Anki, and Obsidian categories
- **AND** each category shows selectable settings, including categories with a single setting, with their effective values and sources
- **AND** mouse and keyboard navigation, scrolling, editing, and Escape are supported; Escape cancels an editor or exits the dashboard
- **AND** the root menu reports how many feature-required settings are missing or unavailable and marks the corresponding categories, refreshing the notice after edits
- **AND** the menu reuses the unified setters, displaying current values in the input or selection prompt and read-only token status in the Notion category
- **AND** all setting changes, including masked credential entry and multi-step Dotfiles binding, use dashboard editors and refresh the same view after saving or resetting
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

### Requirement: Obsidian local MCP settings and endpoint-scoped authentication

The local Obsidian MCP configuration SHALL expose `mcp.obsidian.local.url` and
`mcp.obsidian.local.apiKey`. Its default SHALL be `http://127.0.0.1:27123/mcp/`.
Local endpoint selection SHALL accept HTTP or HTTPS loopback addresses and
normalize root URLs to `/mcp/`. Authentication SHALL validate the connection
and store the credential by normalized MCP URL in the local credential store.
The configuration inventory SHALL exclude Vault paths and certificate settings.

The optional `mcp.obsidian.remote.url` SHALL default to `https://obsidian-mcp.shadowsnexus.com/mcp/` and accept an absolute HTTPS MCP URL
without credentials, query, or fragment. Unsetting this key SHALL restore the default URL. `mcp.obsidian.remote.apiKey` SHALL use
the same endpoint-scoped credential storage and connection validation as local
authentication. Both settings SHALL appear in the Obsidian configuration group.
The interactive configuration dashboard SHALL treat both credentials as optional
and explain that either key enables Obsidian and its dependent skills.

#### Scenario: Configuring a remote endpoint

- **WHEN** a user saves a remote URL and authenticates with its API key
- **THEN** CHC stores the key for that endpoint without changing local settings

#### Scenario: Using the default remote endpoint

- **WHEN** a user has no saved remote URL
- **THEN** CHC displays the default remote address and accepts its endpoint-scoped key without requiring a URL override
- **AND** the remote connection remains optional until its key is configured

#### Scenario: Connecting to the default local HTTP endpoint

- **WHEN** the Obsidian plugin HTTP server is enabled on port 27123 and no URL is explicitly configured
- **THEN** CHC connects to `http://127.0.0.1:27123/mcp/`
- **AND** specifying `http://127.0.0.1:27123/` selects the same endpoint
- **AND** remote host URLs are rejected by the local configuration

#### Scenario: Saving the API key

- **WHEN** a user runs `chc config set mcp.obsidian.local.apiKey` and authenticates with a valid MCP URL and API key
- **THEN** CHC saves an endpoint-scoped credential
- **AND** the next local Toolkit distribution can read the credential

#### Scenario: Upgrading existing settings

- **WHEN** an existing configuration contains a legacy Vault-scoped credential
- **THEN** CHC can read the credential using the saved legacy path for lookup
- **AND** the configuration inventory and native MCP connection use the URL and API key
- **AND** the old Vault profile files remain untouched

### Requirement: Unified configuration setters

The CLI SHALL expose `chc config set <key> [value]` for all writable configuration keys.
Omitting a value in an interactive terminal SHALL open a selection prompt for enumerable values, including CLI source, completion switches, and published hosts, with the current option selected when available. Free-form values SHALL use a text prompt with the effective non-secret value displayed as a placeholder and accepted on empty submission. Credentials SHALL use a masked prompt displaying the configuration status. Non-interactive callers SHALL supply explicit
values or `--stdin` for the MCP API key. Source and host setters SHALL apply the
existing Dotfiles binding validation and migration workflow. The interactive menu SHALL
invoke the same setters. The older `chc config dotfiles bind` and
`chc config obsidian auth local` invocations SHALL remain hidden compatibility aliases.

#### Scenario: Configuring a regular value or secret

- **WHEN** a user runs `chc config set mcp.anki.remote.url <url>` or
  `chc config set mcp.obsidian.local.apiKey`
- **THEN** CHC validates and persists the selected setting using its existing storage
- **AND** a credential is accepted only through a masked prompt or standard input

#### Scenario: Selecting a local Logseq graph

- **WHEN** a user sets `mcp.logseq.reading.localPath` or `mcp.logseq.techLearning.localPath`
- **THEN** CHC SHALL accept an absolute graph directory or `remote` independently of HTTPS settings
- **AND** the default SHALL discover OneDrive on Windows and macOS, accepting either 应用 or Apps and rejecting ambiguous matches
- **AND** unset paths SHALL show the platform-specific default in gray as an editor placeholder without persisting it
- **AND** `chc logseq status` SHALL show the selected route for each graph without credentials

#### Scenario: Saving a Logseq credential

- **WHEN** a user sets `mcp.logseq.reading.apiKey` or `mcp.logseq.techLearning.apiKey`
- **THEN** CHC SHALL verify authentication and tool discovery before replacing the stored credential
- **AND** it SHALL scope credentials to the graph and effective HTTPS URL and expose only their status
- **AND** unsetting a graph's URL SHALL restore its default endpoint

#### Scenario: Configuring the Dotfiles binding

- **WHEN** a user sets `dotfiles.source` or `dotfiles.host`
- **THEN** CHC validates the compatible published host and checkout together
- **AND** setting the source reuses a compatible saved host, or requires an explicit or interactive host selection
- **AND** setting the host uses the effective source
- **AND** a source migration still requires the previous path or interactive confirmation

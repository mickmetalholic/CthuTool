# CHC Global Configuration Specification

## Purpose

Let local CHC users discover supported settings, inspect the value and source currently in effect, and update their configuration through a shared command group.

## Requirements

### Requirement: Global configuration lists effective settings

The CLI SHALL expose `chc config` and `chc config list [namespace]` as read-only configuration views. The default human view SHALL present a table with the configuration key, effective value, and source, including registered keys with unset values. The inventory SHALL cover the Dotfiles source and host, the Anki MCP URL and Obsidian local MCP settings including the endpoint and credential status. The CLI SHALL provide `chc config get <key>` and support the shared single-result JSON contract for reads. The active CLI source, Shell completion profile state, Notion credentials, legacy Codex plugin sources, and Toolkit install receipts SHALL stay outside this inventory.

#### Scenario: Viewing settings with mixed sources

- **WHEN** a user runs `chc config` from any working directory
- **THEN** CHC shows all registered keys with the effective value and source, identifies unset or unavailable entries, and offers the update command when a value needs setup
- **AND** long values are readable without losing any content
- **AND** the command does not install tools, contact a remote service, or modify configuration

#### Scenario: Reading a namespace or key

- **WHEN** a user runs `chc config list mcp --json` or `chc config get mcp.anki.url --json`
- **THEN** CHC returns one structured result containing the selected key, effective value or unset state, and provenance, with no table text on stdout

#### Scenario: An existing settings provider cannot be read

- **WHEN** one subsystem's saved settings are invalid or the provider is unavailable
- **THEN** the table reports the issue for those settings and still shows values from the other readable subsystems

### Requirement: Global configuration reuses existing update workflows

The CLI SHALL expose Dotfiles binding and Obsidian MCP configuration through the `chc config` command. The `chc config source` command group SHALL continue to own CLI source selection and inspection. Existing settings SHALL continue to use their current authoritative storage, validation, and update workflows. The generic `set` and `unset` commands SHALL accept only supported keys and validated values. The `set` command SHALL dispatch supported keys through the existing subsystem workflows.

#### Scenario: Updating an existing subsystem setting

- **WHEN** a user changes a supported setting through `chc config` or its existing subsystem command
- **THEN** the corresponding subsystem and the configuration table observe the same value
- **AND** the change is applied through the existing persistence and validation rules, without a second copy of the setting

#### Scenario: Attempting an unsupported scalar update

- **WHEN** a user sets an unknown key, provides an invalid value, or supplies options incompatible with the selected key
- **THEN** CHC reports the issue and leaves the current settings unchanged

### Requirement: CHC persists the Anki MCP address per user

`chc config set mcp.anki.url <url>` SHALL save an absolute HTTPS endpoint without embedded credentials to the current OS user's CHC configuration. `chc config unset mcp.anki.url` SHALL clear that value without removing other settings. Config writes SHALL validate input before saving it and preserve the previous valid store on a failed write. Anki endpoint selection in this release SHALL use this persisted value.

#### Scenario: Saving the URL for later distribution

- **WHEN** a user sets a valid Anki URL and runs CHC again from a different checkout or working directory under the same OS user
- **THEN** `chc config get mcp.anki.url` shows the saved value and its local source
- **AND** the setter has not modified any installed plugin

#### Scenario: Clearing a saved URL

- **WHEN** a user unsets `mcp.anki.url`
- **THEN** the table shows it as unset and the next ChatGPT Desktop distribution treats the address as missing
- **AND** other settings and the current installation remain intact

### Requirement: Configuration hub and interactive menu

The CLI SHALL expose source management and shell completion as public operations
under `chc config source` and `chc config completion`. Existing top-level
`chc source` and `chc completion` invocations SHALL remain callable as hidden
compatibility aliases. The configuration inventory and JSON result contracts
SHALL retain their existing scope and shapes.

#### Scenario: Discovering the configuration hub

- **WHEN** a user runs `chc --help` or requests root completion
- **THEN** config, dotfiles, ai-toolkit, and scripts are public
- **AND** source and completion are discoverable under config
- **AND** the human configuration listing links to the menu and management commands

#### Scenario: Managing configuration interactively

- **WHEN** a user runs `chc config menu` in an interactive terminal
- **THEN** the menu offers settings, CLI source, Shell completion, and exit
- **AND** it shows current effective settings or status before offering changes
- **AND** selected actions reuse the existing configuration and lifecycle commands
- **AND** Obsidian authentication uses the existing masked credential prompt
- **AND** after a successful source switch or update the menu exits so a fresh process can use the active CLI

#### Scenario: Running the menu without an interactive terminal

- **WHEN** the menu is invoked without an interactive terminal or with JSON, quiet, or non-interactive options
- **THEN** it returns a clear command error without prompting or mutating settings

### Requirement: Obsidian local MCP settings and endpoint-scoped authentication

The local Obsidian MCP configuration SHALL expose `mcp.obsidian.local.url` and
`mcp.obsidian.local.apiKey`. Its default SHALL be `http://127.0.0.1:27123/mcp/`.
Local endpoint selection SHALL accept HTTP or HTTPS loopback addresses and
normalize root URLs to `/mcp/`. Authentication SHALL validate the connection
and store the credential by normalized MCP URL in the local credential store.
The configuration inventory SHALL exclude Vault paths and certificate settings.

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

The CLI SHALL expose `chc config set <key> [value]` for all registered configuration keys.
Omitting a value in an interactive terminal SHALL open the corresponding text, host
selection, or secure credential prompt. Non-interactive callers SHALL supply explicit
values or `--stdin` for the MCP API key. Source and host setters SHALL apply the
existing Dotfiles binding validation and migration workflow. The interactive menu SHALL
invoke the same setters. The older `chc config dotfiles bind` and
`chc config obsidian auth local` invocations SHALL remain hidden compatibility aliases.

#### Scenario: Configuring a regular value or secret

- **WHEN** a user runs `chc config set mcp.anki.url <url>` or
  `chc config set mcp.obsidian.local.apiKey`
- **THEN** CHC validates and persists the selected setting using its existing storage
- **AND** a credential is accepted only through a masked prompt or standard input

#### Scenario: Configuring the Dotfiles binding

- **WHEN** a user sets `dotfiles.source` or `dotfiles.host`
- **THEN** CHC validates the compatible published host and checkout together
- **AND** setting the source reuses a compatible saved host, or requires an explicit or interactive host selection
- **AND** setting the host uses the effective source
- **AND** a source migration still requires the previous path or interactive confirmation

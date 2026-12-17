# CHC Global Configuration Specification

## Purpose

Let local CHC users discover supported settings, inspect the value and source currently in effect, and update their configuration through a shared command group.

## Requirements

### Requirement: Global configuration lists effective settings

The CLI SHALL expose `chc config` and `chc config list [namespace]` as read-only configuration views. The default human view SHALL present a table with the configuration key, effective value, and source, including registered keys with unset values. The inventory SHALL cover the Dotfiles source and host, the selected Obsidian Vault, the Anki MCP URL, and Obsidian local MCP settings and credential status. The CLI SHALL provide `chc config get <key>` and support the shared single-result JSON contract for reads. The active CLI source, Shell completion profile state, Notion credentials, legacy Codex plugin sources, and Toolkit install receipts SHALL stay outside this inventory.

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

The CLI SHALL expose Dotfiles binding, Obsidian Vault selection, and Obsidian MCP authentication through the `chc config` command. The `chc source` command group SHALL continue to own CLI source selection and inspection. Existing settings SHALL continue to use their current authoritative storage, validation, and update workflows. The generic `set` and `unset` commands SHALL accept only supported keys and validated values. Operations requiring subsystem workflows SHALL identify the appropriate command.

#### Scenario: Updating an existing subsystem setting

- **WHEN** a user changes a supported setting through `chc config` or its existing subsystem command
- **THEN** the corresponding subsystem and the configuration table observe the same value
- **AND** the change is applied through the existing persistence and validation rules, without a second copy of the setting

#### Scenario: Selecting a Vault from legacy configuration

- **WHEN** no explicit `obsidian.vault` is saved and a legacy version 2 or 3 profile file contains exactly one distinct Vault
- **THEN** CHC uses that Vault as the default and leaves the profile file intact
- **AND** the user can select an explicit Vault with `chc config set obsidian.vault <path>`

#### Scenario: Attempting an unsupported scalar update

- **WHEN** a user sets an unknown key, provides an invalid value, or uses `set` for a setting managed by a dedicated workflow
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

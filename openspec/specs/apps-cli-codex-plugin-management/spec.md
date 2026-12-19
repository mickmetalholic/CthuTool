# Codex Plugin Management Specification

## Purpose

Register and synchronize the ChatGPT Desktop edition of Cthu AI Toolkit in the personal Codex marketplace.

## Requirements

### Requirement: Toolkit owns Desktop plugin installation

The CLI SHALL use `chc ai-toolkit distribute --target chatgpt-desktop` to stage the Toolkit package, register and enable it in the personal marketplace, and synchronize the selected version in the Codex plugin cache.

#### Scenario: Plugin assets are synchronized

- **WHEN** distribution installs a Toolkit release
- **THEN** the resulting cache contains its manifest, supported skills, MCP declarations, and hooks
- **AND** placeholder plugin paths are resolved without changing unrelated personal marketplace entries or configuration

#### Scenario: A busy cache prevents synchronization

- **WHEN** Codex locks the affected plugin cache
- **THEN** the CLI reports the blocked cache and tells the user to exit Codex and retry Toolkit distribution

#### Scenario: The legacy command group is removed

- **WHEN** a user invokes `chc codex` or one of its former subcommands
- **THEN** the CLI rejects the command as unknown

## MODIFIED Requirements

### Requirement: Init binds only published host identities

The host-selection portion of `chc dotfiles init` and the explicit `chc config dotfiles bind` operation SHALL select an existing canonical Host ID from the local published snapshot and persist only the local binding and source location. They SHALL NOT author local host plans, override software/toolsets/shell/terminal definitions, create Notion hosts, or synchronize automatically. Explicit host selection SHALL support unattended binding without interactive prompts.

Only `init` and the explicit global configuration binding operation SHALL persist a selected Host ID. Both SHALL update the binding after validating the source and host, with an explicit migration option required to replace an existing different source. An explicit `--host` on env setup, env doctor, config diff, or config apply SHALL select only that invocation's compatible host without replacing the saved binding. Config add SHALL use the saved binding and SHALL NOT select or persist another host.

#### Scenario: Binding a known machine

- **WHEN** the user selects a compatible published host
- **THEN** init stores its canonical ID and presents the resolved Notion-managed plan
- **AND** Notion definitions and repository snapshots remain unchanged

#### Scenario: A new host is not yet published

- **WHEN** no published host matches the desired machine
- **THEN** init explains how to define and activate the host in Notion, publish a reviewed snapshot, update this checkout, and rerun binding
- **AND** it does not create an alternate local plan

#### Scenario: Selecting a host for one diagnostic

- **WHEN** env doctor is invoked with an explicit compatible Host ID different from the saved binding
- **THEN** the result describes the explicitly selected host
- **AND** the saved binding remains unchanged

#### Scenario: Updating the binding from global configuration

- **WHEN** the user invokes `chc config dotfiles bind --source <checkout> --host <id>`
- **THEN** CHC validates the requested binding and applies the existing chezmoi migration and backup rules
- **AND** the command updates the same binding that init uses, without installing software, applying home files, or synchronizing Notion

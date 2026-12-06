## ADDED Requirements

### Requirement: Claude 3P reaches Desktop and local Code sessions

The `claude-3p` target SHALL distribute its selected Toolkit skills and MCP servers to Claude Desktop Chat/Cowork and local Claude Code sessions under the same Toolkit release and plugin identity. The CLI SHALL install and upgrade the Code plugin through Claude's supported local plugin mechanism. The Code path SHALL work with a third-party provider and SHALL NOT require a Claude account.

#### Scenario: One target selects both Claude surfaces

- **WHEN** a skill or MCP server selects `claude-3p`
- **THEN** the same selected component is packaged for the Desktop organization plugin and the local Code plugin
- **AND** the existing per-component target declarations need no additional Code target key

#### Scenario: Code plugin installs for the first time

- **WHEN** the selected Toolkit release is distributed and the local Claude Code plugin commands are available
- **THEN** the CLI installs and enables the Toolkit for local Code sessions under a Toolkit-owned plugin identity
- **AND** it verifies the installed identity, release version, and enabled state using Claude's plugin inventory
- **AND** it leaves unrelated Claude plugins and settings intact

#### Scenario: Code plugin upgrades in place

- **WHEN** a later Toolkit release is distributed to a machine with an earlier Code installation
- **THEN** the CLI updates the same Toolkit plugin identity to the selected release and verifies its enabled state
- **AND** repeating distribution of that release does not create a second Toolkit installation

#### Scenario: Desktop and Code have independent outcomes

- **WHEN** either Claude surface is pending, unavailable, or fails while the other succeeds
- **THEN** `distribute` and `status`, including human and JSON output, identify the outcome and version for each surface separately
- **AND** the successful surface remains usable and the failed surface can be retried with `--target claude-3p`
- **AND** neither staging files nor a native command success alone is reported as proof that a skill was invoked

#### Scenario: Code tooling is unavailable

- **WHEN** the local Claude Code plugin command is missing or cannot complete installation
- **THEN** the CLI reports a Code-specific actionable result without claiming Code is installed
- **AND** it retains the Desktop deployment result and unrelated Claude configuration

#### Scenario: Preview includes both Claude destinations

- **WHEN** a user runs `chc ai-toolkit distribute --target claude-3p --dry-run`
- **THEN** the CLI shows the planned Desktop and Code destinations and required actions
- **AND** it does not change either installation or the user's Claude settings

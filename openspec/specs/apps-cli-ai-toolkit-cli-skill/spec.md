# apps-cli-ai-toolkit-cli-skill Specification

## Purpose

Help agents install, recover, and operate the CthuTool CLI from user goals using live command discovery, portable task guidance, and the user's existing authorization.

## Requirements

### Requirement: Discoverable portable CLI skill
The AI Toolkit SHALL bundle the automatically discoverable `cthutool-cli` skill and its installation and workflow references for every supported shell-capable target. Its instructions SHALL work outside a CthuTool checkout without hard-coded host paths or an additional MCP server. Targets without local shell access SHALL not receive the skill.

#### Scenario: Installed plugin is used from another directory
- **WHEN** the agent receives a CthuTool CLI operation request outside the source checkout on a supported target
- **THEN** the skill directs it to discover the installed `chc` executable and its current version/help
- **AND** it does not require repository TypeScript source or a fixed checkout path

#### Scenario: Missing or broken CLI
- **WHEN** an authorized CHC operation requires a missing or broken CLI installation
- **THEN** the skill diagnoses command resolution, prerequisites, and the startup failure, selects the appropriate official installer or applicable repair, and verifies the installed version and source
- **AND** the agent resumes the original operation after the CLI is available

### Requirement: Goal-directed supported operations
The skill SHALL route CLI requests across config (including Obsidian MCP), doctor, Dotfiles, Obsidian Enhancer, AI Toolkit, source, scripts, and completion operations using live help as authority. It SHALL preserve explicit source, host, input, and output targets.

#### Scenario: Obsidian Enhancer installation
- **WHEN** the user asks to install or inspect Obsidian Enhancer
- **THEN** the skill verifies the intended configured Vault and selects `chc obsidian install` or `chc obsidian status` as appropriate

#### Scenario: Toolkit distribution is requested

- **WHEN** the user asks to preview or distribute the AI Toolkit
- **THEN** the skill selects `chc ai-toolkit distribute`, uses `--dry-run --details` for preview, and verifies the saved result with `chc ai-toolkit status`

#### Scenario: Dotfiles Notion plan is requested

- **WHEN** the user asks to compare or publish the Dotfiles Notion plan
- **THEN** the skill selects `chc dotfiles notion` rather than assuming the Toolkit OAuth Notion MCP replaces its `NOTION_TOKEN`

#### Scenario: Conversion is requested
- **WHEN** the user requests PDF or fixed-layout EPUB conversion to CBZ
- **THEN** the guidance discovers conversion options, retains the intended paths and conflict policy, and verifies converted/skipped/failed counts

### Requirement: Automation and authorization boundaries
The skill SHALL prefer supported JSON and non-interactive inputs for agent operation, interpret command-specific response shapes and exit codes, and preserve the user's authorized scope without requiring routine reconfirmation. Installing missing tools, switching sources, overwriting output, purging data, or changing plugins SHALL NOT be implied by a read-only inspection request.

#### Scenario: Read-only inspection is requested
- **WHEN** the user asks for status or diagnostics
- **THEN** guidance selects inspection operations and reports actionable failures without automatically changing installation or configuration

#### Scenario: A scoped operation is already authorized
- **WHEN** the user has clearly authorized an operation and its targets
- **THEN** the agent completes the operation and verification without adding a blanket approval step
- **AND** it asks only for missing decisions or materially expanded scope

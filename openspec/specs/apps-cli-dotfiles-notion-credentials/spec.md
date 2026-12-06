# apps-cli-dotfiles-notion-credentials Specification

## Purpose

Give bootstrap and direct Notion commands a shared environment-based authentication flow that keeps credentials outside published configuration.

## Requirements

### Requirement: Notion uses the environment credential

Bootstrap's post-install authentication and Notion API operations SHALL use only `NOTION_TOKEN` from the process environment. The CLI SHALL treat missing or blank values as an actionable authentication error regardless of terminal mode. It SHALL NOT prompt for a Token, persist it, or read, replace, or remove a legacy credential cache.

#### Scenario: The environment variable is missing

- **WHEN** notion auth, diff, or pull runs without a nonblank `NOTION_TOKEN`
- **THEN** the command exits nonzero with `notion_auth_required` and tells the user to set the variable
- **AND** it does not contact Notion or wait for input, even if a legacy cache exists

#### Scenario: Validating a published snapshot offline

- **WHEN** notion validate runs without a Token or network access
- **THEN** it validates local plan data without entering authentication

### Requirement: Notion operations verify read access

The CLI SHALL verify the Token and its read access to all three configured data sources before comparing or publishing a snapshot. The `chc dotfiles notion auth` entry point SHALL perform the same verification without changing configuration. The CLI SHALL distinguish rejected credentials, missing source permissions, invalid responses, and transport or rate-limit failures.

#### Scenario: Validating a usable environment Token

- **WHEN** notion auth runs with a valid `NOTION_TOKEN` and access to all configured sources
- **THEN** it reports successful verification and identifies the environment as the credential source

#### Scenario: The Token cannot read the host source

- **WHEN** the Token is valid but lacks access to the configured host source
- **THEN** the command identifies the inaccessible source and explains the required read access

#### Scenario: The API rejects the Token

- **WHEN** the API rejects the environment Token with HTTP 401
- **THEN** the command tells the user to update `NOTION_TOKEN` and exits without trying another identity

### Requirement: Credential verification keeps output safe

The CLI SHALL NOT accept a Token argument or expose Tokens in terminal output, JSON, logs, child process arguments, or diagnostics. JSON operations SHALL emit one structured result.

#### Scenario: An upstream error reflects request details

- **WHEN** an upstream error contains credential-bearing information
- **THEN** the CLI reports the failure without exposing the Token

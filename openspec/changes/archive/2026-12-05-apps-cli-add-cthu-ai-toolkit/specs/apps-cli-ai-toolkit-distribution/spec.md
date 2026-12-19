## Purpose

Distribute Cthu AI Toolkit as a versioned plugin across supported AI tools, using one manifest for target selection and preserving independent installations of existing plugins.

## ADDED Requirements

### Requirement: Manifest controls toolkit contents

The toolkit SHALL use `toolkit.yaml` to declare its release version and the explicit skill and tool binding selections for `codex`, `chatgpt`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness`. The `chatgpt` target SHALL produce one account package for web Chat and desktop Chat.

#### Scenario: First release contains the distribution check

- **WHEN** the first toolkit release is built
- **THEN** each target package includes `distribution-check` and the reference it reads, with an empty tool binding selection
- **AND** the package uses a stable Cthu AI Toolkit identity owned by that target

#### Scenario: Each target gets its declared content

- **WHEN** different targets select different skills in `toolkit.yaml`
- **THEN** each package contains the skills and resources selected for that target
- **AND** `--target all` applies each target's own selection

#### Scenario: Invalid selection is reported before distribution

- **WHEN** a selected target references an unknown skill, a missing required resource, or a required binding that is missing or unsupported for that target
- **THEN** the CLI identifies the target and the invalid selection before publishing or installing that target

### Requirement: Distribution supports preview and targeted retries

The CLI SHALL expose `chc ai-toolkit distribute --target <name|all>`, `--dry-run`, and `chc ai-toolkit status` through the shared command registration and output contract.

#### Scenario: Preview describes an installation plan

- **WHEN** a user runs `chc ai-toolkit distribute --target all --dry-run`
- **THEN** the CLI reports each target's version, selected contents, artifact, and destination or publication method
- **AND** the preview leaves files, installed plugins, and accounts unchanged

#### Scenario: A target can be retried on its own

- **WHEN** a target fails during a run against all targets
- **THEN** the CLI reports the target's failure and retains the individual results for the other selected targets
- **AND** rerunning with that target alone affects only that target

#### Scenario: Status distinguishes waiting from completion

- **WHEN** a user checks distribution status
- **THEN** the CLI identifies the target and version and distinguishes local installation, account publication, a pending sync or publication, and failure
- **AND** a staged archive, copied directory, or reported installer success alone is insufficient to claim successful skill invocation

### Requirement: Distribution uses each target's plugin mechanism

The toolkit SHALL use the target's supported plugin format and installation or publication mechanism, with identities independent of the existing plugins.

#### Scenario: Local Codex installation is scoped to the toolkit

- **WHEN** the Codex target is installed or updated while CthuCodex is already installed
- **THEN** the operation registers and synchronizes only the toolkit package
- **AND** CthuCodex retains its source files, marketplace entry, enabled setting, cached versions, and saved default install source

#### Scenario: Native installers load the toolkit

- **WHEN** Antigravity, Hermes, or DeepSeek Harness receives its toolkit package
- **THEN** the distribution uses that host's plugin installer and checks whether the toolkit is enabled
- **AND** DeepSeek Harness uses the intended profile

#### Scenario: Claude 3P loads the deployed plugin

- **WHEN** the Claude 3P target is deployed with the required Windows permissions
- **THEN** the toolkit is staged for automatic installation from Claude's organization plugin directory
- **AND** distribution records pending sync until there is evidence that the client loaded it

#### Scenario: ChatGPT publication preserves account identity

- **WHEN** the authorized Plugin Creator publishes the ChatGPT package
- **THEN** it creates a private toolkit plugin on first publication or updates that same plugin on a subsequent publication
- **AND** it preserves the existing `cthu-chat` plugin and its release

#### Scenario: Terminal distribution can stage an account package

- **WHEN** the publisher is unavailable in a terminal run
- **THEN** the CLI produces the ZIP and reports it as pending publication

### Requirement: Releases can be verified by invocation

The first toolkit release SHALL support a repeatable first-install and in-place upgrade check using explicit invocation of `distribution-check`. The expected version marker SHALL be provided by a packaged reference file.

#### Scenario: An installed skill reads the packaged reference

- **WHEN** `distribution-check` is explicitly invoked in a fresh session without the expected marker in the prompt
- **THEN** the host can load the skill and return the marker from the installed release's reference file

#### Scenario: An update preserves plugin identity

- **WHEN** a newer toolkit release with a changed marker is distributed to an existing target and the client finishes loading it
- **THEN** the next invocation reports the new marker under the same plugin identity
- **AND** repeating distribution of the same release leaves one toolkit installation or account plugin for that target

# Cthu AI Toolkit Distribution Specification

## Purpose

Distribute Cthu AI Toolkit as a versioned plugin across supported AI tools. Each skill and MCP server declares its target packages. The Toolkit manifest records the release version. Existing plugins keep independent installations.

## Requirements

### Requirement: Manifest controls toolkit contents

The toolkit SHALL derive the contents of the `chatgpt-desktop`, `chatgpt-web`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness` packages from per-skill and per-MCP declarations. A declaration beside `SKILL.md` SHALL specify explicit target keys and MAY list packaged resources and required logical tool bindings. Each enabled MCP server SHALL have its own definition and explicit target declaration under `ai-toolkit/mcp/<id>/`. For the selected package, its MCP servers SHALL be the servers whose declarations select that target. The planner SHALL check that each selected skill's required bindings are available for its target. `toolkit.yaml` SHALL declare the Toolkit version.

#### Scenario: A checkout or npm installation resolves the Toolkit source

- **WHEN** `chc ai-toolkit` plans a distribution from a repository checkout or installed npm package
- **THEN** the command reads the Toolkit manifest and component declarations from `ai-toolkit/` under the CthuTool package root
- **AND** the packaged CLI includes the source files required to plan and build the six target packages

#### Scenario: Each target gets its declared content

- **WHEN** skills and MCP servers declare different target lists in their own `distribution.yaml` files
- **THEN** each package contains the original `SKILL.md` and the declared resources for skills that select that target, without the distribution declaration
- **AND** the package contains the supported MCP servers that select that target in the host's native configuration format
- **AND** `--target all` applies each target's own selection

#### Scenario: ChatGPT Desktop and ChatGPT Web receive independent plugins

- **WHEN** Toolkit contents select either ChatGPT target
- **THEN** ChatGPT Desktop uses its own local plugin, and ChatGPT Web uses its own private account plugin
- **AND** each target has a separate package plan, distribution result, and status row
- **AND** both plugin manifests use the display name `Cthu AI Toolkit`

#### Scenario: Supported plugin packages include the shared icon

- **WHEN** `toolkit.yaml` specifies a PNG icon and the target has package content
- **THEN** the ChatGPT Desktop, ChatGPT Web, Antigravity, and DeepSeek Harness packages include the shared icon and reference it in their native manifests
- **AND** the icon alone does not cause a target to be distributed

#### Scenario: A skill directory has no distribution declaration

- **WHEN** a skill directory under the Toolkit source has no `distribution.yaml`
- **THEN** no target includes that skill in its package

#### Scenario: An MCP directory has no distribution declaration

- **WHEN** an MCP directory under the Toolkit source has no `distribution.yaml`
- **THEN** no target includes that server, and a selected skill that requires it fails target validation

#### Scenario: Invalid selection is reported before distribution

- **WHEN** a skill or MCP declaration is malformed, repeats a target, or names an unknown target
- **THEN** the CLI identifies the declaration and invalid value before writing packages or installing plugins

#### Scenario: A selected skill lacks a package input

- **WHEN** a selected skill is missing `SKILL.md`, a declared resource is missing or outside its directory, or a required tool binding is missing or unsupported for its target
- **THEN** the CLI identifies the affected skill and target before distributing that target

#### Scenario: A selected MCP cannot be packaged

- **WHEN** an MCP explicitly selects a host without support for its transport or the server lacks a required local value
- **THEN** the CLI identifies the server, target, and what needs correction before distributing that target

#### Scenario: A target has no selected skills

- **WHEN** no skill or MCP server declares a selected target
- **THEN** the CLI reports the empty selection and leaves any existing installation or publication for that target intact

#### Scenario: A legacy source manifest still declares skills centrally

- **WHEN** the source manifest contains centralized skill definitions or target skill lists
- **THEN** the CLI reports that the lists must be moved to per-skill declarations before distribution

#### Scenario: A legacy source manifest still declares MCP servers centrally

- **WHEN** the source manifest contains target-specific MCP definitions
- **THEN** the CLI reports that the definitions must be moved to per-MCP declarations before distribution

### Requirement: Distribution supports preview and targeted retries

The CLI SHALL expose `chc ai-toolkit distribute` with optional `--target <name|all>` and `--dry-run`, and expose `chc ai-toolkit status` through the shared command registration and output contract. Distribution SHALL default to all targets when `--target` is omitted.

#### Scenario: Preview describes an installation plan

- **WHEN** a user runs `chc ai-toolkit distribute --dry-run`
- **THEN** the CLI reports the release version and selected contents, groups targets with no package, and shows artifact and destination paths with `--details` or `--json`
- **AND** the preview leaves files, installed plugins, and accounts unchanged

#### Scenario: Distribution shows a compact human summary

- **WHEN** a user distributes the Toolkit in human-readable mode
- **THEN** the CLI shows the result for each attempted target and groups targets with no package into one summary
- **AND** pending manual actions include the applicable artifact and any required update removals

#### Scenario: A target can be retried on its own

- **WHEN** a target fails during a run against all targets
- **THEN** the CLI reports the target's failure and retains the individual results for the other selected targets
- **AND** rerunning with that target alone affects only that target

#### Scenario: Status distinguishes waiting from completion

- **WHEN** a user checks distribution status
- **THEN** the CLI identifies the target and version and distinguishes local installation, account publication, a pending sync or publication, and failure
- **AND** a staged archive, copied directory, or reported installer success alone is insufficient to claim successful skill invocation

#### Scenario: Status shows current package content beside saved results

- **WHEN** a user runs `chc ai-toolkit status` in human-readable mode
- **THEN** the CLI shows one entry per target with the last recorded result, its version, and whether the current source selects content for the target
- **AND** pending actions for the current release and recorded failures display their details, and `--details` also shows saved artifact and destination paths
- **AND** `--json` continues to return the saved distribution results

### Requirement: Distribution uses each target's plugin mechanism

The toolkit SHALL use the target's supported plugin format and installation or publication mechanism, with identities independent of the existing plugins.

#### Scenario: Local ChatGPT Desktop installation is scoped to the toolkit

- **WHEN** the ChatGPT Desktop target is installed or updated while CthuCodex is already installed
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

#### Scenario: ChatGPT Web publication preserves account identity

- **WHEN** the authorized Plugin Creator publishes the ChatGPT Web package
- **THEN** it creates a private toolkit plugin on first publication or updates that same plugin on a subsequent publication
- **AND** it preserves the existing `cthu-chat` plugin and its release

#### Scenario: Terminal distribution can stage an account package

- **WHEN** the publisher is unavailable in a terminal run
- **THEN** the CLI produces the ZIP and reports it as pending publication

#### Scenario: A skill leaves the ChatGPT Web package

- **WHEN** a subsequent Toolkit version drops a skill from the ChatGPT Web target and still has publishable content
- **THEN** the publication handoff identifies that skill's previous managed paths as explicit removals for the existing private Toolkit release update
- **AND** applying the update removes those paths and keeps the other packaged skills and unrelated files

### Requirement: Updates preserve toolkit identity

The toolkit SHALL use the same plugin identity for successive releases on a target.

#### Scenario: An update preserves plugin identity

- **WHEN** a newer toolkit release is distributed to an existing target and the client finishes loading it
- **THEN** the client uses the newer package under the same plugin identity
- **AND** repeating distribution of the same release leaves one toolkit installation or account plugin for that target

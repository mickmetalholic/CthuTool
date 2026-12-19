## MODIFIED Requirements

### Requirement: Manifest controls toolkit contents

The toolkit SHALL derive the contents of the `chatgpt-desktop`, `chatgpt-web`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness` packages from per-skill, per-MCP, and per-hook declarations. A declaration beside `SKILL.md` SHALL specify explicit target keys and MAY list packaged resources and required logical tool bindings. A standalone MCP server SHALL have its own definition and explicit target declaration under `ai-toolkit/mcp/<id>/`. A hook SHALL select targets in `ai-toolkit/hooks/<id>/distribution.yaml` and MAY select a companion MCP by ID for each target. A companion MCP SHALL have its own definition and derive its package placement from the selecting hook. For each selected package, the planner SHALL include the selected standalone servers and the selected hook's companion servers in the host's native format. It SHALL check that required skill bindings, hook adapters, companion servers, and resources are available for their targets. `toolkit.yaml` SHALL declare the Toolkit version.

#### Scenario: A checkout or npm installation resolves the Toolkit source

- **WHEN** `chc ai-toolkit` plans a distribution from a repository checkout or installed npm package
- **THEN** the command reads the Toolkit manifest and component declarations from `ai-toolkit/` under the CthuTool package root
- **AND** the packaged CLI includes the source files required to plan and build the six target packages

#### Scenario: Each target gets its declared content

- **WHEN** skills, standalone MCP servers, and hooks declare target selections in their own `distribution.yaml` files
- **THEN** each package contains the original `SKILL.md` and the declared resources for skills that select that target, without the distribution declaration
- **AND** the package contains the supported MCP servers and hook scripts selected for that target
- **AND** installation uses the host's native declarations or profile registration to load the selected hooks
- **AND** `--target all` applies each target's own selection

#### Scenario: A hook selects a local companion server

- **WHEN** a hook selects a supported local stdio MCP and its bundled resources for a target
- **THEN** that package includes the server and resources with the host's native launch settings
- **AND** the hook declaration alone controls which targets receive that companion
- **AND** a target whose hook uses Markdown receives the hook without the companion MCP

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
- **THEN** a package includes it only when a selected hook declares it as a companion
- **AND** a selected skill that requires the server fails target validation if the server is absent from its package

#### Scenario: Invalid selection is reported before distribution

- **WHEN** a skill, MCP, or hook declaration is malformed, repeats a target, or names an unknown target
- **THEN** the CLI identifies the declaration and invalid value before writing packages or installing plugins

#### Scenario: A selected skill lacks a package input

- **WHEN** a selected skill is missing `SKILL.md`, a declared resource is missing or outside its directory, or a required tool binding is missing or unsupported for its target
- **THEN** the CLI identifies the affected skill and target before distributing that target

#### Scenario: A selected MCP cannot be packaged

- **WHEN** an MCP selects a host without support for its transport or the server lacks a required local value
- **THEN** the CLI identifies the server, target, and what needs correction before distributing that target

#### Scenario: A selected hook cannot be packaged

- **WHEN** a hook selects an unsupported or missing adapter, or its companion server or resources cannot be packaged for that target
- **THEN** the CLI identifies the hook, target, and what needs correction before distributing that target

#### Scenario: A target has no selected skills

- **WHEN** no skill, MCP server, or hook selects a target
- **THEN** the CLI reports the empty selection and leaves any existing installation or publication for that target intact

#### Scenario: A hook is the only selected component

- **WHEN** a hook without a companion is the only component for a supported target
- **THEN** the distribution plans and builds a package for that target

#### Scenario: An installed target uses profile hook registration

- **WHEN** a target requires a hook entry in its profile and the selected package installs successfully
- **THEN** distribution registers the selected Toolkit command without changing unrelated hooks or settings
- **AND** retrying an install leaves a single entry, and an upgrade of that package drops its own entry if the hook is withdrawn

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
- **THEN** the CLI reports the release version and selected contents including hooks, groups targets with no package, and shows artifact and destination paths with `--details` or `--json`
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
- **AND** a staged archive, copied directory, or reported installer success alone is insufficient to claim successful skill or hook invocation

#### Scenario: Status shows current package content beside saved results

- **WHEN** a user runs `chc ai-toolkit status` in human-readable mode
- **THEN** the CLI shows one entry per target with the last recorded result, its version, and whether the current source selects skills, MCP servers, or hooks for the target
- **AND** pending actions for the current release and recorded failures display their details, and `--details` also shows saved artifact and destination paths
- **AND** `--json` continues to return the saved distribution results

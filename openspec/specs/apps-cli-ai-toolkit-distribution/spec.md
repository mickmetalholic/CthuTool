# Cthu AI Toolkit Distribution Specification

## Purpose

Distribute Cthu AI Toolkit as a versioned plugin across supported AI tools. Each skill and MCP server declares its target packages. The Toolkit manifest records the release version. Existing plugins keep independent installations.

## Requirements

### Requirement: Manifest controls toolkit contents

The toolkit SHALL derive the contents of the `chatgpt-desktop`, `chatgpt-web`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness` packages from per-skill, per-MCP, and per-hook declarations. A declaration beside `SKILL.md` SHALL specify explicit target keys and MAY list packaged resources, required logical tool bindings, and alternative bindings (`requiresAny`, at least one must be included). A standalone MCP server SHALL have its own definition and explicit target declaration under `ai-toolkit/mcp/<id>/`. A hook SHALL select targets in `ai-toolkit/hooks/<id>/distribution.yaml` and MAY select a companion MCP by ID for each target. A companion MCP SHALL have its own definition and derive its package placement from the selecting hook. For each selected package, the planner SHALL include the selected standalone servers and the selected hook's companion servers in the host's native format. It SHALL check that required skill bindings, hook adapters, companion servers, and resources are available for their targets. `toolkit.yaml` SHALL declare the Toolkit version.

#### Scenario: Resolve skill prerequisites per target

- **WHEN** a selected skill declares `requiresSkills`
- **THEN** the planner SHALL resolve direct and transitive prerequisites within that target, independent of declaration order
- **AND** missing or disabled prerequisite declarations and cycles SHALL fail that target with the dependency path
- **AND** an optional MCP condition that omits a prerequisite SHALL also omit all dependents, preserving unrelated components
- **AND** both Anki card skills SHALL require the shared Anki skill, which SHALL require both local and remote Anki bindings

#### Scenario: DeepSeek skill invocation policy

- **WHEN** the Toolkit registers a packaged skill in DeepSeek Harness
- **THEN** it SHALL honor the packaged implicit invocation policy, default to allowing automatic use for skills without that setting, and retain explicit user access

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
- **THEN** the ChatGPT Desktop, Antigravity, and DeepSeek Harness packages include the shared icon and reference it in their native manifests
- **AND** ChatGPT Web preserves its app-owned presentation and icon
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

The CLI SHALL expose `chc ai-toolkit distribute` with optional `--target <name|all>` and `--dry-run`, and expose `chc ai-toolkit status` through the shared command registration and output contract. An omitted target and `--target all` SHALL select only the five local targets. `chc ai-toolkit status` and `chc doctor` SHALL continue to report all six targets, including local publication evidence for ChatGPT Web.

#### Scenario: Web publication is independent of local distribution

- **WHEN** a user requests `distribute --target chatgpt-web` or the legacy `chatgpt` alias
- **THEN** the CLI rejects the target and directs the user to `$publish-chatgpt-plugin`
- **AND** local distribution never stages Web artifacts or changes the Web result or publication receipt

#### Scenario: Preview describes an installation plan

- **WHEN** a user runs `chc ai-toolkit distribute --dry-run`
- **THEN** the CLI reports the release version and selected contents including hooks, groups targets with no package, and shows artifact and destination paths with `--details` or `--json`
- **AND** the preview leaves files, installed plugins, and accounts unchanged

#### Scenario: Distribution shows a compact human summary

- **WHEN** a user distributes the Toolkit in noninteractive human-readable mode
- **THEN** the CLI shows the result for each attempted target and groups targets with no package into one summary
- **AND** pending manual actions include the applicable artifact

#### Scenario: Distribution opens a live dashboard

- **WHEN** a user runs `chc ai-toolkit distribute` in a supported interactive terminal
- **THEN** an OpenTUI dashboard reports live progress, per-target outcomes, and pending actions including separate Claude Work and Code results
- **AND** users can select targets by mouse or keyboard and scroll the details, and Escape exits after the operation completes
- **AND** dry-run displays the same planned contents without installing, and redirected output, `--no-interactive`, or an unavailable TUI use static output
- **AND** JSON and quiet mode do not initialize the TUI

#### Scenario: Claude Work requests elevation only when required

- **WHEN** interactive distribution on Windows or macOS cannot deploy the Claude Work package to the standard protected organization plugin directory due to insufficient permissions
- **THEN** the CLI requests administrator approval for the Work deployment alone while its main terminal stays open
- **AND** the resulting files are verified before reporting the Work sync state
- **AND** if approval is declined or deployment fails, Work reports failure and independent targets and Claude Code continue
- **AND** dry-run, noninteractive distribution, JSON and quiet mode do not request elevation

#### Scenario: A target can be retried on its own

- **WHEN** a target fails during a run against all local targets
- **THEN** the CLI reports the target's failure and retains the individual results for the other selected targets
- **AND** rerunning with that target alone affects only that target

#### Scenario: Status distinguishes waiting from completion

- **WHEN** a user checks distribution status
- **THEN** the CLI identifies the target and version and distinguishes local installation, account publication, a pending sync or publication, and failure
- **AND** a staged archive, copied directory, or reported installer success alone is insufficient to claim successful skill or hook invocation

#### Scenario: Status shows current package content beside saved results

- **WHEN** a user runs `chc ai-toolkit status` in human-readable mode
- **THEN** the CLI SHALL distinguish the last recorded distribution and its saved component names from the current package plan, resolving conditional skill and server selection with the distribution planner
- **AND** missing historical inventories and blocked target plans SHALL be labeled separately without exposing credentials
- **AND** noninteractive human-readable output summarizes recorded results and presents width-adaptive terminal cards for the targets
- **AND** Claude Work and Code list their respective MCP servers when their selections differ
- **AND** pending actions for the current release and recorded failures display their details, and `--details` also shows saved artifact and destination paths
- **AND** the MCP and Status tabs and the static summary SHALL show local Notion MCP configuration for Hermes and Claude Work separately from saved results, distinguish host-managed connections, and avoid network probes or claims about OAuth session health
- **AND** status SHALL show skill dependencies and skipped components with reasons in both interactive and static output
- **AND** `--json` SHALL preserve the saved distribution results under `result` and provide the credential-free current plan separately under `currentPlan`

#### Scenario: Status opens an interactive Toolkit dashboard

- **WHEN** a user runs `chc ai-toolkit status` in a supported interactive terminal
- **THEN** the CLI opens an OpenTUI dashboard with selectable Agent navigation and Skills, MCP, Hooks, and Status tabs
- **AND** mouse clicks select Agents and tabs, the mouse wheel scrolls content, and Escape restores the terminal and returns to the shell
- **AND** each selected component name appears on its own list row, and Claude Work and Code show their respective MCP selections
- **AND** the same status data is used for both interactive and noninteractive rendering
- **AND** a pinned OpenTUI runtime is resolved from the checkout or installed into a versioned user cache with npm on first interactive use
- **AND** `--no-interactive`, redirected output, or an unavailable TUI use the static output, and JSON and quiet mode never initialize the UI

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

#### Scenario: DeepSeek Harness Desktop is open during an upgrade

- **WHEN** an interactive distribution needs to install or update a running Desktop profile
- **THEN** CHC asks the user to quit Desktop, checks for exit for up to two minutes and resumes the native installation automatically after exit
- **AND** CHC never terminates the application
- **AND** Escape during this wait, timeout and noninteractive runs leave a running profile pending, with a targeted retry command

#### Scenario: Claude 3P loads the deployed plugin

- **WHEN** the Claude 3P target is deployed with the required Windows or macOS permissions
- **THEN** the toolkit is staged for automatic installation from Claude's organization plugin directory
- **AND** distribution records pending sync until there is evidence that the client loaded it
- **AND** distribution, status and doctor verify Claude Work's local organization inventory, version marker and synchronized files against the deployed package independently of Claude Code
- **AND** a manual receipt does not establish a successful sync

#### Scenario: ChatGPT Web publication preserves account identity

- **WHEN** the authorized Plugin Creator publishes the ChatGPT Web package
- **THEN** it updates only the existing private Cthu AI Toolkit app using its current release ID
- **AND** it preserves the app binding and presentation and never recreates a standalone plugin
- **AND** it verifies uploaded files and records both the Toolkit release and the independent app version

#### Scenario: The repository skill prepares a Web update

- **WHEN** a user invokes `$publish-chatgpt-plugin`
- **THEN** the skill uses the shared Toolkit planner and Web archive builder independently of local installation
- **AND** preview leaves artifacts, results, receipts and the live app unchanged
- **AND** the skill skips upload when the verified Web payload and remote release are unchanged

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

### Requirement: Unified gateway and optional local graphs

All six targets SHALL select `cthu` at `https://mcp.shadowsnexus.com/mcp`.
The LAN gateway and OAuth Portal SHALL expose the same server-ID-prefixed tools.
Distribution SHALL NOT retrieve backend credentials for the gateway. ChatGPT Web
SHALL use the gateway connection owned by the private Toolkit app. CHC SHALL
stage only skills and supporting files. The publisher SHALL preserve the
existing `.app.json` binding, omit MCP declarations and use the account's
separate official Notion connection for Notion workflows.
Other targets SHALL also include each available local connector independently.

#### Scenario: Selecting a connection

- **WHEN** an operation starts
- **THEN** use an available local tool first and allow initial fallback to the matching cthu namespace
- **AND** missing notes, conflicts, pending synchronization and uncertain writes SHALL NOT trigger a route change
- **AND** the two Logseq graphs SHALL never substitute for one another

#### Scenario: Local Logseq files

- **WHEN** CHC resolves a local graph directory
- **THEN** it SHALL package a graph-specific stdio MCP without retrieving that graph's bearer credential
- **AND** the server SHALL restrict edits to Markdown pages and dated journals, preview by default, compare versions, and back up replaced or deleted files
- **AND** restoration SHALL require a missing note and its own deletion backup, preserving even empty and whitespace-only originals
- **AND** literal search SHALL expose continuation and unreadable files instead of silently discarding matches
- **AND** block lookup SHALL ignore fenced examples and reject ambiguous UUIDs in the selected note
- **AND** an unavailable local graph SHALL NOT redirect a tool call to HTTPS

#### Scenario: Technical learning through Logseq

- **WHEN** the target includes the cthu technical graph namespace
- **THEN** it SHALL include only `logseq-tech-learning-learn` as the explicit learning entry point, with its Notion promotion reference
- **AND** the learning workflow SHALL use the technical graph exclusively and honor existing progress on its topic pages
- **AND** the local technical server SHALL support a read-only page inventory that separates conflicting headers and unavailable files from learning counts and ignores block-level status properties
- **AND** the inventory SHALL distinguish explicit TODO and DONE markers from unmarked learning blocks on deferred pages
- **AND** the reading graph SHALL never handle technical learning requests

### Requirement: Local and remote Obsidian MCP distribution

The five local targets including Claude Work and Code SHALL support a local
`obsidian` stdio server for the selected Vault and the shared cthu gateway. The Obsidian skill
and its five coaches SHALL be available on all six targets. Web SHALL omit
local paths and use only gateway tools. Never replay a write on another route.

#### Scenario: Packaging a local Vault

- **WHEN** CHC identifies a usable Vault
- **THEN** it packages the standalone Node server and supplies the Vault path without bundling notes or a local key
- **AND** the server supports listing, literal search and reading UTF-8 Markdown while Obsidian is closed

#### Scenario: Protecting notes

- **WHEN** a local client creates, replaces, appends or patches Markdown
- **THEN** the server requires create-only intent for new notes and the latest read version for existing notes
- **AND** it rejects traversal, hidden paths, links and non-Markdown writes

#### Scenario: Remote-only Obsidian

- **WHEN** no usable Vault is selected
- **THEN** the plan includes cthu and dependent skills, omits the local MCP and reports the reason

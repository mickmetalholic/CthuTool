## MODIFIED Requirements

### Requirement: Manifest controls toolkit contents

The toolkit SHALL derive the contents of the `codex`, `chatgpt`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness` packages from each skill's `distribution.yaml`. A declaration beside `SKILL.md` SHALL specify explicit target keys and MAY list packaged resources and required logical tool bindings. `toolkit.yaml` SHALL declare the Toolkit version and target-specific binding definitions. The `chatgpt` target SHALL produce one account package for web Chat and desktop Chat.

#### Scenario: A checkout or npm installation resolves the Toolkit source

- **WHEN** `chc ai-toolkit` plans a distribution from a repository checkout or installed npm package
- **THEN** the command reads the Toolkit manifest and skill declarations from `ai-toolkit/` under the CthuTool package root
- **AND** the packaged CLI includes the source files required to plan and build the six target packages

#### Scenario: First release contains the distribution check

- **WHEN** the `distribution-check` configuration is moved to a per-skill declaration targeting all six packages
- **THEN** each package includes `distribution-check` and the reference it reads, with an empty tool binding selection
- **AND** at the same release version each target retains its published package identity, manifest, and skill file contents from the centralized configuration

#### Scenario: Each target gets its declared content

- **WHEN** different skills declare different target lists in `distribution.yaml`
- **THEN** each package contains the original `SKILL.md` and the declared resources for skills that select that target, without the distribution declaration
- **AND** `--target all` applies each target's own selection

#### Scenario: A skill directory has no distribution declaration

- **WHEN** a skill directory under the Toolkit source has no `distribution.yaml`
- **THEN** no target includes that skill in its package

#### Scenario: Invalid selection is reported before distribution

- **WHEN** a declaration is malformed, repeats a target, or names an unknown target
- **THEN** the CLI identifies the declaration and invalid value before writing packages or installing plugins

#### Scenario: A selected skill lacks a package input

- **WHEN** a selected skill is missing `SKILL.md`, a declared resource is missing or outside its directory, or a required tool binding is missing or unsupported for its target
- **THEN** the CLI identifies the affected skill and target before distributing that target

#### Scenario: A target has no selected skills

- **WHEN** no skill declares a selected target
- **THEN** the CLI reports the empty selection and leaves any existing installation or publication for that target intact

#### Scenario: A legacy source manifest still declares skills centrally

- **WHEN** the source manifest contains centralized skill definitions or target skill lists
- **THEN** the CLI reports that the lists must be moved to per-skill declarations before distribution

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

#### Scenario: A skill leaves the ChatGPT package

- **WHEN** a subsequent Toolkit version drops a skill from the ChatGPT target and still has publishable content
- **THEN** the publication handoff identifies that skill's previous managed paths as explicit removals for the existing private Toolkit release update
- **AND** applying the update removes those paths and keeps the other packaged skills and unrelated files

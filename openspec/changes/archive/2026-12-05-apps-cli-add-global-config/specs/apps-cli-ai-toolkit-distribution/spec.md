## MODIFIED Requirements

### Requirement: Manifest controls toolkit contents

The toolkit SHALL derive the contents of the `codex`, `chatgpt`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness` packages from per-skill and per-MCP declarations. A declaration beside `SKILL.md` SHALL specify explicit target keys and MAY list packaged resources and required logical tool bindings. Each enabled MCP server SHALL have its own definition and explicit target declaration under `ai-toolkit/mcp/<id>/`. For the selected package, its MCP servers SHALL be the servers whose declarations select that target. The planner SHALL check that each selected skill's required bindings are available for its target. `toolkit.yaml` SHALL declare the Toolkit version. The `chatgpt` target SHALL produce one account package for web Chat and desktop Chat.

#### Scenario: A checkout or npm installation resolves the Toolkit source

- **WHEN** `chc ai-toolkit` plans a distribution from a repository checkout or installed npm package
- **THEN** the command reads the Toolkit manifest and component declarations from `ai-toolkit/` under the CthuTool package root
- **AND** the packaged CLI includes the source files required to plan and build the six target packages

#### Scenario: First release contains the distribution check

- **WHEN** the `distribution-check` configuration is moved to a per-skill declaration targeting all six packages
- **THEN** each package includes `distribution-check` and the reference it reads, with an empty tool binding selection in that release
- **AND** at the same release version each target retains its published package identity, manifest, and skill file contents from the centralized configuration

#### Scenario: Each target gets its declared content

- **WHEN** skills and MCP servers declare different target lists in their own `distribution.yaml` files
- **THEN** each package contains the original `SKILL.md` and the declared resources for skills that select that target, without the distribution declaration
- **AND** the package contains the supported MCP servers that select that target in the host's native configuration format
- **AND** `--target all` applies each target's own selection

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

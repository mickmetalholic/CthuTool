# apps-cli-self-installation Specification

## Purpose
Define GitHub-based personal installation, lifecycle status, and update behavior for the `chc` CLI.

## Requirements

### Requirement: Public GitHub Installer
The repository SHALL provide Bash and PowerShell installers that can be executed from the public GitHub raw URL or from a local checkout to install the `chc` CLI globally from committed prebuilt output.

#### Scenario: Public raw installer command
- **WHEN** a user runs the public raw GitHub installer with `curl -fsSL ... | bash`
- **THEN** the installer runs in remote managed mode
- **AND** it clones or updates the configured repository into a managed local checkout
- **AND** it verifies the committed `apps/cli/dist/index.js` runtime bundle is present
- **AND** it installs the root package globally so `chc` is available on `PATH`

#### Scenario: Public raw PowerShell installer command
- **WHEN** a Windows user runs the public raw GitHub installer with `irm .../install-chc.ps1 | iex`
- **THEN** the installer runs in remote managed mode
- **AND** it clones or updates the configured repository into a managed local checkout
- **AND** it verifies the committed `apps/cli/dist/index.js` runtime bundle is present
- **AND** it installs the root package globally so `chc` is available on `PATH`

#### Scenario: Local checkout installer command
- **WHEN** a user runs `scripts/install-chc.sh` from a repository checkout without forcing remote mode
- **THEN** the installer runs in local checkout mode
- **AND** it uses the repository containing the script as the install source
- **AND** it does not clone, fetch, checkout, or pull the managed source checkout
- **AND** it verifies the local `apps/cli/dist/index.js` runtime bundle is present
- **AND** it installs the local root package globally so `chc` is available on `PATH`

#### Scenario: Local PowerShell checkout installer command
- **WHEN** a user runs `scripts/install-chc.ps1` from a repository checkout without forcing remote mode
- **THEN** the installer runs in local checkout mode
- **AND** it uses the repository containing the script as the install source
- **AND** it does not clone, fetch, checkout, or pull the managed source checkout
- **AND** it verifies the local `apps/cli/dist/index.js` runtime bundle is present
- **AND** it installs the local root package globally so `chc` is available on `PATH`

#### Scenario: Windows installation survives a Node 26 upgrade

- **WHEN** the PowerShell installer succeeds
- **THEN** it installs `cthutool` under the fixed `~/.cthutool/npm` prefix
- **AND** it creates `~/.cthutool/bin/chc.cmd` and puts that directory first on the user `PATH`
- **AND** the launcher uses a compatible Node 26 from `PATH`, with the install-time Node as a fallback
- **AND** a later Node 26 upgrade does not move the CLI package link
- **AND** `chc config set chc.source` relinks that fixed package instead of a Node-version-specific global package

#### Scenario: Existing Windows launcher is unrelated

- **WHEN** `~/.cthutool/bin/chc.cmd` exists without the installer marker
- **THEN** the PowerShell installer stops without overwriting that launcher

#### Scenario: Installer default repository
- **WHEN** the installer runs in remote managed mode without repository override environment variables
- **THEN** it uses `https://github.com/mickmetalholic/CthuTool.git` as the source repository

#### Scenario: Installer configurable source
- **WHEN** the user sets `CHC_REPO_URL`, `CHC_REPO`, `CHC_REF`, or `CHC_INSTALL_DIR`
- **THEN** the installer uses those values for repository URL, Git ref, and local checkout directory in remote managed mode

#### Scenario: Installer configurable mode
- **WHEN** the user sets an installer mode override
- **THEN** the installer uses the requested mode instead of auto-detecting from invocation style
- **AND** remote managed mode uses the configured managed checkout source
- **AND** local checkout mode uses the repository containing the local installer script

#### Scenario: Installer prerequisites
- **WHEN** a required command such as `git`, `node`, or `npm` is missing
- **THEN** the installer fails with a clear missing-command message before attempting installation

#### Scenario: Installer skips local build toolchain
- **WHEN** the installer runs on a target machine
- **THEN** it does not require `pnpm` or `bun`
- **AND** it does not run workspace dependency installation or CLI build commands

#### Scenario: Node runtime guard
- **WHEN** the local Node version is outside the supported 26.x range (26.4 or later)
- **THEN** the installer fails before global installation
- **AND** the CLI entrypoint reports the unsupported runtime before loading the bundle

#### Scenario: Automatic zsh completion setup
- **WHEN** the installer succeeds and the user's login shell is zsh
- **AND** completion setup has not been disabled
- **THEN** the installer enables persistent `chc` completion in the user's zsh profile

#### Scenario: Automatic PowerShell completion setup
- **WHEN** the PowerShell installer succeeds
- **AND** completion setup has not been disabled
- **THEN** the installer enables persistent `chc` completion in the user's PowerShell profile

#### Scenario: Automatic completion setup opt-out
- **WHEN** the user sets `CHC_INSTALL_COMPLETION=none`
- **THEN** the installer does not modify a shell profile

### Requirement: Managed Source Checkout
Remote managed install and update flows SHALL use a managed source checkout containing committed CLI build output as the source for the global `chc` installation.

#### Scenario: First install clone
- **WHEN** the remote managed checkout directory does not contain a Git checkout
- **THEN** the remote managed install flow clones the configured repository into that directory

#### Scenario: Existing checkout update
- **WHEN** the remote managed checkout directory already contains a Git checkout
- **THEN** the remote managed install flow updates the remote URL
- **AND** it fetches tags from origin before checking out the requested ref

#### Scenario: Branch fast-forward
- **WHEN** the requested ref exists as `origin/<ref>`
- **THEN** the remote managed install flow fast-forwards the checkout from origin for that ref

#### Scenario: Tag or commit checkout
- **WHEN** the requested ref does not exist as `origin/<ref>`
- **THEN** the remote managed install flow does not attempt a branch pull after checkout

#### Scenario: Local checkout mode bypasses managed checkout
- **WHEN** the installer runs in local checkout mode
- **THEN** the installer does not use the managed source checkout as the install source
- **AND** it does not mutate the managed source checkout

#### Scenario: Missing committed bundle
- **WHEN** the selected install source does not contain `apps/cli/dist/index.js`
- **THEN** the install flow fails before global installation with a clear missing-bundle message

### Requirement: CLI Lifecycle Commands
The CLI SHALL provide canonical lifecycle entry points for viewing the installed CLI version, inspecting installation state, and safely updating the checkout that provides the running `chc` command. The discoverable interface SHALL use `chc --version` for version-only output, `chc config get chc.source` for source and installation diagnostics, and `chc update` for managed and local-linked updates, while retaining old version, status, and source group routes as compatibility aliases.

#### Scenario: Version flag
- **WHEN** a user runs `chc --version`
- **THEN** stdout reports the current `chc` CLI version
- **AND** the command exits successfully without inspecting Git installation state

#### Scenario: Machine-readable version flag
- **WHEN** an agent runs `chc --version --json`
- **THEN** stdout reports the same structured version response as `chc version --json`
- **AND** the CLI release version is independent of the Toolkit release version

#### Scenario: Machine-readable startup failure
- **WHEN** an invocation using `--json` cannot start due to an unsupported Node version or a missing CLI bundle
- **THEN** stdout contains one JSON error with an actionable message and a distinct error code
- **AND** the process exits nonzero without loading the CLI bundle

#### Scenario: Legacy version command
- **WHEN** a user runs `chc version`
- **THEN** stdout reports the current `chc` CLI version using the existing output contract
- **AND** the command exits successfully

#### Scenario: Legacy version JSON command
- **WHEN** a user runs `chc version --json`
- **THEN** stdout reports the existing machine-readable version response
- **AND** the command exits successfully

#### Scenario: Consolidated command discovery
- **WHEN** a user views top-level help or requests top-level shell completion candidates
- **THEN** the discoverable lifecycle interface includes `config` and `update`
- **AND** the top-level `source`, `status`, and `version` subcommands are hidden compatibility aliases

#### Scenario: Source configuration
- **WHEN** a user runs `chc config get chc.source`
- **THEN** stdout reports CLI installation state including version, installation mode, actual source checkout directory, repository URL, ref, commit when available, and committed bundle presence

#### Scenario: Legacy status command
- **WHEN** a user runs `chc status` with any supported status flags
- **THEN** the CLI reports the same installation facts, errors, and exit status as `chc config source status`
- **AND** the alias remains absent from root help and shell completion

#### Scenario: Local checkout status detection
- **WHEN** the globally installed CLI resolves to a local checkout outside the default managed source directory
- **THEN** `chc config get chc.source --json` reports `installationStatus.mode: local`
- **AND** it inspects that checkout for repository, ref, commit, and bundle state

#### Scenario: Remote managed status detection
- **WHEN** the globally installed CLI resolves to the default managed source directory
- **THEN** `chc config get chc.source --json` reports `installationStatus.mode: remote`
- **AND** it inspects the managed checkout for repository, ref, commit, and bundle state

#### Scenario: Explicit status directory override
- **WHEN** a user runs `chc config source status --install-dir <path>`
- **THEN** status inspects the requested directory instead of the automatically detected source checkout

#### Scenario: Status JSON success
- **WHEN** a user runs `chc config source status --json`
- **THEN** stdout contains exactly one JSON object with `ok: true`, `command: "source status"`, and the existing structured installation status fields

#### Scenario: Legacy status JSON success
- **WHEN** a user runs `chc status --json`
- **THEN** stdout contains exactly one JSON object with `ok: true`, `command: "status"`, and the existing structured installation status fields

#### Scenario: Executable CLI bin shim
- **WHEN** the root package is installed globally on a Unix-like target
- **THEN** the committed `apps/cli/bin/chc.mjs` entrypoint has executable permission
- **AND** the installed `chc` command can invoke it directly

#### Scenario: Default managed update with available changes
- **WHEN** a user runs `chc update`
- **AND** the running command resolves to the default managed checkout
- **AND** that checkout's resolved origin and installed ref differ from the safe remote target
- **THEN** the command updates that managed checkout to the exact planned target
- **AND** verifies the committed CLI bundle before and after checkout mutation
- **AND** reinstalls the root package globally without running dependency installation or CLI build commands

#### Scenario: Default managed update already current
- **WHEN** a user runs `chc update`
- **AND** the running command resolves to the default managed checkout already at its resolved target
- **THEN** the command exits successfully as already current
- **AND** does not check out files or reinstall the root package globally

#### Scenario: Default local-linked update is blocked
- **WHEN** a user runs `chc update` from a linked local checkout with tracked changes or a divergent branch
- **THEN** the command blocks before checkout mutation and preserves the local work
- **AND** it does not mutate the managed checkout or relink the global command

#### Scenario: Default local-linked update with available changes
- **WHEN** a user runs `chc update` without an install-directory override
- **AND** the running command resolves to a clean local Git checkout outside the default managed source directory with a newer safe remote target
- **THEN** the command fetches and fast-forwards that same checkout to the exact planned target
- **AND** it verifies the committed CLI bundle without changing the default managed checkout or reinstalling the global command

#### Scenario: Update availability check
- **WHEN** a user runs `chc update --check` from the default managed installation
- **THEN** the command reports whether an update is required for that actual installed source
- **AND** does not clone, check out, pull, or globally install the package

#### Scenario: Local-linked update availability check is blocked
- **WHEN** a user runs `chc update --check` from a local source directory that is not a Git checkout
- **THEN** the command reports the unsafe local source with an actionable failure
- **AND** it does not clone over that directory or mutate the managed checkout

#### Scenario: Local-linked update availability check
- **WHEN** a user runs `chc update --check` without an install-directory override from a local-linked installation
- **THEN** the command checks the linked checkout's remote target and reports `update_available` or `up_to_date`
- **AND** it does not check out files, mutate the managed checkout, or reinstall the global command

#### Scenario: Managed source defaults follow the installed checkout
- **WHEN** the running command uses the default managed or linked local checkout and the user supplies no repository or ref override
- **THEN** update uses that checkout's actual `origin`
- **AND** it preserves the symbolic branch, exact tag, or detached commit currently selected by the installation

#### Scenario: Update overrides
- **WHEN** a user runs `chc update --repo <url> --ref <ref> --install-dir <path>`
- **THEN** the command uses the provided repository URL, Git ref, and checkout directory
- **AND** treats the explicit install directory as authorization to apply the same preflight safety and no-op detection outside the default managed source

#### Scenario: Update JSON success
- **WHEN** a managed, linked local, or explicitly targeted `chc update --json` succeeds or is already current
- **THEN** stdout contains exactly one JSON object with `ok: true`, `command: "update"`, and structured result status and identity details

#### Scenario: Legacy update command
- **WHEN** a user runs `chc source update` or `chc config source update` with supported update flags
- **THEN** the CLI performs the same update, check, or failure behavior as `chc update`
- **AND** the alias remains absent from public help and shell completion
- **AND** a successful JSON response retains `command: "source update"`

#### Scenario: Update failure
- **WHEN** source selection, preflight safety, Git, committed-bundle verification, or global install fails during `chc update`
- **THEN** the command exits non-zero
- **AND** reports an `update_failed` command error with the failed phase and bounded redacted recovery context

### Requirement: Installation Documentation
The repository SHALL document the public and local CLI install flows, lightweight target prerequisites, committed runtime bundle, canonical lifecycle commands, compatibility aliases, and update path.

#### Scenario: Public install documented
- **WHEN** a user reads the root README
- **THEN** it shows a `curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | bash` installation command
- **AND** it shows an `irm https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1 | iex` PowerShell installation command
- **AND** it explains that public raw installation uses the managed checkout
- **AND** it explains automatic zsh and PowerShell completion setup and its opt-out

#### Scenario: Local checkout install documented
- **WHEN** a developer reads the CLI installation documentation
- **THEN** it explains that running either local installer from a checkout installs global `chc` from that checkout
- **AND** it shows the CLI watch build command needed for source-editing development

#### Scenario: Remote restore documented
- **WHEN** a developer reads the CLI installation documentation
- **THEN** it shows how to force remote managed installation after a local checkout install

#### Scenario: Lighter target prerequisites documented
- **WHEN** a user reads the CLI installation documentation
- **THEN** it explains that target machines need `git`, Node 26.x (26.4 or later), and `npm`, but do not need `pnpm` or `bun` for install/update

#### Scenario: Committed bundle documented
- **WHEN** a developer reads the CLI installation documentation
- **THEN** it explains that CLI source changes must refresh the committed `apps/cli/dist/index.js` bundle

#### Scenario: Lifecycle commands documented
- **WHEN** a user reads the CLI installation documentation
- **THEN** it shows `chc --version`, `chc config get chc.source`, and `chc update` as the canonical lifecycle entry points
- **AND** it does not present `chc version`, `chc status`, or `chc update` as canonical commands
- **AND** it identifies the top-level subcommands as temporary compatibility aliases when migration guidance is relevant

#### Scenario: Update documented
- **WHEN** a user reads the CLI installation documentation
- **THEN** it shows `chc update` as the update path after the first install

### Requirement: Managed Update Safety
Managed checkout install and update flows SHALL preserve local work, validate the selected target, and complete safety checks before mutating checkout files or reinstalling the global command.

#### Scenario: Local changes remain untouched
- **WHEN** the selected managed checkout contains tracked or untracked changes
- **THEN** the flow fails before changing the remote URL, checking out a ref, advancing a branch, or globally installing the package
- **AND** it does not automatically stash, reset, clean, or overwrite those changes

#### Scenario: Diverged branch remains untouched
- **WHEN** an existing selected branch has diverged from its resolved remote branch
- **THEN** the flow fails before checkout or global installation
- **AND** it does not reset or rebase the branch

#### Scenario: Invalid target bundle remains untouched
- **WHEN** the resolved target commit does not contain `apps/cli/dist/index.js`
- **THEN** the flow fails before changing the live checkout or global installation
- **AND** identifies the missing committed bundle

#### Scenario: Planned commit is applied exactly
- **WHEN** a safe managed branch advances remotely after preflight resolves a target commit
- **THEN** the current apply operation installs the preflight target commit
- **AND** a later check can report the newer remote commit

#### Scenario: Local-linked source remains untouched by default
- **WHEN** a default local-linked update finds that the checkout is already at its resolved target
- **THEN** it does not change that checkout or the default managed checkout
- **AND** it does not relink the global command

### Requirement: Local Update Documentation
The repository SHALL explain how `chc update` updates its actual linked checkout in both managed and local modes, and when local CLI source edits require rebuilding the committed bundle.

#### Scenario: Local-linked update guidance
- **WHEN** a developer reads CLI lifecycle documentation
- **THEN** it explains that a local-linked `chc` follows the checkout containing its committed bundle
- **AND** it explains that default update/check can fast-forward that checkout without touching the managed checkout or global link
- **AND** it documents that locally edited CLI source still needs a bundle rebuild, and how to switch to remote managed installation

### Requirement: Adaptive installation status presentation

Outside JSON and quiet modes, `chc status` SHALL render installation state as a compact, grouped summary that remains understandable when terminal color is unavailable.

#### Scenario: Interactive terminal status

- **WHEN** a user runs `chc status` with human output attached to a color-capable terminal
- **THEN** stdout groups source identity separately from installation details
- **AND** it uses lightweight decoration and semantic color to distinguish the title, installation mode, commit identity, and bundle state
- **AND** the same facts required by the existing status command remain visible

#### Scenario: Non-color status

- **WHEN** human status output is written to a non-TTY destination or color is disabled
- **THEN** stdout contains no ANSI color sequences
- **AND** section labels, textual mode, and textual bundle state preserve the meaning conveyed by color

#### Scenario: Missing bundle status

- **WHEN** the inspected source does not contain the committed CLI bundle
- **THEN** the installation section visibly distinguishes the bundle as missing
- **AND** status still reports the expected bundle path

#### Scenario: Quiet status

- **WHEN** a user runs `chc status --quiet`
- **THEN** the decorative human summary is suppressed according to the shared CLI output contract

### Requirement: Local commit metadata in installation status

When `chc status` inspects a local-mode Git checkout, it SHALL report bounded metadata describing the checked-out commit without making Git metadata availability a prerequisite for status success.

#### Scenario: Local commit metadata is available

- **WHEN** status resolves `mode: local`
- **AND** the inspected source is a Git checkout whose HEAD commit metadata can be read
- **THEN** status reports the commit's committer time as an absolute ISO 8601 value with an explicit timezone offset
- **AND** it reports the commit's sanitized, single-line subject within a bounded display length

#### Scenario: Local human commit details

- **WHEN** a user requests human-readable status for a local checkout with commit metadata
- **THEN** the source section displays the short commit hash, committer time, and subject as separately identifiable details
- **AND** the displayed time retains an explicit timezone offset

#### Scenario: Local JSON commit details

- **WHEN** a user runs `chc status --json` for a local checkout with commit metadata
- **THEN** the single structured status response includes optional `commitTime` and `commitMessage` fields
- **AND** existing status fields and the one-JSON-value stdout contract remain unchanged

#### Scenario: Remote managed status

- **WHEN** status resolves `mode: remote`
- **THEN** it does not query or report the local-only `commitTime` and `commitMessage` fields
- **AND** it continues to report the managed checkout's existing repository, ref, commit, and bundle state

#### Scenario: Local commit metadata is unavailable

- **WHEN** the inspected local source is not a Git checkout or its HEAD metadata cannot be read
- **THEN** status completes using the remaining installation facts
- **AND** it omits unavailable structured commit metadata instead of failing the command

### Requirement: Linked local update preserves the checkout and command link

Default local-linked updates SHALL fast-forward the actual running Git checkout only when safe, preserve unrelated untracked files, and leave its global command link unchanged.

#### Scenario: Unrelated untracked local files remain
- **WHEN** a linked local checkout has untracked files that do not conflict with the remote update
- **THEN** update may fast-forward the tracked checkout while leaving the untracked files unchanged

#### Scenario: Tracked local edits block update
- **WHEN** a linked local checkout has staged or unstaged tracked changes
- **THEN** update blocks before checkout mutation and does not stash, reset, or overwrite those changes

#### Scenario: Conflicting untracked path blocks merge
- **WHEN** a remote update would overwrite an untracked local path
- **THEN** update fails without overwriting that path or globally reinstalling the command

#### Scenario: Non-Git local runtime is not cloned over
- **WHEN** the running command resolves to a local source directory that is not a Git checkout
- **THEN** default update blocks with actionable guidance instead of cloning into that directory

#### Scenario: Local command remains linked after update
- **WHEN** a safe local-linked update completes
- **THEN** the next command invocation uses the updated committed bundle from the same checkout
- **AND** the update does not run a global npm installation or relink the command

# @cthutool/cli

Package-local development reference for the `chc` command-line tool.

User-facing install, update, uninstall, command, completion, bundled-script, and
Codex config documentation lives in the docs site:

- `apps/docs/src/content/docs/client/cli.md`
- `apps/docs/src/content/docs/reference/cli.md`
- `apps/docs/src/content/docs/modules/cli.md`

## Installation Contract

Target machines only need `git`, Node.js 24.x, and `npm` for the GitHub
installer and update flow. Windows installation additionally uses Windows
PowerShell 5.1 or PowerShell 7. Targets do not need `pnpm` or `bun` because the
runtime bundle is committed at `apps/cli/dist/index.js`.

For personal installation from the public GitHub repository, run the native
installer for the target shell.

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | bash
```

```powershell
irm https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1 | iex
```

Public raw installer execution runs in remote mode. It keeps a source checkout
at `~/.cthutool/source/CthuTool` and verifies the committed CLI bundle. The
Windows installer uses a fixed `~/.cthutool/npm` prefix and creates a
`~/.cthutool/bin/chc.cmd` launcher that selects Node 24 from `PATH`, with the
install-time Node as a fallback. This keeps `source use` on the same package
link after a Node 24 upgrade. The installer adds the launcher to the user PATH;
open a new terminal if needed. The Bash installer uses the npm global prefix.

Run the repository installer from a checkout to install global `chc` from that
checkout:

```bash
scripts/install-chc.sh
```

```powershell
.\scripts\install-chc.ps1
```

Local file execution runs in local mode by default. It uses the repository that
contains the installer instead of cloning or updating the managed checkout.

Override defaults with environment variables:

```bash
CHC_INSTALL_MODE=remote CHC_REPO_URL=https://github.com/mickmetalholic/CthuTool.git CHC_REF=main scripts/install-chc.sh
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | CHC_REF=v0.1.0 bash
CHC_INSTALL_MODE=remote CHC_REF=v0.1.0 scripts/install-chc.sh
CHC_INSTALL_MODE=remote CHC_INSTALL_DIR="$HOME/dev/CthuTool" scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
$env:CHC_REF = "v0.1.0"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE, Env:CHC_REF
```

`CHC_INSTALL_MODE` accepts `auto`, `local`, or `remote`. In `auto` mode, which
is the default, raw/expression execution selects `remote` and local file
execution selects `local`. `CHC_REPO_URL`, `CHC_REPO`, `CHC_REF`, and
`CHC_INSTALL_DIR` apply to `remote` mode.

Update an installed CLI in place:

```bash
chc --version
chc config source status
chc config source update --check
chc config source update
chc config source update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc config source status`
includes that version, automatically detects whether the running command is
linked to a local checkout or the default remote managed checkout, and reports
that source as `mode: local` or `mode: remote`. Human output groups source and
installation details with TTY-aware color and plain-text fallback. Local mode
also shows the checked-out commit's absolute committer time and bounded subject;
`--json` exposes them as optional `commitTime` and `commitMessage` fields. Use
`--install-dir` only to inspect a different checkout explicitly.

`chc config source update --check` resolves the selected remote ref and reports
`install_required`, `update_available`, or `up_to_date` without changing
checkout files or the global installation. For the running managed or local
source, the repository and ref default to the checkout's existing origin and symbolic
branch, exact tag, or detached commit. A normal clean update proceeds directly,
shows TTY-aware phase progress and a bounded commit summary, validates the
target bundle before checkout, and skips checkout plus `npm install -g` when
already current.

For `mode: local`, default update/check uses the linked Git checkout. A safe
update fast-forwards it to the planned commit without touching the managed
checkout or reinstalling global `chc`. Unrelated untracked files are preserved;
tracked edits, a divergent branch, or a path Git would overwrite block the
update. After editing CLI source locally, refresh the committed bundle with
`pnpm --filter @cthutool/cli dev`. Run either installer with
`CHC_INSTALL_MODE=remote` to switch back to managed mode.
`--install-dir`, `--repo`, and `--ref` (or their environment equivalents) remain
advanced explicit source overrides; a successful update relinks global `chc` to
the selected install directory.

The updater refuses unsafe dirty, diverged, or invalid-bundle targets and never
automatically stashes, resets, cleans, or rebases local work. Use output modes
as needed:

```bash
chc config source update --quiet
chc config source update --verbose
chc config source update --json
chc config source update --check --json
```

`--verbose` writes bounded Git and npm diagnostics to stderr. JSON mode keeps
one result value on stdout with stable status, commit identities, phases, and
bounded change or failure metadata. Update checks only run when requested; the
CLI does not install a periodic or shell-startup background checker.

## Source Switching

List and switch the checkout that supplies the global `chc` runtime bundle:

```bash
chc config source status
chc config source use local
chc config source use .
chc config source use worktree:<id>
chc config source use remote
chc config source update
chc config source use /path/to/CthuTool
```

`mode` remains `local` or `remote` for compatibility. Source output additionally
reports `sourceKind: main`, `worktree`, or `managed`; `source status` combines
installation diagnostics with available source selectors from
`git worktree list --porcelain`. An explicit `--install-dir`, `--repo`, or `--ref`
shows only that installation's diagnostics. `source list` remains a hidden
compatibility alias for inventory-only output.

`source use .`, `source use <path>`, and `source use worktree:<id>` automatically
remember the owning main checkout after a successful selection, including when
the selected source is already active. Switching to `remote` preserves that
local anchor so `source use local` can return to it from any directory. Failed
switches keep the previous record; `source status` is read-only.
No separate registration command is needed.

Switching to a main checkout or worktree validates `package.json` and
`apps/cli/dist/index.js`, then runs `npm install -g --ignore-scripts` for the
selected path. It deliberately does not fetch, pull, checkout, stash, reset, or
build, and an explicitly selected dirty worktree is allowed. Refresh the bundle
with `pnpm --filter @cthutool/cli dev` before testing source changes.

`chc config source use remote` automatically installs the managed checkout through the
safe managed flow when its path is absent. An existing valid checkout is only
relinked and is updated separately with `chc config source update`; an existing invalid
path is not overwritten, so repair or move it before retrying. Switch to `local`
or `remote` before deleting an active worktree. If the worktree is already gone
and `chc` cannot start, recover with the public Bash or PowerShell remote
installer from the Installation Contract section.

The older `chc source`, `chc completion`, `chc status` and `chc update` forms remain accepted as undiscoverable
compatibility aliases during migration. They preserve their existing flags and
JSON `command` values; new usage should prefer `chc config source status` and `chc config
source update`.

## Shell Completion

The installer enables persistent zsh completion automatically when the user's
login shell is zsh. The PowerShell installer enables persistent PowerShell
completion automatically. Skip automatic setup by setting
`CHC_INSTALL_COMPLETION=none` before running either installer.

Manage completion explicitly when needed:

```bash
chc config completion
chc config completion enable zsh
chc config completion status zsh
chc config completion disable zsh
source <(chc config completion zsh)
```

```powershell
chc config completion enable powershell
chc config completion status powershell
chc config completion disable powershell
chc config completion powershell | Out-String | Invoke-Expression
```

The global or locally linked `chc` command must be available before loading
either completion adapter. Managed profile blocks retain the compatible
`chc completion <shell>` loader so they work with older checkouts. Bare `chc config completion` prints the registered
`powershell`, `zsh`, `enable`, `disable`, and `status` child commands without
changing a shell profile.

## Bundled Scripts

Use the discoverable catalog and canonical `run` operation:

```bash
chc scripts
chc scripts list
chc scripts list --json
chc scripts run convert-to-cbz --help
chc scripts run convert-to-cbz --input ./samples
```

Bare `chc scripts` prints group help plus an `AVAILABLE SCRIPTS` catalog.
`chc scripts list` prints that same catalog, and `--json` returns bounded
metadata for automation. The earlier forms remain supported as shorthand and
route through the same runner:

```bash
chc scripts convert-to-cbz --input ./samples
chc scripts --script convert-to-cbz --input ./samples
```

Selected-script help reads optional `help.options`, `help.notes`, and
`help.examples` from its discovered `script.json`, including in the installed
package. It never imports or runs the script or checks conversion prerequisites.
Scripts without that metadata retain the common runner help. The three sample
scripts remain contributor/test examples; `convert-to-cbz` is the conversion tool.

### Convert PDF and EPUB to CBZ

`convert-to-cbz` recursively finds `.pdf` and `.epub` files, preserves their
relative directories, and writes `.cbz` files under `<input>/.output` unless
`--output` selects another root:

```bash
chc scripts run convert-to-cbz --input ./comics
chc scripts run convert-to-cbz --input ./comics --output ./converted --json
chc scripts run convert-to-cbz --input ./comics --overwrite
```

Existing targets are skipped by default. `--overwrite` opts into validated
replacement: the command writes a sibling partial archive, checks its page
entries and image signatures, and replaces the target only after validation.
Summaries distinguish `convertedCount`, `skippedCount`, and `failureCount`
while retaining `totalFiles` and `successCount`.

Fixed-layout EPUB pages are copied in OPF spine order from XHTML `img` and SVG
`image` references (`href` and `xlink:href`). JPEG, PNG, and WebP bytes are
preserved; text-only or malformed EPUBs fail instead of producing placeholder
pages.

PDF conversion requires Poppler commands `pdfinfo`, `pdfimages`, and
`pdftoppm`. Full-page JPEG scans are extracted without re-rendering, lossless
single-image pages are emitted as PNG, and composed or uncertain pages are
rendered at the requested `--dpi` and `--format`. Poppler can be installed with
`winget install oschwartz10612.Poppler` on Windows, `brew install poppler` on
macOS, or the distribution's `poppler-utils` package on Linux.

MOBI files, PDFs nested in ZIP/RAR archives, loose image directories,
deduplication, metadata lookup, and library-specific naming are preprocessing
or organization concerns outside this command.

## User configuration

Run `chc config` for a table of supported settings, their effective values, and
where those values come from. The table includes unset settings and shows how
to configure them. It reads the Dotfiles binding and MCP settings for Anki and Obsidian from their respective owners.

```text
chc config
chc config list mcp
chc config get mcp.anki.url
chc config list --json
chc config menu
```

Open `chc config menu` in an interactive terminal to select settings, inspect
CLI sources, and manage shell completion. Changes use the same commands and
validation as direct invocations. A successful CLI source switch or update
closes the menu so the next invocation runs the active CLI.

Use `chc config set <key> [value]` for every configurable setting. Omit the
value in a terminal to be prompted. For example:

```shell
chc config set dotfiles.source "<checkout>" --host <id>
chc config set dotfiles.host <id>
chc config set mcp.anki.url <url>
chc config set mcp.obsidian.local.apiKey
```

Dotfiles source changes reuse the saved compatible host, or prompt for a host
when needed. Explicit source migrations keep the existing `--migrate-from`
option, and the interactive workflow asks before changing an existing source.
Enter the Obsidian API key using the masked prompt or pass it through
`--stdin`. Existing config bind and auth invocations remain available for
older scripts.
Use `chc config source status` and `chc config source use <selector>` to manage the CLI source.

## Cthu AI Toolkit

Cthu AI Toolkit distributes repository-owned skills as native plugins. Keep
each skill under `ai-toolkit/skills/` with a `distribution.yaml` beside its
`SKILL.md`. The declaration selects `targets` and can list packaged `resources`
and logical binding names in `requires`. For an example, see the
[Anki skill declaration](../../ai-toolkit/skills/anki/distribution.yaml).
The directory is included only on the declared targets, and the declaration
itself stays in the source. An empty target is skipped.

[`toolkit.yaml`](../../ai-toolkit/toolkit.yaml) holds the release version and
optional shared `icon` path. Use one square PNG, at least 128 × 128 and at most
256 KiB. ChatGPT Desktop, ChatGPT Web, Antigravity, and DeepSeek Harness copy
it into their packages and reference it in their respective manifests.
Hermes and Claude Desktop 3P use their native default artwork.
Each MCP server under `ai-toolkit/mcp/` has an `mcp.yaml` definition and a
`distribution.yaml` target list. For example, the
[Anki declaration](../../ai-toolkit/mcp/anki/distribution.yaml) selects the five
non-web targets.
Move centralized skill lists and MCP definitions into the respective component
directories. Keep tool credentials in the target environment or account.

```powershell
chc ai-toolkit distribute --dry-run
chc ai-toolkit distribute --dry-run --details
chc ai-toolkit distribute
chc ai-toolkit distribute --target claude-3p
chc ai-toolkit status
chc ai-toolkit status --details
chc ai-toolkit status --json
```

Distribution defaults to all targets. Targets are `chatgpt-desktop`,
`chatgpt-web`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness`.
Artifacts and per-target results live under `~/.cthutool/ai-toolkit/`.
The distribution summary groups targets with no selected content. Use
`distribute --details` for artifact and destination paths, or combine it with
`--dry-run` to see the packaged file list. Retry one target by naming it explicitly.
The status table shows the latest recorded result and version beside the
contents selected by the current source release. Pending actions for the
current release and recorded failures appear below the table. Use `--details`
to see saved artifact and destination paths. The current release includes
the Anki skill and MCP on ChatGPT Desktop, Antigravity, Hermes, Claude Desktop
on 3P, and DeepSeek Harness.
Targets with no package are skipped during distribution, and earlier installs
and publications remain in place.

- **ChatGPT Desktop** installs the local `cthu-ai-toolkit-chatgpt-desktop`
  plugin from its own staging source.
- **Hermes** installs a pinned commit from the toolkit's local Git staging
  repository.
- **Antigravity** validates the package with `agy`. A Windows directory rename
  failure can fall back to the [documented global plugin directory](https://antigravity.google/docs/plugins#manual-plugin-installation).
- **Claude Desktop (3P)** uses one `claude-3p` target for **Work** and **Code**.
  Both packages contain the same selected skills and the MCP servers supported by
  each surface. Work needs administrator access to deploy into the Windows
  organization plugin directory. The CLI reports pending sync after deployment.
  Code uses a local Toolkit marketplace under
  `~/.cthutool/ai-toolkit/` and installs the plugin at user scope through the
  `claude` CLI. A Claude account is not required when using a third-party
  provider. Distribution and status show the two results separately; retry
  with `--target claude-3p` if one surface is pending or fails. After verifying
  a packaged skill in Work, record the verified `version`,
  `pluginId`, and a short confirmation as `marker` in
  `~/.cthutool/ai-toolkit/claude-3p-sync.json`
  so `status` can report Work as installed. Code installation is checked against
  `claude plugin list --json`. Verify invocation in a local Code session in
  Claude Desktop or the terminal.
- **DeepSeek Harness** defaults to the `desktop` profile. Distribution stages
  a tarball and uses the CLI bundled with Desktop to install or upgrade it.
  If Desktop is running, fully quit it from the application menu or system
  tray and rerun distribution. Reopen Desktop to load the result. Enable
  the toolkit in **Plugins** if you previously disabled it. If the bundled
  CLI is unavailable, you can import the staged tarball from **Plugins**.
  For a CLI-managed profile, pass `--dsh-profile <name>` to use its native
  installer.
- **ChatGPT Web** stages a separate ZIP for the private account plugin.
  Its manifest keeps the existing `cthu-ai-toolkit-chatgpt` ID so updates can
  target the existing account plugin. Read its current release ID before each
  update. Apply the ZIP with Plugin Creator and use that release ID as the update guard.
  For an update, `--json` can report `chatgptUpdate.deletePaths` from the previous
  managed ZIP when its SHA-256 matches the publication receipt. Match the
  reported plugin ID and previous release ID against the current Toolkit release
  and verify the listed paths are present in its file inventory. Pass only the
  verified paths to Plugin Creator as `delete_paths`, with that current release
  ID as `expected_release_id`. If the receipt or ZIP is unavailable, recover
  the previously published Toolkit source inventory before deciding which paths
  to remove. Verify the removed paths and retained skills after the update.
  Record `accountPluginId`, `releaseId`, and `url` from the publication, plus
  `version` and `archiveSha256` from the CLI result, in
  `~/.cthutool/ai-toolkit/chatgpt-publication.json` for `status` to correlate the
  private release with the staged archive.

To verify a distribution, start a fresh session in the target host and invoke
one of the skills in the new package.

### Anki in the Toolkit

The `anki` skill and MCP use the current user's saved
`mcp.anki.url` in `~/.cthutool/config.json`.

```text
chc config set mcp.anki.url <Anki-MCP-HTTPS-URL>
chc ai-toolkit distribute --dry-run
chc ai-toolkit distribute
```

If the address is missing, distribution reports the setting for the affected
targets. ChatGPT Desktop and Antigravity put the address in local plugin
configuration. Hermes, Claude Desktop 3P, and DeepSeek Harness use a bundled
stdio adapter that reads the current user's saved address at runtime, so
`node` must be on the host's PATH. All five expose the same allowlist.
Invoke the Toolkit's `anki` skill in the target host to work with its bundled
connection. ChatGPT Web has no Anki content in this release.

The skill checks AnkiWeb sync status before each operation and waits for any
required normal sync. After a confirmed change it immediately synchronizes
again. A failed post-write sync is reported with the affected note or card
IDs. A retry resumes synchronization for those IDs. A known full sync pauses
for a decision about which collection to keep.

### English coach

`ai-toolkit/hooks/language-coach/distribution.yaml` selects the hosts and
their feedback format. ChatGPT Desktop, Antigravity Desktop, and DeepSeek
Harness include the same local `language-feedback` MCP and card. They fall
back to Markdown if the card tool is unavailable. Hermes uses Markdown.
The coach checks the latest user-authored English prose before the requested
task. Chinese prompts, commands, and code-only prompts skip coaching.

Run `chc ai-toolkit distribute --dry-run` to see each package's hooks. Use
`chc ai-toolkit distribute --target <target>` to upgrade one coaching host.
Open a fresh session after installation. In ChatGPT Desktop or the Codex CLI,
review and trust the Toolkit hook using the host's hook controls. Check
Antigravity's **Settings → Customizations → Hooks** if its hook is disabled.

For Hermes, distribution registers a `pre_llm_call` shell hook that runs from
the installed Toolkit. Run `hermes hooks list` to inspect the registration.
A foreground `hermes chat` can prompt for consent for that command. For a
gateway profile, grant consent to the specific command in the intended profile
and start a fresh session. [Hermes shell-hook consent](https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks#consent-model)

For DeepSeek Harness Desktop, close the app before running
`chc ai-toolkit distribute --target deepseek-harness`, then reopen it and
start a fresh session. The Toolkit package brings its generic MCP Apps
renderer and retains the existing Anki binding. If the previous
`@dsh-local/coach-card` is installed, disable it in the profile for the
acceptance session so that only one coach runs. Verify that English produces
one card and a normal answer and that Chinese and code-only prompts stay
quiet. Keep the old package and its saved feedback in
`$DSH_HOME/english-coach/sessions.json` until acceptance is complete.
Re-enable it and restore the previous Toolkit release for rollback.

To pause coaching, disable the Toolkit hook
through the host controls or remove its `pre_llm_call` entry in Hermes.
Redistributing a previous Toolkit release restores its package. When rolling
back to an installer that predates Hermes hook registration, also remove the
Toolkit hook entry in the Hermes profile.

### Obsidian MCP

Enable the HTTP server in Local REST API with MCP. CHC defaults to
`http://127.0.0.1:27123/mcp/`.

```shell
chc config set mcp.obsidian.local.apiKey
chc ai-toolkit distribute
```

Authentication is scoped to the MCP URL. Distribution injects the endpoint
and bearer authentication into local Toolkit plugins so each host connects
directly to Obsidian. See the [Cthu AI Toolkit setup guide](../../ai-toolkit/README.md)
for connection settings and the Vault's `state/` directory.

## Local Development

For local development, install the checkout once and keep the built CLI
updated:

```bash
scripts/install-chc.sh
pnpm --filter @cthutool/cli dev
```

```powershell
.\scripts\install-chc.ps1
pnpm --filter @cthutool/cli dev
```

Then run commands through the global executable:

```bash
chc ai-toolkit status
```

The `dev` script watches the TypeScript source and rebuilds
`apps/cli/dist/index.js`. The installed `chc` command runs that built
JavaScript with Node, matching the production runtime while still picking up
local changes after each rebuild.

To restore the global command to the managed checkout after local development:

```bash
CHC_INSTALL_MODE=remote scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE
```

For release changes to CLI source, refresh and commit the runtime bundle in the
same change. The root pre-commit hook automatically runs this refresh and
stages `apps/cli/dist/index.js` when staged CLI bundle inputs change, but the
commands remain useful for explicit verification:

```bash
pnpm --filter @cthutool/cli build
pnpm run check:cli-dist
```

## Shared CLI Contract

For global installation, the installed `chc` command runs the committed
`apps/cli/dist/index.js` JavaScript bundle with Node.

Run focused CLI tests and type checks from the repository root:

```bash
pnpm --filter @cthutool/cli test
pnpm --filter @cthutool/cli typecheck
```

## Command Authoring Checklist

- Derive `CliContext` at the command boundary.
- Check `context.interactive` before calling prompt APIs.
- Make required inputs expressible as flags or positional arguments.
- Return `CliCommandError` values for expected command failures.
- In `--json` mode, write exactly one JSON value to stdout.
- Keep warnings and diagnostics on stderr.
- Add focused tests for non-interactive missing input and JSON output.

### Dotfiles

`chc dotfiles init` binds a machine to an already published host. `env setup/doctor` manages the software environment. `config add/diff/apply` reviews and applies home files. `notion auth/diff/pull` reads `NOTION_TOKEN` from the environment for direct API access, and `notion validate` checks the local snapshot offline. Setup, home apply and `mise install` are separate explicit steps. See [the dotfiles guide](../../docs/dotfiles/README.md) for standalone SSH bootstrap, existing-source migration and first Notion alignment.

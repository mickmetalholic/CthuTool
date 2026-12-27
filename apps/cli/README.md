# @cthutool/cli

Package-local development reference for the `chc` command-line tool.

User-facing install, update, uninstall, command, completion, bundled-script, and
Codex config documentation lives in the docs site:

- `apps/docs/src/content/docs/client/cli.md`
- `apps/docs/src/content/docs/reference/cli.md`
- `apps/docs/src/content/docs/modules/cli.md`

## Installation Contract

Target machines only need `git`, Node.js 26.x (26.4 or later), and `npm` for the GitHub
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
`~/.cthutool/bin/chc.cmd` launcher that selects Node 26 from `PATH`, with the
install-time Node as a fallback. This keeps `source use` on the same package
link after a Node 26 upgrade. The installer adds the launcher to the user PATH;
open a new terminal if needed. The Bash installer uses the npm global prefix.
After upgrading from Node 24 to Node 26, rerun the installer for your existing
checkout or installation mode to refresh the global command.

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
chc config get chc.source
chc update --check
chc update
chc update --ref v0.1.0
```

Use `chc --version` or `chc --version --json` for the lightweight CLI version-only check.
CHC and Cthu AI Toolkit have independent release versions. `chc config get chc.source`
includes that version, automatically detects whether the running command is
linked to a local checkout or the default remote managed checkout, and reports
that source as `mode: local` or `mode: remote`. Human output groups source and
installation details with TTY-aware color and plain-text fallback. Local mode
also shows the checked-out commit's absolute committer time and bounded subject;
`--json` exposes them in `result.installationStatus` as optional `commitTime` and `commitMessage` fields. Use the legacy `chc status --install-dir <path>` to inspect a different checkout explicitly.

`chc update --check` resolves the selected remote ref and reports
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
chc update --quiet
chc update --verbose
chc update --json
chc update --check --json
```

`--verbose` writes bounded Git and npm diagnostics to stderr. JSON mode keeps
one result value on stdout with stable status, commit identities, phases, and
bounded change or failure metadata. Update checks only run when requested; the
CLI does not install a periodic or shell-startup background checker.

## Source Switching

List and switch the checkout that supplies the global `chc` runtime bundle:

```bash
chc config get chc.source
chc config set chc.source local
chc config set chc.source .
chc config set chc.source worktree:<id>
chc config set chc.source remote
chc update
chc config set chc.source /path/to/CthuTool
```

`mode` remains `local` or `remote` for compatibility. Source output additionally
reports `sourceKind: main`, `worktree`, or `managed`; `chc config get chc.source` combines
installation diagnostics with available source selectors from
`git worktree list --porcelain`. The legacy `chc source status` accepts `--install-dir`, `--repo`, or `--ref` for explicit diagnostics. `source list` remains a hidden
compatibility alias for inventory-only output.

`chc config set chc.source .`, `chc config set chc.source <path>`, and `chc config set chc.source worktree:<id>` automatically
remember the owning main checkout after a successful selection, including when
the selected source is already active. Switching to `remote` preserves that
local anchor so `chc config set chc.source local` can return to it from any directory. Failed
switches keep the previous record; `chc config get chc.source` is read-only.
No separate registration command is needed.

Switching to a main checkout or worktree validates `package.json` and
`apps/cli/dist/index.js`, then runs `npm install -g --ignore-scripts` for the
selected path. It deliberately does not fetch, pull, checkout, stash, reset, or
build, and an explicitly selected dirty worktree is allowed. Refresh the bundle
with `pnpm --filter @cthutool/cli dev` before testing source changes.

`chc config set chc.source remote` automatically installs the managed checkout through the
safe managed flow when its path is absent. An existing valid checkout is only
relinked and is updated separately with `chc update`; an existing invalid
path is not overwritten, so repair or move it before retrying. Switch to `local`
or `remote` before deleting an active worktree. If the worktree is already gone
and `chc` cannot start, recover with the public Bash or PowerShell remote
installer from the Installation Contract section.

The older `chc source`, `chc completion`, `chc status`, and nested `chc config source`,
`chc config completion`, and `chc config menu` forms remain callable for compatibility.
Use `chc config get/set` for settings and `chc update` for updates.

## Shell Completion

The installer enables persistent zsh completion automatically when the user's
login shell is zsh. The PowerShell installer enables persistent PowerShell
completion automatically. Skip automatic setup by setting
`CHC_INSTALL_COMPLETION=none` before running either installer.

Manage completion explicitly when needed. CHC exposes the PowerShell setting
on Windows and the zsh setting on other platforms, including macOS and Linux.

```bash
chc config list completion
chc config set completion.zsh true
chc config get completion.zsh
chc config set completion.zsh false
source <(chc completion zsh)
```

```powershell
chc config set completion.powershell true
chc config get completion.powershell
chc config set completion.powershell false
chc completion powershell | Out-String | Invoke-Expression
```

The global or locally linked `chc` command must be available before loading
either completion adapter. Managed profile blocks retain the compatible
`chc completion <shell>` loader so they work with older checkouts. `chc config get completion.<shell>` reads the managed profile state, and `chc config set completion.<shell> true|false` changes it.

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

## Doctor

```text
chc doctor
chc doctor --details
chc doctor --offline
chc doctor --json
```

Doctor reports CHC installation health, update availability, configuration,
Anki/Obsidian/Logseq/Notion connections, Toolkit plugins, Dotfiles and completion.
Configuration follows the groups in `chc config`. Each setting shows its name,
full key and status, including unset API keys. Credential values stay private.
Connections reports the actual probes for each endpoint.
In a supported interactive terminal, Doctor opens a dashboard with selectable
check groups, individual results, diagnostic evidence, and suggested actions.
Click a group or check to inspect it, scroll for details, and press Esc to exit
after checks finish. Use `--no-interactive` for the static terminal summary.
Use Up/Down in the focused list and Left/Right or Tab to switch between groups
and check results.
Updates and warnings include actionable guidance; failures produce exit code
1, while warnings and available updates alone produce exit code 0. Offline
mode skips network connection probes, remote update planning and planned software
health checks that might use the network. It still inspects local settings,
plugin inventories, the bound device’s live Dev Tools and prerequisites.
Offline mode uses an already available TUI runtime or the static summary.

In **Connections**, a successful service check requires a working read.
Run `chc doctor --details --no-interactive` or select a connection in the
dashboard to see the verified operation, available tools and failure stage.
JSON includes `tools` for discovered names and `verified` for the successful
read. Tool discovery does not verify permission to execute every operation.

| Connection | Diagnostic evidence |
| --- | --- |
| Local Anki | The bundled stdio bridge lists its tools. AnkiConnect identifies the collection and lists decks for that session. |
| Remote Anki | Doctor lists enabled MCP tools and verifies collection access with `get_deck_names`. |
| Obsidian | Each configured endpoint lists the vault root and advertises the read and search tools used by the skill. |
| Logseq | Each graph gets separate Local and Remote MCP rows. CHC lists local Markdown files and performs an authenticated remote read whenever the graph has a key. |
| Notion | CHC verifies the API token with `GET /v1/users/me`. Use `chc dotfiles diff --only tools` to check device access. Use `chc ai-toolkit status` to inspect the local Notion MCP configuration. |
| Local display panels | Doctor starts the bundled servers, checks the declared tool and reads the UI resource over stdio. |

Online, a failed endpoint is a warning if the other route works. When neither
route works, Doctor reports errors and exits with code 1. Each Logseq graph
is evaluated separately. An invalid or ambiguous Logseq directory blocks
distribution even if the independent remote probe succeeds. The remote route
is used only when explicitly selected or when no default directory exists.
A missing key includes a setup command. Doctor checks
Anki connectivity independently of sync state.

Use `--offline` to skip network probes. Local Logseq listings still run unless
`localPath` is explicitly set to `remote`. Skips identify disabled or
inapplicable checks. Agent OAuth, unverifiable publication receipts and
unbound software plans are warnings during online checks.

Doctor discards listing contents and private error text. It never synchronizes
Anki or uses a write tool. Offline mode still checks local Markdown graphs.
Configuration rows report saved or default settings. Toolkit rows report local
versions and activation evidence. Web publication receipts cannot verify live
account state. Host-specific tool execution requires a check inside that host.


## User configuration

Run `chc config list` for a table of supported settings, their effective values, and
where those values come from. The table includes unset settings and shows how
to configure them. It reads the active CLI source, shell profiles, Dotfiles binding, and MCP settings from their authoritative owners.

```text
chc config
chc config list
chc config list mcp
chc config get mcp.anki.remote.url
chc config list --json
```

Open `chc config` in an interactive terminal to browse settings by category,
inspect effective values and their sources, and edit writable settings. Click
Edit or press Enter to change the selected item. All configuration editors,
including masked credentials, Notion device selection and CHC source switching,
operate within the dashboard using the same validation as direct commands.
Esc cancels an editor or exits the dashboard. A source switch updates the global
CLI and refreshes the same dashboard using the selected checkout, even when
that checkout predates the configuration dashboard.
Use Up/Down to navigate the focused list, Right or Enter to enter the settings
list, and Left or Tab to return to the categories.

The Notion category contains the read-only `notion.token` entry, which checks whether `NOTION_TOKEN` is available in
the environment. It reports credential presence without printing the token.

Use `chc config set <key> [value]` for every writable setting. Omit the
value in a terminal to choose a supported option or enter a value. Text prompts show the current value as a placeholder and accept it when submitted empty. For example:

```shell
chc config set dotfiles.device <notion-page-id>
chc config unset dotfiles.device
chc config set mcp.anki.local.url <url>
chc config set mcp.anki.remote.url <url>
chc config set mcp.obsidian.local.apiKey
```

Dotfiles follows the active `chc.source`. Run `chc config set dotfiles.device` to choose another compatible device. Enter Obsidian API keys in the masked prompt or with `--stdin`.
Use `chc config get chc.source` and `chc config set chc.source <selector>` to manage the CLI source.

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
The interactive distribution dashboard displays live per-target progress,
outcomes and pending actions. Click an Agent to inspect its result and press
Esc to exit after distribution finishes. With `--no-interactive`, distribution
prints the static summary, grouping targets with no selected content. Use
`distribute --details` for artifact and destination paths, or combine it with
`--dry-run` to see the packaged file list. Retry one target by naming it explicitly.
In an interactive terminal, `chc ai-toolkit status` opens a dashboard. Click an
Agent and the Skills, MCP, Hooks, or Status tab to inspect its contents.
Scroll with the mouse wheel or Page Up/Down, navigate with the arrow keys
and Tab, or press Esc to return to the shell. Claude Work and Code show
their respective MCP selections when they differ. The Status tab shows the
last recorded distribution, its saved skill, MCP and hook names and pending
actions. Older records with missing inventories are marked unavailable. The
Skills, MCP and Hooks tabs preview the current source and this machine's
configuration. The Skills tab lists direct skill and MCP dependencies. The
Skills and MCP tabs show skipped components and their reasons separately.
Missing or cyclic skill dependencies block the affected target. A blocked plan is
reported separately for its target. The MCP and Status tabs inspect the local
Notion OAuth configuration in Hermes and Claude Work. `Configured (OAuth)`
means the local binding matches the Toolkit declaration. Sign-in and workspace
access are verified in the agent. `Agent-managed` means the host supplies its
own Notion connection, including Claude Code. JSON keeps saved results in
`result` and reports the current release under `currentPlan`. Each entry in
`currentPlan.targets` contains its skills with `dependencies`, MCP and hook names,
and `skipped` items with reasons, or a planning error.
Use `--details` to include saved artifact and destination paths.

The OpenTUI runtime is fetched with npm on the first interactive use when
it is absent from the checkout, then cached by version in
`~/.cthutool/runtime/opentui/`. Interactive dashboards use the terminal's
default background and ANSI foreground palette, preserving its configured theme
and transparency. With `--no-interactive`, redirected output,
or an unavailable terminal UI, status prints the terminal cards and does not
require the interactive runtime. Doctor and distribution also use their static
output in these modes. Config reports when it cannot open the dashboard and
direct config commands remain available. The `--json` output remains scriptable.

The current release includes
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
  each surface. Work uses the system organization plugin directory on Windows
  (`C:\Program Files\Claude\org-plugins`) and macOS
  (`/Library/Application Support/Claude/org-plugins`). Interactive distribution
  requests system administrator approval only when Work deployment requires it,
  while the dashboard stays in the current terminal. Unattended distribution
  requires sufficient permissions in advance.
  If approval is declined, Work reports a failure and the remaining installs
  continue. The CLI reports pending sync after deployment.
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

The `anki` skill prefers the local AnkiConnect v1 collection at
`http://127.0.0.1:8765/api/v1`, configurable with
`mcp.anki.local.url`. The remote MCP defaults to
`https://anki.shadowsnexus.com/mcp`; override it with
`mcp.anki.remote.url` in `~/.cthutool/config.json`.

```text
chc config set mcp.anki.remote.url <Anki-MCP-HTTPS-URL>
chc ai-toolkit distribute --dry-run
chc ai-toolkit distribute
```

Both connections are distributed using their default or saved addresses.
ChatGPT Desktop and Antigravity put the remote address in local plugin
configuration. Hermes, Claude Desktop 3P, and DeepSeek Harness use a bundled
stdio adapter that reads the current user's saved address at runtime, so
`node` must be on the host's PATH. When remote OAuth is required, the adapter
uses `mcp-remote` through npm for browser-based authorization; the other two
hosts use native OAuth. All five expose the same allowlist.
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
The feedback hook runs on explicit English correction requests, such as
`Please correct my English: I has a question.` or `帮我检查这句英文：I has a question.`.
Ordinary English messages, code reviews, translations and quoted commands skip
the hook. Starting a coach session requires its own explicit skill invocation.
Once started, a session accepts natural-language replies.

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
acceptance session so that only one coach runs. Verify that a request to correct English produces
one card and a normal answer. An ordinary English task should stay quiet. Keep the old package and its saved feedback in
`$DSH_HOME/english-coach/sessions.json` until acceptance is complete.
Re-enable it and restore the previous Toolkit release for rollback.

To pause coaching, disable the Toolkit hook
through the host controls or remove its `pre_llm_call` entry in Hermes.
Redistributing a previous Toolkit release restores its package. When rolling
back to an installer that predates Hermes hook registration, also remove the
Toolkit hook entry in the Hermes profile.

### Logseq MCP

Run `chc logseq status` to see the effective paths for Reading and Tech Learning.
Unset paths appear in gray in `chc config` and as placeholders in the editor.
On Windows CHC checks the OneDriveConsumer
and OneDrive environment variables and `~/OneDrive`. On macOS it checks
`~/Library/CloudStorage/OneDrive-Personal` and `~/OneDrive`. Under those roots
it looks for `应用/logseq/<graph>` or `Apps/logseq/<graph>`, where the graph is
`reading` or `tech-learning`. Both `pages` and `journals` must be directories.
An ambiguous match or an invalid explicit directory stops distribution.

```powershell
chc logseq status
chc config set mcp.logseq.reading.localPath "$env:OneDrive\应用\logseq\reading"
chc config set mcp.logseq.techLearning.localPath remote
chc config unset mcp.logseq.techLearning.localPath
```

An absolute graph directory selects local Markdown. Use `remote` to force HTTPS.
Reset restores the platform default. A missing default graph uses
its remote endpoint if a credential is configured. Distribution packages one
stdio server per local graph and pins the resolved directory. Redistribute on
each computer after a route change and reload the client. Each graph has one
connection per distribution. A failed operation never switches between local
files and HTTPS. Keep generated packages private.

For a standalone MCP client use `chc logseq mcp --graph reading` or
`chc logseq mcp --graph tech-learning`. These commands and `logseq call`
require a local graph. To call a local tool directly, pipe JSON on stdin.

```shell
echo '{"path":"pages/Example.md"}' | chc logseq call --graph reading --tool read_note
chc logseq call --graph tech-learning --tool list_learning_topics
```

Use `$logseq-tech-learning-learn` to explicitly open the learning coach.
It requires the Tech Learning connection. The local read-only inventory
reports page status, the next Outline block, duplicate status properties and
unreadable pages. It scans eligible Markdown pages without the literal search
limit and may download OneDrive files. Remote connections use the tools
advertised by the selected server. Check partial results before resuming.
For deferred topics, positive `todo` or `done` counts indicate prior task
markers. An unmarked outline can also have a suggested next block.

Local `search_graph` returns `hits` (up to 50 matching lines), `unreadable`,
`truncated` and `next_cursor`. Pass the cursor as `cursor` with the same query
until the final page. Restart if the continuation file changed. Results exclude
unreadable files on each page. Duplicate block UUIDs on a page require manual
disambiguation. UUIDs and bullets in fenced examples are ignored for lookup.

The local server reads UTF-8 Markdown up to 1 MiB, finds pages by filename
and blocks by stored UUID, searches literal text, and supports journal appends.
It does not run Plumber indexing or background jobs. Read before writing.
Edits, deletes and restores default to preview and require the exact version
and `dry_run: false` to commit. Backups live in `~/.cthutool/logseq-backups`.
Use `read_note` on the missing path to get deletion IDs for `restore_note`.
Local saves do not verify OneDrive sync. Avoid concurrent edits and keep
the graphs available offline to avoid downloads during full-text search.

For remote graphs, paste each token at its own masked prompt.

```shell
chc config list mcp.logseq
chc config set mcp.logseq.reading.apiKey
chc config set mcp.logseq.techLearning.apiKey
chc doctor
chc ai-toolkit distribute
```

For automation, use `--stdin` on the key command. CHC verifies MCP initialization
and lists the available tools before saving each key in the system credential
store. These checks do not invoke graph tools. To use a custom endpoint, set
`mcp.logseq.reading.url` or `mcp.logseq.techLearning.url` before saving the
key. Each key belongs to one graph and URL. To remove a graph completely,
set its localPath to `remote`, unset the key for that URL and
redistribute to remove that connection from managed installations.

Local plugin configurations can contain bearer headers. Keep generated
artifacts private. Hermes uses separate profile environment variables.

### Obsidian MCP

To install the repository's Obsidian Enhancer plugin into a Vault:

```powershell
chc config set obsidian.vaultPath "D:\Vault"
chc obsidian install
chc obsidian status
```

The installer preserves `data.json`. Enable the plugin in Obsidian's Community
plugins settings after installation. Repeating the install updates the plugin.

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

The remote MCP endpoint defaults to
`https://obsidian-mcp.shadowsnexus.com/mcp/`. Run
`chc config set mcp.obsidian.remote.apiKey` to enable it, or set
`mcp.obsidian.remote.url` to override the HTTPS address. Run
`chc ai-toolkit distribute` to install the configured connections. Either API key
enables the Obsidian workflows. Without a key the Toolkit skips both endpoints,
the Obsidian skill and five coaches. Other configured workflows remain available.
The skill prefers local and falls back to remote before starting work. Use
`chc doctor` to check authentication and connectivity.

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

Run `chc dotfiles` to confirm a Notion device, inspect its live Dev Tools alongside Git-managed home files, select changes and confirm. In Config, press Space to select files, ←/→ to choose an action, M to edit a temporary draft in VS Code or Cursor, T to choose local, repository or both, D for split or unified diff and A to review before applying. `chc dotfiles diff` previews the plan. `chc dotfiles apply --yes` runs the default selection, and `chc dotfiles add <path...>` imports explicit files. Use `--only config` on diff/apply for offline reviews and `--only tools` for software. See [the dotfiles guide](../../docs/dotfiles/README.md).

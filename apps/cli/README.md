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
chc source status
chc source update --check
chc source update
chc source update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc source status`
includes that version, automatically detects whether the running command is
linked to a local checkout or the default remote managed checkout, and reports
that source as `mode: local` or `mode: remote`. Human output groups source and
installation details with TTY-aware color and plain-text fallback. Local mode
also shows the checked-out commit's absolute committer time and bounded subject;
`--json` exposes them as optional `commitTime` and `commitMessage` fields. Use
`--install-dir` only to inspect a different checkout explicitly.

`chc source update --check` resolves the selected remote ref and reports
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
chc source update --quiet
chc source update --verbose
chc source update --json
chc source update --check --json
```

`--verbose` writes bounded Git and npm diagnostics to stderr. JSON mode keeps
one result value on stdout with stable status, commit identities, phases, and
bounded change or failure metadata. Update checks only run when requested; the
CLI does not install a periodic or shell-startup background checker.

## Source Switching

List and switch the checkout that supplies the global `chc` runtime bundle:

```bash
chc source status
chc source use local
chc source use .
chc source use worktree:<id>
chc source use remote
chc source update
chc source use /path/to/CthuTool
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

`chc source use remote` automatically installs the managed checkout through the
safe managed flow when its path is absent. An existing valid checkout is only
relinked and is updated separately with `chc source update`; an existing invalid
path is not overwritten, so repair or move it before retrying. Switch to `local`
or `remote` before deleting an active worktree. If the worktree is already gone
and `chc` cannot start, recover with the public Bash or PowerShell remote
installer from the Installation Contract section.

The older `chc status` and `chc update` forms remain accepted as undiscoverable
compatibility aliases during migration. They preserve their existing flags and
JSON `command` values; new usage should prefer `chc source status` and `chc
source update`.

## Shell Completion

The installer enables persistent zsh completion automatically when the user's
login shell is zsh. The PowerShell installer enables persistent PowerShell
completion automatically. Skip automatic setup by setting
`CHC_INSTALL_COMPLETION=none` before running either installer.

Manage completion explicitly when needed:

```bash
chc completion
chc completion enable zsh
chc completion status zsh
chc completion disable zsh
source <(chc completion zsh)
```

```powershell
chc completion enable powershell
chc completion status powershell
chc completion disable powershell
chc completion powershell | Out-String | Invoke-Expression
```

The global or locally linked `chc` command must be available before loading
either completion adapter. Bare `chc completion` prints the registered
`powershell`, `zsh`, `enable`, `disable`, and `status` child commands without
changing a shell profile.

## Local Agent Lifecycle

`chc agent` installs and controls the tray-owned local Agent. This is separate
from `chc source update`: the latter updates this CLI checkout, while
`chc agent update` verifies and activates an Agent runtime release.

```bash
chc agent install
chc agent settings
chc agent autostart enable
chc agent start
chc agent status --json
chc agent logs --follow
chc agent stop
```

`settings` starts the tray when necessary and opens the native first-run or
settings window. Configure the deployment's exact HTTPS Origin there. Open Web
Console in native settings creates a fresh one-time bridge launch to the deployed
Web `/agent` page; the CLI never prints or stores the launch ticket.

Installation and updates resolve the single latest self-use release from
`agent-latest/manifest.json`. HTTPS transport, SHA-256 integrity, compatibility,
safe extraction, and bundle layout are checked before activation. This self-use
flow does not require release signatures, channel pointers, a pinned public key,
or platform signing. `--channel` and remote `--version` selection are rejected.
The deprecated `agent env` entry is hidden from help and completion and reports
guidance to use native settings. Failed update readiness restores the prior
installed version.

Default `chc agent uninstall` stops the tray, removes managed autostart and
binaries, and preserves deployment Origin, browser profiles, and logs.
`--purge` removes those categories too and requires an interactive confirmation
or `--yes` for non-interactive use.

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
to configure them. It reads the Dotfiles binding, Obsidian vault profiles,
Agent settings, and Anki MCP address from their respective owners.

```text
chc config
chc config list mcp
chc config get mcp.anki.url
chc config list --json
```

For settings managed by an existing workflow, use
`chc config dotfiles bind --source <checkout> --host <id>`,
`chc config obsidian setup --vault <path>`, or `chc config agent settings`.
Use `chc config set agent.autostart true` to enable Agent autostart on supported
systems. The original commands still work with the same settings. Use
`chc source status` and `chc source use <selector>` to manage the CLI source.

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
  update. Follow the [package and update contract](../../.agents/skills/chatgpt-plugin-exporter/references/packaging-and-upload.md).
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

If a machine still has CthuCodex, disable its English hook during the cutover
to avoid duplicate feedback. To pause coaching, disable the Toolkit hook
through the host controls or remove its `pre_llm_call` entry in Hermes.
Redistributing a previous Toolkit release restores its package. When rolling
back to an installer that predates Hermes hook registration, also remove the
Toolkit hook entry in the Hermes profile.

## Codex Skills and Plugins

`chc codex` has two operations:

```bash
chc codex skills
chc codex install
```

`chc codex skills` opens an interactive manager for third-party GitHub skills.
Its inventory combines entries from `codex/skills.manifest.json` with locally
installed skills whose pinned-backend metadata provides a supported GitHub
repository and selector. Use Space to select state-valid actions, review the
explicit plan, and confirm before anything changes.

A GitHub skill that exists only locally appears as `local_only`; Track records
its reviewed repository, selector, and branch or pinned ref in the version 2
manifest without reinstalling the skill or copying its directory. Add accepts
GitHub shorthand (`owner/repo`), full GitHub repository URLs, and direct
GitHub tree URLs. Local paths, GitLab URLs, and arbitrary Git URLs are rejected;
use `$codex-skill-promoter` for a locally authored or Hermes-absorbed skill.
Self-authored, manually copied, well-known, plugin-provided, system,
non-GitHub, and provenance-incomplete local skills remain ignored. `--json`
emits the same eligible inventory without writing, and a non-interactive bare
invocation fails instead of choosing actions automatically.

Skill discovery and local operations use the pinned
`npx --yes skills@1.5.19` backend at Codex user scope. Updates are offered only
for branch-tracked entries; pinned refs remain fixed until the manifest changes.

The project-owned `$codex-skill-promoter` Skill lives under
`.agents/skills/codex-skill-promoter` and is discovered from a CthuTool
checkout. It is not bundled with CthuCodex or installed by
`chc codex install`. It scans eligible local Codex and Evolution-created
Hermes Skills read-only, regardless of the caller's Git state. One candidate
table shows source, provenance, files, compatibility, plugin target/collision
choice, and exact original-removal paths; every row defaults to Skip.
A confirmed selection creates an isolated task branch and scoped OpenSpec
change, promotes selected Skills into `codex/plugins/cthu-codex/skills`,
verifies both Codex and Hermes entry points, retires unchanged originals,
archives the change, and opens a PR. If verification fails, originals remain
active and archive/PR do not proceed. The workflow does not write
`codex/skills.manifest.json` or mirror Hermes directories. Bundled, Hub-managed,
protected, external, organization-managed, opted-out, and unprovenanced Hermes
Skills are excluded.

`chc codex install` is plugin-only. It installs enabled repository plugins from
`codex/plugins.manifest.json` (and discovered repository plugin directories),
registers them in the personal marketplace, enables them in Codex, normalizes
plugin metadata, and synchronizes the personal plugin cache. It does not read or
install skills and does not synchronize prompts or rules.

Without a saved source, install automatically uses the repository containing the
running `chc` command, even from a different working directory, without prompting
or saving a fixed path. Use `chc codex install --change-source` to choose a
default. After a successful install, the chosen path is saved in
`~/.cthutool/codex/plugin-source.json` and takes priority on later runs. For a
non-interactive change, use
`chc codex install --change-source --repo-root <path>`. A plain
`--repo-root <path>` overrides the source for one run without changing the
saved default. If the current CLI repository has no plugin source, interactive
install asks for a valid repository. In non-interactive or JSON mode, an
unavailable source produces an actionable error. Human output shows the source, each plugin action,
cache version, and marketplace/config paths; `--json` includes source metadata.
If the plugin cache is busy, exit Codex completely and rerun the install
command; `--json` reports `codex_plugin_cache_busy` with the locked path.

### Obsidian Skills and state

Run setup on each machine that has the Obsidian vault:

```bash
chc obsidian agents setup
# Non-interactive setup needs an explicit vault and confirmation:
chc obsidian agents setup --vault "/path/to/My Notes" --yes --no-interactive
```

Setup asks for the vault path and a visible source (default: `<vault>/Agents`).
The vault's real path identifies its local configuration, so path aliases reuse
one configuration and different vaults stay independent. There is no profile ID
or implicit default. Repeat setup for a vault to keep or change its source.

The source contains `skills/` and `state/`. Setup creates two local links using
Windows directory junctions or macOS/Linux symlinks:

- `<vault>/.agents` → the visible source (default: `<vault>/Agents`).
- `<vault>/.claude/skills` → the source's `skills/`, shared with Claude Code
  local sessions, including the desktop Code tab.

Setup preserves other files in `.claude/`. It does not upload skills to Claude
Chat or Cowork. Setup also creates `<vault>/.codex/config.toml` when it is absent:

```toml
[features]
hooks = false
```

This disables all Codex hooks for chats whose working directory is the vault,
so language practice Skills control their own feedback. Codex Skills and MCP
servers remain available. Existing `config.toml` files are preserved byte for
byte, including any explicit hook settings. Setup previews config creation and
requires the usual confirmation; repeating setup leaves the file unchanged.
Status checks that a regular config file exists, not whether its hook setting
is disabled. Occupied or redirected `.codex` paths require manual reconciliation.

Obsidian Sync excludes hidden directories such as `.codex`. Run setup on each
machine to create this local default; the config does not need to be synced.
In a non-Git vault, start chats from the vault root because chats started
directly in a subdirectory may not inherit the root's Codex configuration.

Obsidian Sync transports the visible source. Setup creates the links and local
Codex config on each machine. CthuTool
stores paths in the local `chc` data directory and performs no synchronization
operations itself.

Status shows a summary and a separate section for each vault, with health,
full paths, both links and their targets/types/status, content checks, and repair
guidance when needed:

```bash
chc obsidian agents status                         # All configured vaults
chc obsidian agents status --vault "/path/to/My Notes"
chc obsidian agents status --json
```

Human output uses restrained colors on supported terminals and remains readable
with `NO_COLOR`, redirected output, long paths, and narrow terminals. Use
`--quiet` to suppress human status. Repair commands on Windows use PowerShell
argument quoting.

JSON status always has one summary and a `vaults` array, including for zero or
one vault. Each entry includes `vaultPath`, `sourcePath`, `agentsPath`,
`claudeSkillsPath`, `codexConfigPath`, `configured`, `healthy`, `paths`, `source`, `link`,
`claudeLink`, and actual local `issues`:

```json
{
  "ok": true,
  "command": "obsidian agents status",
  "result": {
    "summary": { "total": 0, "healthy": 0, "needsAttention": 0 },
    "vaults": []
  }
}
```

A filtered unconfigured vault appears as one entry with `configured: false` and
setup guidance. Exit code 0 means inspection completed; inspect `healthy` or
`summary.needsAttention` to determine local health. Status never repairs links,
writes configuration, or contacts Obsidian. It does not measure remote sync
completion.

Setup does not move, merge, or remove a real `.agents/` directory, even an empty
one. The same protection applies to an occupied `.claude/skills` path. The
`.claude` parent must be absent or a real directory, not a link or file. Relocate
conflicting paths manually, then rerun setup. Existing vaults configured by older
versions need setup once more to add missing Claude skills links and the local
Codex config. Link
repair previews the existing and expected target and changes only the link after
confirmation, preserving the old target.

The local configuration now uses version 3 with vault/source entries. Current
version-2 link configurations remain readable without rewriting them; the next
successful setup saves version 3. Git-era version-1 configuration is unsupported:
back up and move the reported local configuration file aside, then rerun setup
for each vault. Source content is never migrated by this operation. The removed
`--profile` selector reports guidance to use `--vault` instead. Update JSON
consumers to read `result.vaults` and `issues` rather than the old single result.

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
chc codex skills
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

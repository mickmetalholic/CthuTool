---
title: CLI Tool
description: Install, update, and remove the `chc` command-line tool.
---

The CLI is exposed as `chc` and runs on client computers.

## Target Prerequisites

Target machines need:

- `git`
- Node.js 26.x (26.4 or later)
- `npm`
- Windows PowerShell 5.1 or PowerShell 7 when using the Windows installer

Target machines do not need `pnpm` or `bun` for normal install/update. The installer uses the committed `apps/cli/dist/index.js` bundle and globally installs the root package that exposes `chc`.

## Install from GitHub

For personal use from GitHub on macOS or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | bash
chc --help
```

On Windows from PowerShell:

```powershell
irm https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1 | iex
chc --help
```

Raw stdin/expression installer usage selects remote mode. It clones or updates `https://github.com/mickmetalholic/CthuTool.git` into `~/.cthutool/source/CthuTool`, checks out the selected ref, and verifies the committed CLI bundle. On Windows it installs the package under `~/.cthutool/npm` and creates `~/.cthutool/bin/chc.cmd`. The launcher uses a compatible Node 26 from `PATH` and keeps the original Node as a fallback, so a later Node 26 upgrade does not move the CLI installation. The installer adds the launcher directory to the user `PATH`; open a new terminal if `chc` is not found in the current one. On macOS and Linux the installer uses the npm global prefix.

After upgrading from Node 24 to Node 26, rerun the installer for your existing
checkout or installation mode so the global command uses the new runtime.

The Bash installer enables persistent zsh completion when the user's login shell is zsh. The PowerShell installer enables persistent PowerShell completion. Set `CHC_INSTALL_COMPLETION=none` to skip completion setup.

Override source or version:

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | CHC_REF=v0.1.0 bash
CHC_INSTALL_MODE=remote CHC_REF=v0.1.0 scripts/install-chc.sh
CHC_INSTALL_MODE=remote CHC_REPO_URL=https://github.com/mickmetalholic/CthuTool.git CHC_INSTALL_DIR="$HOME/.cthutool/source/CthuTool" scripts/install-chc.sh
CHC_INSTALL_COMPLETION=none scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
$env:CHC_REF = "v0.1.0"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE, Env:CHC_REF
```

## Install from a Local Checkout

Run the installer from a checkout when you want global `chc` to follow that checkout:

```bash
scripts/install-chc.sh
pnpm --filter @cthutool/cli dev
chc --help
```

```powershell
.\scripts\install-chc.ps1
pnpm --filter @cthutool/cli dev
chc --help
```

Local file execution selects local mode by default. It installs from the checkout containing the installer instead of cloning or updating the managed checkout.

To restore global `chc` to the managed remote checkout:

```bash
CHC_INSTALL_MODE=remote scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE
```

`CHC_INSTALL_MODE` accepts `auto`, `local`, or `remote`. In `auto` mode, raw stdin/expression execution selects `remote` and local file execution selects `local`. The Bash installer accepts `auto`, `zsh`, or `none` for `CHC_INSTALL_COMPLETION`. The PowerShell installer also accepts `powershell` and selects it for `auto`.

## Switch CLI Source

Inspect and switch the checkout that provides the global CLI bundle:

```bash
chc config get chc.source
chc config set chc.source local
chc config set chc.source .
chc config set chc.source worktree:<id>
chc config set chc.source remote
chc update
chc config set chc.source /path/to/CthuTool
```

The existing installation `mode` remains `local` or `remote`. Source commands
add `sourceKind: main`, `worktree`, or `managed`. `chc config get chc.source` includes live
worktree selectors from Git. Successful `chc config set chc.source .`, `chc config set chc.source <path>`,
or `chc config set chc.source worktree:<id>` automatically remembers the validated owning main
checkout, including when already active; worktrees are rediscovered instead of
persisted. Switching to `remote` keeps the local anchor for `chc config set chc.source local`.
Failed switches preserve the previous record. `config get` is read-only;
no separate registration step is needed.

Switching a local or worktree source validates the CthuTool root and committed
`apps/cli/dist/index.js`, then relinks the global npm package. It does not fetch,
checkout, pull, merge, stash, reset, clean, or build, and it allows an explicitly
selected dirty worktree. Run `pnpm --filter @cthutool/cli dev` in the selected
checkout when its bundle needs refreshing.

On Windows, the launcher sets the fixed npm prefix before running `chc`, so
`chc config set chc.source` changes `~/.cthutool/npm/node_modules/cthutool` even when the
selected Node 26 version changes.

`chc config set chc.source remote` creates the managed checkout through the safe managed
install flow when its path is absent. An existing valid checkout is only
relinked and remains updateable through `chc update`. An existing invalid
path is not overwritten automatically; repair or move it before retrying.
`chc config get chc.source` combines the candidate inventory and active installation
diagnostics. The legacy `chc source status` accepts explicit installation overrides. `source list` remains an inventory-only compatibility
alias. Switch away before deleting an
active worktree. If its deletion already made `chc` unavailable, rerun the
public Bash or PowerShell remote installer from the previous section.

## Update

```bash
chc --version
chc config get chc.source
chc update --check
chc update
chc update --ref v0.1.0
```

Use `chc --version` or `chc --version --json` for the lightweight CLI version-only check. CHC and Cthu AI Toolkit have independent release versions. `chc config get chc.source` includes the CLI version and detects the source checkout used by the running global command. Its human output groups source identity and installation health with TTY-aware color and a plain-text fallback. It reports `mode: local` for a linked development checkout and `mode: remote` for the default managed checkout, together with that checkout's Git and bundle state. Local status also shows the checked-out commit's absolute committer time and bounded subject; JSON exposes them in `result.installationStatus`. Use `chc status --install-dir <path>` for explicit checkout diagnostics.

For the running managed or local source, `chc update --check` and `chc update` use that checkout's existing origin and preserve its symbolic branch, exact tag, or detached commit unless an override is supplied. Checks do not change checkout files or the global command. A safe update validates the target bundle before checkout, applies the exact planned commit, and shows current-to-target progress. Managed mode skips global reinstallation when already current.

Legacy source, completion, and status commands remain callable for compatibility. Use the configuration keys for settings and `chc update` for updates.

When status reports `mode: local`, default update/check targets the linked Git checkout. A safe update fast-forwards it without changing `~/.cthutool/source/CthuTool` or reinstalling the global command. Unrelated untracked files remain; tracked edits, divergent history, and files Git would overwrite block the update. Local edits to CLI source still require a committed-bundle refresh with `pnpm --filter @cthutool/cli dev`. Run either installer with `CHC_INSTALL_MODE=remote` to restore the global command to managed mode.

Use `--install-dir <path>`, `--repo <url>`, and `--ref <ref>` (or `CHC_INSTALL_DIR`, `CHC_REPO_URL`, and `CHC_REF`) to explicitly select a custom update source. A successful explicit apply relinks global `chc` to the selected directory. Dirty, diverged, or invalid-bundle targets are blocked without automatic stash, reset, clean, or rebase.

Use `--quiet` for errors-only human output, `--verbose` for bounded Git and npm details on stderr, or `--json` for one structured result. Checks only run when explicitly requested; there is no periodic or shell-startup background update checker.

## Discover Commands

```bash
chc config
chc config list
chc config list completion
chc scripts
chc scripts list
chc scripts run convert-to-cbz --input ./samples
```

`chc config` opens an interactive configuration dashboard. `chc doctor` displays a diagnostic dashboard and `chc ai-toolkit distribute` shows live installation progress for each target. Select categories or targets with the mouse or keyboard, scroll to inspect details, and press Esc to exit when the operation is complete. On Windows, interactive distribution requests administrator approval when Claude Work needs it to install into the protected organization plugin directory.

Other command groups display their available operations. `chc scripts` also includes an `AVAILABLE SCRIPTS` catalog. The compatibility forms `chc scripts <id>` and `chc scripts --script <id>` remain supported; `chc scripts run <id>` is the canonical execution form. See [CLI Commands](/reference/cli/) for completion lifecycle and script examples.

## Uninstall

Use the package manager that installed the global command:

```bash
npm uninstall -g cthutool
```

Command reference: [CLI Commands](/reference/cli/).

Source reference: `apps/cli/README.md`.

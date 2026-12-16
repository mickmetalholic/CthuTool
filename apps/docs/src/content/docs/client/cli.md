---
title: CLI Tool
description: Install, update, and remove the `chc` command-line tool.
---

The CLI is exposed as `chc` and runs on client computers.

## Target Prerequisites

Target machines need:

- `git`
- Node.js 24.x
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

Raw stdin/expression installer usage selects remote mode. It clones or updates `https://github.com/mickmetalholic/CthuTool.git` into `~/.cthutool/source/CthuTool`, checks out the selected ref, and verifies the committed CLI bundle. On Windows it installs the package under `~/.cthutool/npm` and creates `~/.cthutool/bin/chc.cmd`. The launcher uses a compatible Node 24 from `PATH` and keeps the original Node as a fallback, so a later Node 24 upgrade does not move the CLI installation. The installer adds the launcher directory to the user `PATH`; open a new terminal if `chc` is not found in the current one. On macOS and Linux the installer uses the npm global prefix.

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
chc source status
chc source use local
chc source use .
chc source use worktree:<id>
chc source use remote
chc source update
chc source use /path/to/CthuTool
```

The existing installation `mode` remains `local` or `remote`. Source commands
add `sourceKind: main`, `worktree`, or `managed`. `source status` includes live
worktree selectors from Git. Successful `source use .`, `source use <path>`,
or `source use worktree:<id>` automatically remembers the validated owning main
checkout, including when already active; worktrees are rediscovered instead of
persisted. Switching to `remote` keeps the local anchor for `source use local`.
Failed switches preserve the previous record. `status` is read-only;
no separate registration step is needed.

Switching a local or worktree source validates the CthuTool root and committed
`apps/cli/dist/index.js`, then relinks the global npm package. It does not fetch,
checkout, pull, merge, stash, reset, clean, or build, and it allows an explicitly
selected dirty worktree. Run `pnpm --filter @cthutool/cli dev` in the selected
checkout when its bundle needs refreshing.

On Windows, the launcher sets the fixed npm prefix before running `chc`, so
`source use` changes `~/.cthutool/npm/node_modules/cthutool` even when the
selected Node 24 version changes.

`chc source use remote` creates the managed checkout through the safe managed
install flow when its path is absent. An existing valid checkout is only
relinked and remains updateable through `chc source update`. An existing invalid
path is not overwritten automatically; repair or move it before retrying.
`source status` combines the candidate inventory and active installation
diagnostics. Explicit `--install-dir`, `--repo`, or `--ref` shows only the
selected installation. `source list` remains an inventory-only compatibility
alias. Switch away before deleting an
active worktree. If its deletion already made `chc` unavailable, rerun the
public Bash or PowerShell remote installer from the previous section.

## Update

```bash
chc --version
chc source status
chc source update --check
chc source update
chc source update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc source status` includes that version and detects the source checkout used by the running global command. Its human output groups source identity and installation health with TTY-aware color and a plain-text fallback. It reports `mode: local` for a linked development checkout and `mode: remote` for the default managed checkout, together with that checkout's Git and bundle state. Local status also shows the checked-out commit's absolute committer time and bounded subject; JSON status exposes them as optional `commitTime` and `commitMessage` fields. Pass `--install-dir <path>` to inspect a different checkout explicitly.

For the running managed or local source, `chc source update --check` and `chc source update` use that checkout's existing origin and preserve its symbolic branch, exact tag, or detached commit unless an override is supplied. Checks do not change checkout files or the global command. A safe update validates the target bundle before checkout, applies the exact planned commit, and shows current-to-target progress. Managed mode skips global reinstallation when already current.

The older `chc status` and `chc update` forms remain accepted as undiscoverable
compatibility aliases; new commands and examples should use the source group.

When status reports `mode: local`, default update/check targets the linked Git checkout. A safe update fast-forwards it without changing `~/.cthutool/source/CthuTool` or reinstalling the global command. Unrelated untracked files remain; tracked edits, divergent history, and files Git would overwrite block the update. Local edits to CLI source still require a committed-bundle refresh with `pnpm --filter @cthutool/cli dev`. Run either installer with `CHC_INSTALL_MODE=remote` to restore the global command to managed mode.

Use `--install-dir <path>`, `--repo <url>`, and `--ref <ref>` (or `CHC_INSTALL_DIR`, `CHC_REPO_URL`, and `CHC_REF`) to explicitly select a custom update source. A successful explicit apply relinks global `chc` to the selected directory. Dirty, diverged, or invalid-bundle targets are blocked without automatic stash, reset, clean, or rebase.

Use `--quiet` for errors-only human output, `--verbose` for bounded Git and npm details on stderr, or `--json` for one structured result. Checks only run when explicitly requested; there is no periodic or shell-startup background update checker.

## Discover Commands

```bash
chc completion
chc scripts
chc scripts list
chc scripts run convert-to-cbz --input ./samples
```

Bare command groups print their registered child operations. `chc scripts` also includes an `AVAILABLE SCRIPTS` catalog. The compatibility forms `chc scripts <id>` and `chc scripts --script <id>` remain supported; `chc scripts run <id>` is the canonical execution form. See [CLI Commands](/reference/cli/) for completion lifecycle and script examples.

## Install the Local Agent

The CLI also owns installation and lifecycle for the lightweight native tray
and local Agent service:

```bash
chc agent install
chc agent env set production
chc agent autostart enable
chc agent start
chc agent settings
```

The settings command opens the deployed Web UI through a fresh local bridge;
there is no bundled settings window or local Web application. Agent releases
and their public environment catalogs are signed. The CLI build must pin the
release public key, and installation fails closed when it is absent or when any
signature, digest, protocol, endpoint, or platform check fails. The Agent
connects with the selected environment id; there is no static Agent secret to
configure.

Use `chc source update` to update the CLI itself and `chc agent update` to update only
the Agent. See [CLI Commands](/reference/cli/#local-agent) for all lifecycle,
environment, autostart, diagnostic, and uninstall operations.

`chc agent doctor` also detects legacy CthuDesktop data. It reports whether the
backend matched exactly one trusted release environment, whether explicit
`chc agent env set <id>` is required, and whether a migration/profile lock is
active. Output is redacted; legacy credentials are never reused or printed.

## Uninstall

Use the package manager that installed the global command:

```bash
npm uninstall -g cthutool
```

Command reference: [CLI Commands](/reference/cli/).

Source reference: `apps/cli/README.md`.

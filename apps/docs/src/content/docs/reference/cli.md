---
title: CLI Commands
description: Current command reference entry points for `chc`.
---

Install `chc` from [CLI Tool](/client/cli/) before using these commands.

## Global

```bash
chc --help
chc --version
chc config get chc.source
chc update --check
chc update
chc update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc config get chc.source` includes that version, reports the detected `local` or `remote` installation mode, and presents source and installation details in a grouped, TTY-aware summary. Local mode includes the checked-out commit's absolute committer time and bounded subject. In `--json` mode they are fields of `result.installationStatus`. `chc status --install-dir <path>` overrides automatic source detection.

Legacy source, completion, and status commands remain callable for compatibility. Use `chc config get/set` for configuration and `chc update` for updates.

## Doctor

```bash
chc doctor
chc doctor --details
chc doctor --offline
chc doctor --json
```

Doctor combines installation and update checks, configuration, Anki/Obsidian/Notion connectivity, Toolkit plugin versions, Dotfiles and completion. It reports warnings, updates, failures and skipped checks with remediation guidance. Offline mode skips network probes and remote update planning. The command does not apply updates or change settings.

## Configuration

```bash
chc config
chc config list
chc config list mcp
chc config get mcp.anki.remote.url
chc config set mcp.anki.local.url <url>
chc config set mcp.anki.remote.url <url>
chc config set dotfiles.device <notion-page-id>
chc config set mcp.obsidian.local.apiKey
```

The configuration table shows effective values and their sources. In a terminal,
the menu lets you change settings, inspect and switch CLI sources, or manage
shell completion. Press Esc to go back or exit from the root menu. Direct
subcommands are available for scripting.
`chc config get notion.token` checks the presence of `NOTION_TOKEN` in the
environment. The entry is read-only and never displays the token itself.

## Source

```bash
chc config get chc.source
chc config set chc.source local
chc config set chc.source .
chc config set chc.source worktree:<id>
chc config set chc.source remote
chc update
chc config set chc.source /path/to/CthuTool
```

`chc config get chc.source` marks the active runtime, reports `main`, `worktree`, and
`managed` source kinds, and includes installation diagnostics. The compatible
installation modes remain `local` and `remote`. The `local` selector means the
registered main checkout;
`remote` means `~/.cthutool/source/CthuTool`; `.` selects the checkout containing
the current directory; worktree ids come from the live Git worktree catalog.
The legacy `chc source status` accepts explicit installation overrides. `source list` remains a hidden inventory-only
compatibility alias.

`chc config set chc.source .`, `chc config set chc.source <path>`, and `chc config set chc.source worktree:<id>` automatically
remember the owning main checkout after a successful selection, including when
the selected source is already active. Switching to `remote` preserves that
local anchor so `chc config set chc.source local` can return to it from any directory. Failed
switches keep the previous record; `chc config get chc.source` is read-only.
No separate registration command is needed.

Local/worktree switches only validate the CthuTool package and committed bundle
before relinking global npm state. They allow dirty worktrees and never mutate
Git or build the bundle. Selecting `remote` automatically creates the managed
checkout through the safe managed install flow when its path is absent. An
existing valid checkout is only relinked and remains updateable through
`chc update`. An existing invalid path is not overwritten automatically;
repair or move it before selecting `remote` again.

Switch away before deleting the active worktree. If the linked worktree is
already gone and `chc` cannot start, recover by rerunning the public Bash or
PowerShell remote installer documented in [CLI Tool](/client/cli/).

## Update

```bash
chc update --check
chc update
chc update --quiet
chc update --verbose
chc update --json
chc update --check --json
```

`--check` reports `install_required`, `update_available`, or `up_to_date`
without cloning, changing checkout files, or invoking global installation. A
clean managed update runs directly without a second confirmation. It shows the
current and target commits, at most five commit highlights, and an omitted
count when more changes exist. If both commits are equal, checkout, bundle
installation verification, and `npm install -g` are skipped.

Dirty or diverged checkouts fail before checkout mutation or global install;
the updater does not stash, reset, clean, or rebase user work. `--quiet`
suppresses nonessential human progress, `--verbose` adds bounded subprocess
details to stderr, and `--json` writes one structured status value to stdout.
The CLI performs no periodic or shell-startup update checks.

## Shared Flags

Commands that support the agent contract accept common flags:

```bash
--json              Print one machine-readable JSON value to stdout
--no-interactive    Disable prompts even when stdin is a TTY
--quiet             Suppress non-essential human status output
```

In JSON mode, stdout is reserved for the JSON response. Human warnings and diagnostics are written to stderr.

## Shell Completion

Run `chc config list completion` to see the current platform's shell profile state. Windows uses `completion.powershell`; other platforms use `completion.zsh`. Set the applicable Boolean key to enable or disable its managed profile block.

```powershell
chc completion powershell
chc config set completion.powershell true
chc config get completion.powershell
chc config set completion.powershell false
```

```zsh
chc config set completion.zsh true
chc config get completion.zsh
chc config set completion.zsh false
source <(chc completion zsh)
```

The Bash installer enables zsh completion automatically when zsh is the user's login shell. The PowerShell installer enables PowerShell completion automatically.

## Bundled Scripts

```bash
chc scripts
chc scripts list
chc scripts list --json
chc scripts run convert-to-cbz --help
chc scripts run convert-to-cbz --input ./samples
```

Bare `chc scripts` prints the public `list` and `run` operations followed by an
`AVAILABLE SCRIPTS` catalog. `chc scripts list` renders the same discovered
catalog; its JSON form returns bounded script ids, titles, and descriptions.
Use `chc scripts run <id>` as the canonical execution form. These compatibility
forms remain supported and route through the same runner:

```bash
chc scripts convert-to-cbz --input ./samples
chc scripts --script convert-to-cbz --input ./samples
chc scripts convert-to-cbz --input ./samples --format jpg --quality 90 --concurrency 4
chc scripts convert-to-cbz --input ./samples --json --no-interactive
```

`convert-to-cbz` scans the input directory recursively, converts `.pdf` and `.epub` files, and writes `.cbz` outputs under `<input>/.output` by default. If `--input` is omitted in non-interactive mode, the command exits non-zero and prints a JSON error when `--json` is set.

Use selected-script `--help` to discover conversion options, defaults, Poppler
requirements, and examples without running a conversion or requiring Poppler.
Positional and `--script` compatibility selectors show the same help. The
legacy `--epubConcurrency` setting is accepted but has no separate scheduling
effect; current PDF and EPUB files share `--concurrency`.

Source reference: `apps/cli/README.md`.

## Dotfiles

`chc dotfiles` opens a review of the device's live Dev Tools and the active CHC repository's home templates. Confirm the matching Notion device on first use. Use `chc config set dotfiles.device` to change it.

```sh
chc dotfiles diff --json
chc dotfiles diff --only config
chc dotfiles apply --only tools --yes
chc dotfiles add ~/.editorconfig
```

Use `--only config` for offline rendering. Upgrades require selection or `--upgrade`. Extra packages are kept. Review local differences before overwriting a file.

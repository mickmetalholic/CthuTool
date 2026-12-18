---
title: CLI Commands
description: Current command reference entry points for `chc`.
---

Install `chc` from [CLI Tool](/client/cli/) before using these commands.

## Global

```bash
chc --help
chc --version
chc config source status
chc config source update --check
chc config source update
chc config source update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc config source status` includes that version, reports the detected `local` or `remote` installation mode, and presents source and installation details in a grouped, TTY-aware summary. Local mode includes the checked-out commit's absolute committer time and bounded subject. In `--json` mode these are optional `commitTime` and `commitMessage` fields. `chc config source status --install-dir <path>` overrides automatic source detection.

The older `chc source`, `chc completion`, `chc status` and `chc update` forms remain undiscoverable
compatibility aliases. They preserve their existing flags and JSON `command`
values while new usage moves under `chc config source`.

## Configuration

```bash
chc config
chc config menu
chc config list mcp
chc config get mcp.anki.url
chc config set mcp.anki.url <url>
chc config set dotfiles.host <id>
chc config set mcp.obsidian.local.apiKey
```

The configuration table shows effective values and their sources. In a terminal,
the menu lets you change settings, inspect and switch CLI sources, or manage
shell completion. Direct subcommands are available for scripting.

## Source

```bash
chc config source status
chc config source use local
chc config source use .
chc config source use worktree:<id>
chc config source use remote
chc config source update
chc config source use /path/to/CthuTool
```

`source status` marks the active runtime, reports `main`, `worktree`, and
`managed` source kinds, and includes installation diagnostics. The compatible
installation modes remain `local` and `remote`. The `local` selector means the
registered main checkout;
`remote` means `~/.cthutool/source/CthuTool`; `.` selects the checkout containing
the current directory; worktree ids come from the live Git worktree catalog.
Explicit `--install-dir`, `--repo`, or `--ref` shows only the selected
installation's diagnostics. `source list` remains a hidden inventory-only
compatibility alias.

`source use .`, `source use <path>`, and `source use worktree:<id>` automatically
remember the owning main checkout after a successful selection, including when
the selected source is already active. Switching to `remote` preserves that
local anchor so `source use local` can return to it from any directory. Failed
switches keep the previous record; `source status` is read-only.
No separate registration command is needed.

Local/worktree switches only validate the CthuTool package and committed bundle
before relinking global npm state. They allow dirty worktrees and never mutate
Git or build the bundle. Selecting `remote` automatically creates the managed
checkout through the safe managed install flow when its path is absent. An
existing valid checkout is only relinked and remains updateable through
`chc config source update`. An existing invalid path is not overwritten automatically;
repair or move it before selecting `remote` again.

Switch away before deleting the active worktree. If the linked worktree is
already gone and `chc` cannot start, recover by rerunning the public Bash or
PowerShell remote installer documented in [CLI Tool](/client/cli/).

## Update

```bash
chc config source update --check
chc config source update
chc config source update --quiet
chc config source update --verbose
chc config source update --json
chc config source update --check --json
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

Run `chc config completion` to show the registered `powershell`, `zsh`, `enable`,
`disable`, and `status` operations without changing a profile.

```powershell
chc config completion powershell
chc config completion enable powershell
chc config completion status powershell
chc config completion disable powershell
```

```zsh
chc config completion enable zsh
chc config completion status zsh
chc config completion disable zsh
source <(chc config completion zsh)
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

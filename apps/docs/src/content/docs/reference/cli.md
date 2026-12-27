---
title: CLI Commands
description: Current command reference entry points for `chc`.
---

Install `chc` from [CLI Tool](/client/cli/) before using these commands.

## Global

```bash
chc --help
chc --version
chc source status
chc source list
chc source update --check
chc source update
chc source update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc source status` includes that version, reports the detected `local` or `remote` installation mode, and presents source and installation details in a grouped, TTY-aware summary. Local mode includes the checked-out commit's absolute committer time and bounded subject. In `--json` mode these are optional `commitTime` and `commitMessage` fields. `chc source status --install-dir <path>` overrides automatic source detection.

The older `chc status` and `chc update` forms remain undiscoverable
compatibility aliases. They preserve their existing flags and JSON `command`
values while new usage moves under `chc source`.

## Source

```bash
chc source list
chc source status
chc source use local
chc source use .
chc source use worktree:<id>
chc source use remote
chc source update
chc source use /path/to/CthuTool
```

`source list` marks the active runtime and reports `main`, `worktree`, and
`managed` source kinds while retaining the compatible `local` and `remote`
installation modes. The `local` selector means the registered main checkout;
`remote` means `~/.cthutool/source/CthuTool`; `.` selects the checkout containing
the current directory; worktree ids come from the live Git worktree catalog.
`source status` is intentionally separate: it provides detailed diagnostics for
the active or explicitly selected installation instead of another candidate
inventory.

`source use .`, `source use <path>`, and `source use worktree:<id>` automatically
remember the owning main checkout after a successful selection, including when
the selected source is already active. Switching to `remote` preserves that
local anchor so `source use local` can return to it from any directory. Failed
switches keep the previous record; `source list` and `source status` are read-only.
No separate registration command is needed.

Local/worktree switches only validate the CthuTool package and committed bundle
before relinking global npm state. They allow dirty worktrees and never mutate
Git or build the bundle. Selecting `remote` automatically creates the managed
checkout through the safe managed install flow when its path is absent. An
existing valid checkout is only relinked and remains updateable through
`chc source update`. An existing invalid path is not overwritten automatically;
repair or move it before selecting `remote` again.

Switch away before deleting the active worktree. If the linked worktree is
already gone and `chc` cannot start, recover by rerunning the public Bash or
PowerShell remote installer documented in [CLI Tool](/client/cli/).

## Update

```bash
chc source update --check
chc source update
chc source update --quiet
chc source update --verbose
chc source update --json
chc source update --check --json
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

## Local Agent

Bare `chc agent` shows the statically registered command tree:

```bash
chc agent install
chc agent update
chc agent start
chc agent stop
chc agent restart
chc agent status [--json]
chc agent settings
chc agent logs [--lines 200] [--follow]
chc agent doctor [--json]
chc agent uninstall [--purge --yes]
```

Autostart operations are a nested public group:

```bash
chc agent autostart enable|disable|status
```

`chc agent install` and `chc agent update` resolve the single unsigned self-use
latest release from `agent-latest/manifest.json`. There is no `--channel` or
remote `--version` selector; local rollback restores a previous installed
version. The release protects HTTPS transport and SHA-256 integrity only and is
not an authenticated public distribution channel. OS Gatekeeper/SmartScreen
warnings may appear because platform signing is intentionally not used.

Self-use uses one fixed environment derived from the exact HTTPS Origin saved
by native Agent Settings. There is no release catalog or `agent env` selection
flow. The Agent sends the fixed `self-use` environment id over the private
network and does not use a static Agent Secret. Cloudflare protects external
Web or operator Backend HTTP access, not the private Agent WebSocket path.

`settings` auto-starts the tray and opens the native first-run/settings window.
`logs` reads the Agent-owned redacted JSON-lines source. `--follow` is a human
streaming mode and cannot be combined with `--json`.

`doctor` includes the legacy CthuDesktop migration state. Ambiguous legacy data
requires choosing the single Origin in native Agent Settings; an active profile
lock requires stopping the tray/Agent before retry. The report may provide an
exact next command but never includes legacy credentials or bridge tickets.

`chc agent uninstall` preserves the Origin, browser profiles, and logs.
`--purge` additionally removes those categories and requires an
interactive confirmation, or `--yes` when prompts are disabled. The command
never removes data when purge confirmation is absent.

`chc source update` and `chc agent update` are intentionally unrelated: the first
updates the CLI source/install, while the second stages the latest self-use
Agent release, checks readiness, and automatically restores the prior active
version when the new version cannot start.

## Shell Completion

Run `chc completion` to show the registered `powershell`, `zsh`, `enable`,
`disable`, and `status` operations without changing a profile.

```powershell
chc completion powershell
chc completion enable powershell
chc completion status powershell
chc completion disable powershell
```

```zsh
chc completion enable zsh
chc completion status zsh
chc completion disable zsh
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

## Codex Skills and Plugins

```bash
chc codex skills
chc codex skills --json
chc codex install
```

`chc codex skills` interactively reconciles third-party GitHub skills declared
in the version 2 `codex/skills.manifest.json` with eligible local
installations. The table includes a local installation only when the pinned
`skills` backend can provide supported GitHub repository and selector metadata.
Such an entry is shown as `local_only`; selecting Track records a reviewed
branch or pinned ref in the manifest without reinstalling the skill or copying
its directory.

Use Add when the skill is not installed locally. It accepts `owner/repo`, a
full GitHub repository URL, or a direct GitHub tree URL. Local paths, GitLab,
and arbitrary Git URLs are rejected; use `$codex-skill-promoter` for a locally
authored or Hermes-absorbed skill. Space cycles through the actions valid for a
row, Enter previews the resulting local and manifest changes, and confirmation
defaults to No. Self-authored, manually copied, well-known, plugin-provided,
system, non-GitHub, and provenance-incomplete local skills are ignored.
`--json` returns the same eligible inventory without writing, and the bare
command fails safely when no interactive terminal is available.

Skill discovery, installation, updates, and removal use the reviewed
`npx --yes skills@1.5.19` Codex user-scope backend. The repository does not vendor
skill directories or infer sources from local installations.

The project-owned `$codex-skill-promoter` Skill lives under
`.agents/skills/codex-skill-promoter` and is discovered from a CthuTool
checkout. It is not bundled with CthuCodex or installed by
`chc codex install`. It scans eligible local Codex and
Hermes Skills read-only, regardless of the caller's Git state. One candidate
table shows source, provenance, files, compatibility, plugin target/collision
choice, and exact original-removal paths; every row defaults to Skip.
For Hermes sources with uncertain origins, confirm the exact local path and
fingerprint before promotion. Managed, protected, external and opted-out
Skills remain excluded.

A confirmed selection authorizes an isolated task branch and one PR.
The promoter copies selected Skills into `codex/plugins/cthu-codex/skills`
and verifies representative invocations in Codex and Hermes before retiring
unchanged originals. If either replacement fails verification, originals
stay active and the run stops. The promoter leaves `codex/skills.manifest.json`
and unrelated Hermes directories untouched.

`chc codex install` installs repository-owned plugins only. It reads
`codex/plugins.manifest.json`, discovers `codex/plugins`, registers and enables
enabled plugins, and synchronizes their cache. It does not manage standalone
skills, prompts, or rules. The retired `codex status`, `export`, and `apply`
subcommands are rejected as unknown commands.

Without a saved source, install uses the repository containing the running `chc`
command from any working directory, without prompting or saving a fixed path.
A source saved at `~/.cthutool/codex/plugin-source.json` takes priority.
`--change-source` prompts for a new default and saves it after successful
installation;
`--change-source --repo-root <path>` changes it non-interactively. Plain
`--repo-root <path>` is a one-run override. If the current CLI repository has no
plugin source, interactive install asks for a valid repository. JSON and
non-interactive runs fail with a repair command if no valid source is available.
The human result names the source and each plugin action/cache version, while JSON includes source
path and provenance.
If cache synchronization reports that a plugin cache path is busy, exit Codex
completely and rerun `chc codex install`.

Source reference: `apps/cli/README.md`.

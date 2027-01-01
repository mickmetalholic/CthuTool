# Dotfiles

Run `chc dotfiles` in a terminal. The header shows the active CHC checkout and branch. Select **Config**, then press Enter or Tab to focus the file list. Click a file or use ↑/↓ to inspect it.

## Software and shared preferences

The combined view follows the device's live **Dev Tools** links for application files. Multiple terminals can be enabled together. Shell startup files follow the host profile. Offline `--only config` checks local commands instead of contacting Notion.

| Tool | Managed files |
| --- | --- |
| Git | `~/.config/git/ignore` and an initial `~/.config/git/config` if missing. Existing Git configuration and credentials stay local. Check any explicit `core.excludesFile` override before adopting the default path. |
| WezTerm | Windows uses `~/.wezterm.lua`. macOS and Linux use `~/.config/wezterm/wezterm.lua`. |
| Windows Terminal | The stable packaged app's settings under LocalState. Shared values include PowerShell appearance, a color scheme and key bindings. |
| VS Code | Default user settings and keyboard shortcuts on Windows, macOS and Linux. Missing extensions from the Git list appear under Tools. CHC leaves additional extensions installed. |

For VS Code and Windows Terminal, [preferences](../../dotfiles/preferences) defines the fields CHC reviews. These files contain only shared values. The three actions below operate on that subset. The local file retains unrelated profiles, comments, SSH hosts and machine paths. **Use local** preserves repository values for absent keys. Change the managed field list in Git directly. Invalid JSONC or ambiguous array entries require local review before that file can sync. The `add` command rejects whole-file imports of these settings.

## Resolve configuration differences

Every existing regular file with a managed counterpart offers the same three choices. Press **Space** to include or skip a file. Unchecked files keep both copies as they are. **← / →** changes the action independently of the checkbox. **A** lists selected changes and their destinations for confirmation.

| Choice | What will change |
| --- | --- |
| Create / Use repo | Render the Git version into the local home directory. CHC backs up existing files before replacing them. |
| Use local | Keep the local file and copy its contents into the active Git checkout after backing up the repository file. Review the change with `git diff`. For `.tmpl` files this replaces the entire shared template, including conditional logic, with the local version. The review shows the repository path. |
| Manual merge | Press **M** to open a comparison in VS Code, VS Code Insiders or Cursor. Edit the local draft on the right using the rendered repository file on the left as a reference. |

Save and close the comparison tab, then choose **Local only**, **Repository only**, or **Local + Repository**. Press **T** to change the destination or **M** to reopen the draft. Check the file with **Space**, press **A** and confirm. CHC checks the preview again and backs up every file it will replace. A failed two-sided write rolls back completed writes unless another process edited them. Drafts last for the current review. Install the editor's command in PATH to enable **M**.

Each preview starts with the file that will change. **Use repo** compares Local → Repository. **Use local** compares Repository → Local, including the raw template when applicable. A two-sided draft shows Local → Draft and Repository → Draft separately. Green shows additions and red shows removals. The view splits at 124 columns. Press **D** to switch between split and unified views, **N/P** to jump between hunks, or **PgUp/PgDn** to scroll. Narrow terminals use unified view.

Links and removals require manual review. Use `chc dotfiles add <file>` from a terminal to open the configured merge tool for a template. **R** refreshes inventory and clears choices after asking whether to discard any pending drafts. **Tab** returns to groups. **Esc** leaves the review without applying.

On **Dev Tools**, Space toggles a tool. **U** checks for supported upgrades. Review selected tools and files together with **A**.

## First run

1. Set `NOTION_TOKEN` in the environment. Share both data sources in [live.json](../../dotfiles/notion/live.json) with the integration.
2. Run `chc dotfiles`. CHC matches your hostname to compatible device names, including a hostname followed by a spaced dash and a description. Confirm the suggested device. Ambiguous matches require explicit selection. Esc cancels the binding.
3. CHC stores the Notion device page ID under `dotfiles.device` in user settings. Run `chc config set dotfiles.device` to select again or `chc config unset dotfiles.device` to clear it. For automation use `chc config set dotfiles.device <page-id>`.
4. To switch checkouts, use `chc config set chc.source` and start CHC again. Commands resolve `.chezmoiroot` from the running CLI, including from a different working directory. Existing chezmoi source bindings are ignored.

## Machine-specific settings

Git supplies plain Ghostty, Starship and WezTerm configuration files. The home `~/.editorconfig` provides formatting defaults for projects without their own overrides. Dev Tools runs `mise use --global` for selected runtimes. Runtime versions and mise settings stay local to each device.

The shared PowerShell profile uses the Oh My Posh `amro` theme when available and falls back to Starship. Interactive Codex terminals use the One Half Dark palette. Terminal-Icons and Fastfetch are optional. Fastfetch runs in interactive shells outside Codex. Scripted sessions skip prompt and banner setup.

The `gfp` alias lists local Git branches whose tracked upstream is gone, skips checked-out worktrees and asks before running `git branch -d`. SSH completion reads literal Host aliases from each machine's `~/.ssh/config` on demand.

Each shell loads its optional local file after shared initialization. Reserve it for paths and overrides specific to that machine. The local files stay outside synchronization.

| Shell | Local file |
| --- | --- |
| PowerShell | `profile.local.ps1` beside `Microsoft.PowerShell_profile.ps1` |
| Zsh | `~/.zshrc.local` |
| Bash | `~/.bashrc.local` |
| Login shell | `~/.profile.local` |

On an existing machine, back up the old profile and move your custom sections into the local file before applying the shared profile. Leave the CHC completion and bootstrap PATH markers in the main profile for the installer and completion commands. Review the rendered result with `chc dotfiles`.

## Preview and apply

```sh
chc dotfiles diff
chc dotfiles diff --only tools --upgrade
chc dotfiles diff --only config --json
chc dotfiles apply --only tools --yes
chc dotfiles apply --only config --yes
chc dotfiles add ~/.editorconfig
```

- Diff reads live data and local inventory. Each invocation computes a fresh plan. JSON includes the Git source, device, changes, selection, errors and outcomes. Use `--only config` offline or `--only tools` to bypass a chezmoi or template issue. The interactive view keeps the accessible section available.
- Apply requires confirmation. Defaults cover supported missing packages and new files. Existing files require review in the dashboard. `--upgrade` opts into version corrections and supported updates. Extra software, manual steps, removals and conflicts stay available for review. Installers run in dependency order. Failed prerequisites skip dependent changes.
- Git stores templates under [dotfiles/home](../../dotfiles/home). OS, WSL and hostname aliases select a rendering profile independently of Notion. A selected file gets a fresh comparison and dry run before writing. Existing files receive private backups under the CHC state directory. Verification checks the rendered result. The SSH bootstrap file is create-only and excluded from apply.
- Add accepts explicit regular files under the home directory. Sensitive paths and linked files are rejected. Templates require an interactive merge. Review the working tree with Git afterwards.
- `chc doctor` includes prerequisites, Git identity, the template profile and live device health. Use `chc doctor --offline` to skip service access.

## Bootstrap

The SSH bootstrap scripts install CHC and invoke device selection. Pass `--device <page-id>` to [bootstrap.sh](../../scripts/bootstrap.sh) or `-DeviceId <page-id>` to [bootstrap.ps1](../../scripts/bootstrap.ps1) for unattended setup. Run `chc dotfiles` in a new terminal to review changes. A missing chezmoi can be installed as a reviewed prerequisite. Refresh to see the file preview afterwards.

[Notion data model](notion-schema.md) · [Recovery](rollback.md) · [Acceptance checks](acceptance.md)

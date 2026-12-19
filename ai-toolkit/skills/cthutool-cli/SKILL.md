---
name: cthutool-cli
description: Operate and troubleshoot the CthuTool chc CLI for settings (including local Obsidian MCP), Dotfiles, AI Toolkit distribution, source, scripts, and completion. Use when the user wants CLI operation, not changes to the CLI implementation.
---

# CthuTool CLI

Use the installed `chc` to carry out the user's requested operation and verify
its result. This skill needs a shell with access to `chc`; a CthuTool source
checkout is needed only when the chosen operation explicitly targets one.

## Discover the active CLI

Run `chc --version`, then read help for the relevant group and operation.
The installed command's help is authoritative when it differs from this guide.
If `chc` cannot start, inspect command resolution (`Get-Command chc` in
PowerShell or `command -v chc` in POSIX shells) and report the missing or broken
installation. Install or switch sources only when that repair is authorized.

| User's goal | Command family |
| --- | --- |
| Inspect or change CLI settings | `chc config list/get/set/unset` |
| Open the human-operated configuration menu | `chc config` |
| Diagnose configuration, connections, updates, and plugins | `chc doctor` |
| Bind a host, check software, manage home files, or publish a Notion plan snapshot | `chc dotfiles` |
| Preview, distribute, or inspect Cthu AI Toolkit releases | `chc ai-toolkit` |
| Inspect or switch CLI source | `chc config get/set chc.source` |
| Update CHC | `chc update` |
| Configure local or remote Obsidian MCP | `chc config set` |
| Discover/run a bundled script or convert comics | `chc scripts` |
| Manage PowerShell/zsh completion | `chc config get/set completion.<shell>` |

Read the relevant section of [workflows](references/workflows.md) for operational
details. Do not load unrelated sections or substitute deprecated root aliases.

## Run and verify

- Prefer supported `--json --no-interactive` flags and explicit target arguments
  for agent execution. Help and `--version` are text operations.
- Parse exactly the command's actual response shape and exit code. There is no
  universal `result` wrapper: script listing uses `scripts`, conversion uses
  `summary`, and other commands have their own payloads. Keep stderr
  diagnostics separate from JSON stdout.
- Preserve selected checkout, vault, input/output directories, and conflict
  policy. A read-only request authorizes inspection; it does not imply updating,
  relinking, installing plugins, or overwriting files.
- A clear request already authorizes its scoped operation and verification.
  Continue without routine reconfirmation. Ask only for missing target decisions,
  materially expanded effects, or confirmation required by the selected command.
- Supply `--yes` only when the corresponding setup is already authorized;
  it is not a generic way to bypass an unresolved decision.
- Verify with the operation's status command or result counts. Distinguish
  successful inspection from healthy state, skipped conversion from converted
  output, and previewed changes from applied changes.

Report the outcome, affected target, useful verification evidence, and any
remaining issue. If a flag or operation is unavailable, report that version's
limitation instead of inventing a replacement command.

---
name: cthutool-cli
description: Install, repair, and operate the CthuTool chc CLI for settings, diagnostics, Dotfiles, Obsidian Enhancer, AI Toolkit distribution, source, scripts, and completion. Use for CLI operation rather than implementation changes.
---

# CthuTool CLI

Use `chc` to carry out the user's requested operation and verify its result.
This skill needs access to a shell on the intended machine. Install or repair
the CLI when needed for an authorized operation, then continue that operation.

## Discover the active CLI

Run `chc --version --json`, then read help for the relevant group and operation.
On older versions use `chc version --json` or `chc --version`. The installed
command's help is authoritative when it differs from this guide.

If `chc` is missing or cannot start, follow [installation and recovery](references/installation.md).
Inspect command resolution and repair the actual blocker. For an authorized
CHC operation that requires a working CLI, complete the necessary CHC
installation or repair and resume the requested operation. For inspection-only
requests, report the current state and the applicable recovery procedure.

Use `chc config get chc.source --json` when the actual source, revision, or
installation health matters. CHC and Cthu AI Toolkit have independent versions.

| User's goal | Command family |
| --- | --- |
| Inspect or change CLI settings | `chc config list/get/set/unset` |
| Open the human-operated configuration menu | `chc config` |
| Diagnose configuration, connections, updates, and plugins | `chc doctor` |
| Review live Notion Dev Tools, apply selected changes, or add home files | `chc dotfiles` |
| Preview, distribute, or inspect Cthu AI Toolkit releases | `chc ai-toolkit` |
| Inspect or switch CLI source | `chc config get/set chc.source` |
| Update CHC | `chc update` |
| Inspect Logseq graph routes or run a local tool | `chc logseq status/mcp/call` |
| Configure local or remote Obsidian MCP | `chc config set` |
| Inspect, install, or update Obsidian Enhancer | `chc obsidian status/install` |
| Discover/run a bundled script or convert comics | `chc scripts` |
| Manage PowerShell/zsh completion | `chc config get/set completion.<shell>` |

Read the relevant section of [workflows](references/workflows.md) for operational
details. Do not load unrelated sections or substitute deprecated root aliases.

## Run and verify

- Prefer supported `--json --no-interactive` flags and explicit target arguments
  for agent execution. Use plain `--help` for command discovery.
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

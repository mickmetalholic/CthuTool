## Why

The current `claude-3p` distribution stages Cthu AI Toolkit in Claude Desktop's organization plugin directory. Claude Desktop's local Code sessions do not load skills from that directory, so the Toolkit's Anki skill is unavailable in Code despite a successful Desktop deployment.

## What Changes

- Distribute the existing `claude-3p` Toolkit selection to both Claude Desktop Chat/Cowork and local Claude Code sessions, using one release version and plugin identity.
- Install and upgrade the Code plugin through Claude Code's local marketplace and native plugin commands, without requiring a Claude account.
- Report Desktop and Code outcomes separately in `distribute`, `status`, `--dry-run`, and JSON output so a successful deployment to one surface cannot hide a pending or failed deployment to the other.
- Keep per-skill and per-MCP target declarations unchanged. Preserve the existing Claude Desktop organization plugin path and unrelated Claude plugins.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `apps-cli-ai-toolkit-distribution`: Require the `claude-3p` target to install and verify the same selected Toolkit release for Desktop Chat/Cowork and local Code sessions, with independent outcomes and repeatable upgrades.

## Impact

The CLI's Claude package builder, installer, status receipts, output contracts, and tests will change. Local distribution will use the installed `claude` CLI and a Toolkit-owned marketplace under the CHC data directory. The existing `codex/plugins/cthu-codex` business plugin and other AI Toolkit targets are outside this change.

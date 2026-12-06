## Context

The `claude-3p` builder currently emits one Claude plugin package, and its installer copies that package to `%ProgramFiles%\Claude\org-plugins\cthu-ai-toolkit`. Claude Desktop Chat/Cowork can load organization plugins. Local Code sessions use Claude Code's plugin installation state and do not load organization plugin skills. See [Claude Desktop organization plugin documentation](https://claude.com/docs/third-party/claude-desktop/extensions#organization-plugins) and [Claude Code plugin installation documentation](https://code.claude.com/docs/en/plugins/install).

The current Toolkit release and component selection come from `ai-toolkit/toolkit.yaml` and per-component `distribution.yaml` files. The current `claude-3p` status receipt records Desktop pending sync. The user runs a third-party provider without a Claude account. The installed `claude` CLI supports local marketplaces and plugin installation.

## Goals / Non-Goals

**Goals:**

- Reuse the `claude-3p` content selection, Anki bridge, and release identity on both Claude surfaces.
- Make local Code installation and upgrades repeatable through native Claude Code commands.
- Keep enough per-surface state to make status and retry behavior truthful.

**Non-Goals:**

- Distribute to remote Claude Code sessions or managed organization marketplaces.
- Change the other Toolkit targets or the protected `codex/plugins/cthu-codex` plugin.
- Publish a plugin to Anthropic's public directory.

## Decisions

### Keep one logical target and two installation surfaces

`claude-3p` remains the only declaration key. The package builder creates a Desktop organization package and a Code-compatible package from the same selected skills, MCP server, version, and `cthu-ai-toolkit` identity. The Desktop manifest keeps its organization-specific installation preference; the Code manifest omits that unsupported property. Both packages retain the local Anki bridge and its `${CLAUDE_PLUGIN_ROOT}` reference.

An additional `claude-code` target would make each component repeat its selection and could let the two Claude surfaces drift. A single physical package would carry an organization-only manifest field into Code validation. The two output variants make the host-specific metadata explicit while sharing content selection.

### Use a stable local marketplace and Claude's CLI

Store a Toolkit-owned marketplace under the CHC data directory, with a stable path and marketplace name. Its entry points to the generated Code plugin package. Validate the generated plugin and marketplace before invoking Claude's CLI. First installation uses `claude plugin marketplace add <local-path>` and `claude plugin install cthu-ai-toolkit@<marketplace> --scope user`. A later release refreshes that marketplace and invokes `claude plugin update cthu-ai-toolkit@<marketplace>`; an unchanged release is idempotent. Query `claude plugin list --json` after installation or update to verify identity, version, and enabled state. Detect a colliding marketplace or plugin identity owned by a different source before changing it.

Direct edits to `~/.claude/settings.json` or plugin cache would depend on Claude's private storage format and risk unrelated settings. A versioned marketplace path would require re-registration on every release. The stable local marketplace lets Claude own its user-scope installation state.

### Track and display each surface independently

Extend the Claude distribution result with `desktop` and `code` outcomes, versions, and destination details while keeping the outer `claude-3p` target row. Desktop remains pending sync until client load is evidenced. Code is installed only after CLI inventory confirms the selected enabled version; that observation does not claim a skill invocation. If Code installation fails or `claude` is unavailable, preserve a successful Desktop deployment and show a specific retry action. Status reads the saved Desktop receipt and checks the current Code inventory where possible, so old receipts do not mask a removed or disabled Code plugin. Human output stays compact; `--details` and `--json` expose both surfaces.

A single aggregate `installed` state would hide partial success. Separate target keys would duplicate per-component declarations and conflict with the existing target model.

## Risks / Trade-offs

- [Claude CLI command or JSON schema changes] → Guard the installed CLI's capabilities and parse defensively; report a Code-specific actionable failure while retaining Desktop results.
- [Native CLI changes a user's other plugin configuration] → Invoke only the Toolkit marketplace and plugin identifiers; inspect identity collisions before mutation; never rewrite Claude settings files directly.
- [Marketplace package changes without a version bump] → Treat `toolkit.yaml` as the release version source and require a new release for content upgrades; validate the generated package before replacing marketplace content.
- [CLI inventory confirms installation but Code has not run the skill] → Label this as installed and enabled, reserve invocation confirmation for an actual Code session, and keep Desktop pending sync semantics.
- [Anki MCP depends on local configuration] → Retain the current Anki address validation and bridge packaging for both Claude outputs; show the existing actionable configuration error before installation.

## Migration Plan

1. Build and validate both Claude package variants from the current `claude-3p` selection. Preserve existing organization plugin paths and ownership.
2. Add the stable local marketplace and Code installer flow. Existing Desktop users gain a Code installation on their next `chc ai-toolkit distribute --target claude-3p`; no account migration is needed.
3. Extend receipts and status rendering to read legacy Desktop-only results and show Code as uninstalled or unknown until verified.
4. On failure, retry the same target after correcting Claude CLI availability or permissions. Rollback restores the previous Toolkit release through the same marketplace and native update mechanism; unrelated plugins stay untouched.

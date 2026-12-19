## Why

CHC already reads user settings from several subsystems, so users need multiple commands to find their current values and tell a saved value from a default. Cthu AI Toolkit also carries an Anki endpoint in its shared release source, even though that endpoint belongs to the local installation.

## What Changes

- Add the top-level `chc config` command. Its default view lists all registered settings in a table with the effective value and source, including unset entries. Provide namespace filtering, single-key inspection, and JSON output.
- Expose updates through typed setters or the existing subsystem workflows. Keep the current storage authoritative for CHC source selection, Dotfiles bindings, Obsidian vaults, and local Agent settings.
- Add `mcp.anki.url` as a per-user CHC setting. Move the Anki MCP definition and target declaration into its own Toolkit directory. The first release of this configuration targets Codex only.
- Resolve the Anki address from local CHC configuration during Codex distribution. Report a missing address before changing the Codex installation and keep other targets independent.
- Extend the Codex Anki allowlist for card lookup, review status, note tags, and moving selected cards between existing decks. Keep deletion and schema changes outside the allowlist.
- Keep Shell completion with its current commands and profile behavior. Keep existing plugins and their installation sources independent, and preserve the Anki skill's synchronization behavior.

## Capabilities

### New Capabilities

- `apps-cli-global-config` covers discovery, effective values, provenance, local persistence, and scoped editing through the CHC configuration command.

### Modified Capabilities

- `apps-cli-ai-toolkit-distribution` selects skills and MCP servers from their respective per-component declarations.
- `apps-cli-ai-toolkit-anki` resolves the Codex Anki endpoint from local configuration and defines the expanded daily operations.
- `apps-cli-dotfiles-host-binding` exposes validated binding through the new configuration entry point while retaining the existing onboarding command and chezmoi storage.

## Impact

The CHC command registry and output, Dotfiles binding entry point, and Toolkit source loader and Codex packaging need changes. The CHC runtime bundle and user-facing CLI documentation will include the new command. The change affects the Toolkit's Codex package and replaces one tracked endpoint with a configuration key.

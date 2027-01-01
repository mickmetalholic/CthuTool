# Let Obsidian sync content and keep links local

The link-based setup described below has been retired. CthuAgent now reads a
local vault through `obsidian.vaultPath` or registry discovery. See the
[vault tests](../../apps/cli/tests/unit/obsidian-vault.test.ts).

## Historical decision

Different machines can mount the same vault at different paths. Identify a vault
locally by its canonical path and let Obsidian Sync transport the visible source.
Each machine creates its own compatibility links and local Codex configuration.

## Consequences

Setup can repair a link after confirmation. An occupied real directory might
contain the user's only copy, so even an empty one requires manual relocation.
Preserve existing Codex settings. Status reports local health and cannot attest
to remote synchronization. See the [topology tests](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/apps/cli/tests/integration/obsidian-agents-topology.test.ts)
and [Codex configuration tests](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/apps/cli/tests/integration/obsidian-agents-codex-config.test.ts).

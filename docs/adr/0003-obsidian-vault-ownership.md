# Let Obsidian sync content and keep links local

Different machines can mount the same vault at different paths. Identify a vault
locally by its canonical path and let Obsidian Sync transport the visible source.
Each machine creates its own compatibility links and local Codex configuration.

## Consequences

Setup can repair a link after confirmation. An occupied real directory might
contain the user's only copy, so even an empty one requires manual relocation.
Preserve existing Codex settings. Status reports local health and cannot attest
to remote synchronization. See the [topology tests](../../apps/cli/tests/integration/obsidian-agents-topology.test.ts)
and [Codex configuration tests](../../apps/cli/tests/integration/obsidian-agents-codex-config.test.ts).

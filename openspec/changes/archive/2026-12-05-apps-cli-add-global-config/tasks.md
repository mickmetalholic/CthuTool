## 1. Global configuration

- [x] 1.1 Register `chc config`, `list [namespace]`, and `get <key>` through shared command discovery. Verify help, key filtering, the default table with effective values and sources, wrapped long values, and single-result JSON.
- [x] 1.2 Read the existing CHC, Dotfiles, Obsidian, and Agent settings through their owning modules. Verify saved, default, unset, and unavailable states, multiple vaults, and a read from a different working directory without setup or network access.
- [x] 1.3 Expose source selection, explicit validated Dotfiles binding, Obsidian setup, native Agent settings, and Agent autostart through `chc config`. Verify that both command routes see the same state and that incompatible hosts and attempts to switch a bound source without `--migrate-from` preserve the existing binding.
- [x] 1.4 Implement typed `set` and `unset` with a per-user store for `mcp.anki.url`. Verify use from another checkout, rejection of invalid input, preservation of unrelated settings, and that writing configuration alone leaves plugin files unchanged.

## 2. Toolkit MCP distribution

- [x] 2.1 Move the tracked Anki definition and existing tool policy into `ai-toolkit/mcp/anki/mcp.yaml` with a `mcp.anki.url` reference. Add its Codex-only `distribution.yaml` and retain the skill dependency. Verify component selection for all targets and explicit failures for missing or unsupported bindings.
- [x] 2.2 Resolve the local URL during Codex planning and generate the existing local plugin configuration. Verify a missing or invalid value produces the setter hint before making Codex changes, and that previews, status, and packages for the other five targets omit the URL and continue independently.
- [x] 2.3 In an isolated Codex profile, distribute with a fixture endpoint, change the address, and distribute the same version again. Check the generated and installed configuration, the unchanged Toolkit plugin ID, the Codex-scoped tool policy, and the absence of changes to existing plugins and standalone Anki settings.
- [x] 2.4 Add the nine card query, review status, tag, and card move tools to the Codex Anki policy. Verify the exact tool set and extend the skill's existing synchronization workflow to those operations.

## 3. Release readiness

- [x] 3.1 Document the configuration table, update routes, local URL setup, and Codex retry flow. Rebuild the CHC runtime bundle and verify `chc config` and the Toolkit preview through the built entry point.
- [x] 3.2 Run focused CLI and Toolkit tests, compare non-Codex packages with the same-version baseline, and validate `openspec validate apps-cli-add-global-config --strict`. Review the scoped diff to confirm Shell completion, the Anki skill synchronization rules, protected plugins, generated OpenSpec adapters, and unrelated local work are untouched.

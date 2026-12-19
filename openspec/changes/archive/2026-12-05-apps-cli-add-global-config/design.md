## Context

The active CHC source is managed through the existing source switcher. Dotfiles binds its source checkout and host in chezmoi. Obsidian saves per-vault profiles in its local data directory, and the local Agent manages settings through its native window and platform adapters. The Toolkit loader currently reads Anki's endpoint and tool policy from the target entries in the release manifest.

## Goals / Non-Goals

**Goals**

- Give users a single read and edit entry point while preserving each subsystem's source of truth.
- Resolve machine-specific Anki configuration during target planning and keep the distribution declaration next to its MCP definition.

**Non-Goals**

- Shell completion, credential management, legacy Codex plugin-source settings, and existing plugin migration.
- Changes to the Anki skill's pre-operation and post-write synchronization rules, new MCP authentication features, or new MCP-capable host adapters.

## Decisions

### Use one command registry and the existing settings providers

A typed list of supported keys drives the CLI table, JSON, and editor validation. Each entry reports the effective value and its origin. Read each group independently so an unavailable provider can report an actionable status while healthy rows still display. Keep rows in a stable namespace order, wrap long values, and show vault profiles as separate rows under the same key. The JSON response retains all profiles and full ordinary values. The following keys define the first inventory.

| Keys | Authority | Update path |
| --- | --- | --- |
| `cli.source` | Active CHC runtime source and source selector | `chc config source use <selector>` |
| `dotfiles.source`, `dotfiles.host` | chezmoi binding | `chc config dotfiles bind --source <checkout> --host <id> [--migrate-from <checkout>]` |
| `obsidian.vaults` | Existing local vault profiles | `chc config obsidian setup --vault <path>` |
| `agent.deployment-origin`, `agent.device-name`, `agent.connection-enabled`, `agent.browser-executable-path` | Native Agent settings | `chc config agent settings` |
| `agent.autostart` | Platform startup configuration | `chc config set agent.autostart <true\|false>` |
| `mcp.anki.url` | CHC per-user store | `chc config set mcp.anki.url <url>` and `chc config unset mcp.anki.url` |

`chc config list [namespace]` and bare `chc config` share the table. `get <key>` returns one setting with its provenance. Use CHC's shared command discovery and single-result JSON contract. Render origin detail from the provider where available, such as the backing file, OS, or source selector. Distinguish saved, default, unset, and unavailable values. Key-specific hints point to the corresponding update path. The table source stays current when an existing command changes a value. A bulk migration to one new file would require updates across several independent workflows and risks stale copies of the settings.

The source switch, vault setup, Agent settings, and autostart routes call the same operations as the existing commands. The Dotfiles route calls the binding workflow with explicit source and host, checks the published snapshot and platform, and keeps the existing explicit migration and backup rules. It requires chezmoi to be available and can direct users to `chc dotfiles init` for onboarding.

### Persist the Anki URL once per user

Store the new setting under `mcp.anki.url` in `~/.cthutool/config.json`, shared by all CthuTool checkouts for the same OS user. Use validated JSON, atomic replacement, and serialized updates so setting or clearing a value cannot corrupt unrelated entries. Validate an absolute HTTPS endpoint without embedded credentials before writing it. The first iteration uses the saved value as the sole Anki URL source. Environment overrides were considered for temporary runs and deferred to keep the lookup and displayed provenance consistent with the requested local configuration. Setting or clearing a value takes effect at the next Toolkit distribution.

### Resolve MCP declarations for each Toolkit target

Keep the version in `ai-toolkit/toolkit.yaml`. Store Anki's transport, config key reference, and tool allowlist in `ai-toolkit/mcp/anki/mcp.yaml`. Put `targets: [codex]` in `ai-toolkit/mcp/anki/distribution.yaml`. The Anki skill continues to declare `requires: [anki]` beside its own Codex target declaration. Keeping the dependency and the MCP target explicit lets the planner catch unsupported or missing bindings instead of implicitly adding servers from skills.

The allowlist covers card lookup and review status, incremental tag changes on selected notes, and moves for selected cards to an existing deck. The skill reuses the current sync rules and tracks note IDs for tag operations and card IDs for deck moves. The installer continues to honor explicitly narrower local tool policies.

Resolve user values for the MCPs selected by the target being planned. With a configured address, materialize the URL into the generated local Codex `.mcp.json` and reuse the current plugin identity, packaging, and tool-policy path. A subsequent distribution with a changed URL must refresh the same version's installed Toolkit configuration. With a missing address, report the key and its setter before writing Codex artifacts or touching the installation. Normal distribution output, logs, status receipts, and other target packages carry the binding ID or error code without the user's URL. Explicit local configuration inspection can display the endpoint as the effective value.

## Risks / Trade-offs

- A settings provider may be missing or fail to read → show the affected rows as unset or unavailable according to the observed state. Keep reads free of setup, network calls, and writes.
- New configuration may be missing on an already configured Codex machine → keep the installed version usable until the user sets the address and reruns distribution. Leave the user's standalone Anki connection and other plugins as they are.
- The previous Anki change recorded the real endpoint → use synthetic addresses in tests and tracked examples. The implementation removes it from active source and the current requirement when synced. A public release review also needs to account for earlier archive and Git history references. External publication and history cleanup belong to a separate action.

## Migration Plan

Set `mcp.anki.url` once per OS user, preview `chc ai-toolkit distribute --target codex --dry-run`, then distribute the Codex target. If distribution fails validation, the current installed copy remains usable. Before reverting the source change, avoid redistributing an older branch that embeds a fixed endpoint. Existing configuration owned by other subsystems stays in place.

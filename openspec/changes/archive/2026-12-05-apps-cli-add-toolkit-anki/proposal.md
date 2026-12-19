## Why

The Codex edition of Cthu AI Toolkit can package skills from target declarations. Adding the configured remote Anki server and a matching workflow will let that plugin query, create, and edit notes while keeping the remote collection in sync with AnkiWeb.

## What Changes

- Bundle `https://anki.example.invalid/mcp` under the MCP name `anki` in `cthu-ai-toolkit-codex`. Add the `anki` skill and declare `codex` as its only target.
- Scope the Toolkit's Anki tools to synchronization, collection discovery, note lookup, note creation, and targeted field updates.
- Run a synchronization preflight for each requested Anki operation. Perform any required normal sync and wait for it before continuing. After a successful create or edit, immediately synchronize again and report the write and sync outcomes accurately.
- Preserve the existing `cthu-codex` and `cthu-chat` plugins and the user-level `anki_shadowsnexus` connection. The other Toolkit targets keep their current skill and binding selections.

## Capabilities

### New Capabilities

- `apps-cli-ai-toolkit-anki` packages the remote Anki binding for Codex and defines the note workflow and its synchronization behavior.

### Modified Capabilities

## Impact

- Toolkit target manifest, per-skill declaration and instructions, Codex MCP packaging, plugin-scoped tool policy, and CLI verification.
- The remote endpoint and existing collection schema stay in place. Verify tool discovery in an isolated Codex profile and exercise writes and synchronization failures against a fixture.

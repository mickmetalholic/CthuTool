## Context

`ai-toolkit/toolkit.yaml` has empty per-target binding maps. The planner validates `requires` names, then currently rejects any selected binding because there is no serializer. The Codex Toolkit uses a dedicated staging source and an existing Codex installer. The remote `anki_shadowsnexus` connection responded to Streamable HTTP discovery and `get_api_version` returned AnkiConnect 6. Its tools differ from the local CthuCodex `cthu_anki_*` tools.

## Goals / Non-Goals

Ship a Codex-only Anki integration in the existing Toolkit package and make both synchronization points observable. This change covers note lookup, creation, and targeted field editing. Other Anki management workflows, other Toolkit targets, the remote server implementation, and existing plugin migration remain separate.

## Decisions

### Resolve the binding from Toolkit source

Define the HTTPS endpoint in `targets.codex.bindings.anki` and set `targets: [codex]` and `requires: [anki]` in `ai-toolkit/skills/anki/distribution.yaml`. Resolve it when planning the Codex target. Keep missing or unsupported bindings as planning errors. The Codex package emits `mcpServers.anki` in root `.mcp.json` and declares the file in `.codex-plugin/plugin.json`. Keep the existing Toolkit plugin ID and advance its release version for this changed artifact. The binding lives in the package so a clean Codex profile can use it independently of the global alias. [Codex MCP package format](https://developers.openai.com/plugins/deploy/submission#complete-metadata-examples)

Put the tool allowlist in the plugin-scoped Codex configuration for the installed Toolkit identity and its `anki` server. Restrict it to `get_api_version`, `get_sync_status`, `sync`, `get_deck_names`, `get_model_names`, `get_model_field_names`, `find_notes`, `get_notes_info`, `add_note`, and `update_note_fields`. Reuse the existing scoped installer path. Verify the actual tool list in Codex with and without the existing connections and keep Codex's approval policy in effect. [Codex plugin-scoped tool policy](https://developers.openai.com/plugins/build/plugins#configure-installed-server-policy)

### Make the synchronization sequence explicit in the skill

Use the Toolkit plugin's `anki` tools for the whole operation. Treat one requested lookup, create, or edit as an operation, even when it needs several inspection calls. First invoke `get_sync_status`. Proceed if the collection is current. For a normal sync, call `sync` and wait for its final collection result. For a full-sync requirement, stop and ask which collection to preserve before invoking `sync`. Status or sync errors block the operation. [Anki sync status definition](https://github.com/ankitects/anki/blob/main/proto/anki/sync.proto#L38-L45)

For creation, discover the deck and note type and check the required fields, then look for an existing matching note before writing. For edits, inspect the current note by ID and send only the requested field changes. After every confirmed write, start the post-write sync immediately. Check status for a full-sync requirement, invoke `sync` for an ordinary completion path, and use its final result to report success. Report a confirmed write with failed or pending synchronization as two separate outcomes. A retry of that step calls synchronization only. For an ambiguous write, inspect the collection before deciding whether to retry or synchronize a confirmed write.

## Risks / Trade-offs

- The remote server's `sync` call has no normal-only parameter and can force a download if a full conflict appears. Check status immediately before each automatic sync. If the server reports an unexpected full result, report the direction and whether local data was replaced, then stop the requested workflow. The check and sync are separate calls, so the current endpoint cannot guarantee that a conflict will not arise between them. [Anki full synchronization behavior](https://docs.ankiweb.net/syncing.html)
- Anki note creation and AnkiWeb synchronization are separate operations. A write can complete while synchronization is pending. Return the known note ID and the pending state so sync recovery can proceed without replaying the write.
- The existing `anki_shadowsnexus` alias can mask a packaging failure. Prove that a profile containing only the Toolkit plugin discovers the package's remote tools. Exercise the write, sync, failure, and retry sequences through an isolated fixture.

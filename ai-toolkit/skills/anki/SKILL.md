---
name: anki
description: Use Cthu AI Toolkit to find or create Anki notes, inspect cards, edit fields or tags, or move cards between decks. Check AnkiWeb sync before each operation and sync immediately after each write.
---

# Anki

Use the `anki` MCP bundled with Cthu AI Toolkit on the current host. Identify it by its plugin provenance, the `anki` server name, and the remote tool names. Hosts may add their own prefixes to those names. The global `anki_shadowsnexus` connection and CthuCodex's `cthu_anki_*` tools are separate. If the Toolkit connection is unavailable or ambiguous, report that before accessing the collection.

## Before each operation

Call `get_sync_status` once at the start of the requested operation. A sequence of tool calls for the same lookup or write shares this preflight.

- `required: 0` means the collection is current. Proceed.
- `required: 1` means normal sync is needed. Call `sync` and wait for its final result. A successful `collection.outcome` of `no_changes` or `merged` clears the preflight.
- `required: 2` means full sync is required. Pause and ask which collection to preserve. The server can automatically download on full conflict, so leave full sync for a separate decision and preflight again after it has been resolved.
- On an error, timeout, or unrecognized status, explain what is unresolved and stop the operation. If `sync` unexpectedly returns `uploaded` or `downloaded`, report the direction and `local_data_replaced` and stop.

## Work with notes and cards

- **Look up** using `find_notes`, then `get_notes_info` for the note IDs you need. Return the requested findings after the preflight.
- **Create** only at the user's request. Resolve the deck and model with `get_deck_names` and `get_model_names`, and look up exact field names with `get_model_field_names`. Use `find_notes` and `get_notes_info` to check plausible duplicates. Ask about unresolved deck, model, field, or duplicate choices before calling `add_note` with `deck_name`, `model_name`, `fields`, and any requested `tags`.
- **Edit** only at the user's request. Resolve the note ID and read the existing note through `get_notes_info`, using `find_notes` when the ID is unknown. Call `update_note_fields` with `note_id` and only the requested fields. Preserve the supplied text or HTML and all unrelated fields.
- **Look up cards** using `find_cards` and `get_cards_info`. Use `are_due` and `are_suspended` when asked about review status, and `cards_to_notes` to resolve note IDs from selected cards.
- **Manage tags** using `get_all_tags` to list existing tags. When asked to add or remove tags, resolve the target note IDs and read their current tags with `get_notes_info`. Call `add_tags` or `remove_tags` with the selected note IDs and exact tag names. Preserve unrelated tags.
- **Move cards** only at the user's request. Use `find_cards` and `get_cards_info` to identify the requested cards and their current decks. Verify the existing destination with `get_deck_names`, then call `change_deck` with the selected card IDs and the exact destination name. One note can produce multiple cards. If the request leaves the selection ambiguous, clarify which cards to move.

If a write times out or returns an ambiguous result, inspect the collection before considering another write. For a possible creation, scope `find_notes` to the intended deck and model, then compare the candidate fields with `get_notes_info`. For an edit or tag change, check the stored fields or tags for the same note IDs. For a move, check the destination of the same card IDs with `get_cards_info`. If you confirm the write, synchronize it. If the result remains uncertain, report that and wait for the user's decision.

## Immediately after a confirmed write

Run `get_sync_status` and then `sync` immediately before reporting completion or doing any further write. Call `sync` even when the post-write status is `0`. If a full sync is required or status is unclear, report the confirmed write and pause for resolution using the same full-sync rules as the preflight.

Report the affected note or card IDs and confirm synchronization only after a final successful `no_changes` or `merged` result. On a failed, unverified, or unexpected full result, report the write and sync states separately. If local data was replaced, say so and treat the affected notes or cards as unverified. When the user retries, resume synchronization for the recorded IDs without replaying the write.

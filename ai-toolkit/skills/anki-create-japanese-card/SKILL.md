---
name: anki-create-japanese-card
description: Create Japanese Vocabulary or Japanese Sentence Anki notes from a marked word or grammar point. Use only when explicitly invoked as $anki-create-japanese-card.
---

# Japanese cards

Use the Toolkit `anki` skill and its remote Anki MCP for connection, sync preflight, duplicate checks, writing, and post-write sync. Host tool prefixes may differ. This skill supplies the Japanese card formats; it does not call the old `cthu_anki_*` tools.

Choose the card type from the user's target: a word or expression uses [Vocabulary](references/vocabulary.md); a grammar construction uses [Sentence](references/sentence.md). Read only that reference. If both are requested, make separate notes in their respective decks. If the target type is unclear, ask which card the user wants.

## Shared input rules

- A `[[...]]` span marks the primary target. Otherwise use `**...**` or a separate short target line. For vocabulary, brackets take priority over bold; bold may mark grammar context. Follow the selected reference for exact parsing.
- Remove marker characters from stored fields. Preserve kana annotations in Japanese sentences except when the annotated target itself is replaced in a vocabulary blank.
- Tags are optional. Accept `tags:` or a standalone tag-like line containing `::`, spaced `A - B - C` hierarchy, or an existing collection tag (check `get_all_tags` if needed). Split comma-separated tags, trim whitespace, and convert spaced hierarchy separators to `::`; preserve unspaced hyphens. If none are supplied, use `[]`.
- Resolve uncertainty about the target, dictionary form, reading, grammar pattern, or cloze span before writing.

## Create and report

Follow the `anki` skill's sync preflight. Confirm the reference's deck and model with `get_deck_names` and `get_model_names`, then confirm its exact field names with `get_model_field_names`. Check plausible duplicates with `find_notes` and `get_notes_info`. Prepare all candidates before writing. Do not use a separate batch-validation tool.

For a preview request, show the candidates without writing. Otherwise call `add_note` for each candidate with the selected deck, model, fields, and optional tags. Follow the `anki` skill's immediate post-write sync after each confirmed write before the next write. If a write or sync is uncertain, follow its recovery rules and stop further writes until resolved.

After writing, show each card **in the chat** under a heading with its card type and note ID. Show the deck and every field with its Japanese field name as a Markdown label; preserve exact cloze syntax in inline code or a code block, and render longer explanations as readable text. Show tags and write/sync status separately. Do not attempt to open Anki Browser or rely on local Anki being open. If creation or sync failed, label the candidate or confirmed write accurately rather than presenting it as complete.

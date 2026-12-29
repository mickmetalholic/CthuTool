---
name: anki-create-japanese-card
description: Create Japanese Vocabulary or Japanese Sentence Anki notes from a marked word or grammar point. Use only when explicitly invoked as $anki-create-japanese-card.
---

# Japanese cards

Use the Toolkit `anki` skill to choose the local or remote connection, check duplicates, and verify synchronization. This skill supplies the Japanese card formats.

Choose the card type from the user's target: a word or expression uses [Vocabulary](references/vocabulary.md); a grammar construction uses [Sentence](references/sentence.md). Read only that reference. If both are requested, make separate notes in their respective decks. If the target type is unclear, ask which card the user wants.

## Shared input rules

- A `[[...]]` span marks the primary target. Otherwise use `**...**` or a separate short target line. For vocabulary, brackets take priority over bold; bold may mark grammar context. Follow the selected reference for exact parsing.
- Remove marker characters from stored fields. Preserve kana annotations in Japanese sentences except when the annotated target itself is replaced in a vocabulary blank.
- Tags are optional. Accept `tags:` or a standalone tag-like line containing `::`, spaced `A - B - C` hierarchy, or an existing collection tag. Check existing tags only on the connection selected by `anki`: use `anki_local_read` with `tags.list` locally or `get_all_tags` remotely. If lookup fails, ask whether the line is a tag before writing. Split comma-separated tags, trim whitespace, and convert spaced hierarchy separators to `::`; preserve unspaced hyphens. If none are supplied, use `[]`.
- Resolve uncertainty about the target, dictionary form, reading, grammar pattern, or cloze span before writing.

## Create and report

Follow the `anki` skill's sync preflight and use the selected connection to verify the reference's deck, model, and exact field names. Check plausible duplicates and prepare all candidates before writing.

For a preview request, show the candidates without writing. Otherwise create each candidate with the selected connection and the deck, model, fields, and optional tags. Follow the `anki` skill's post-write sync and recovery rules before starting another write.

After writing, show each card **in the chat** under a heading with its card type and note ID. Show the deck and every field with its Japanese field name as a Markdown label; preserve exact cloze syntax in inline code or a code block, and render longer explanations as readable text. Show tags and write/sync status separately. Do not attempt to open Anki Browser or rely on local Anki being open. If creation or sync failed, label the candidate or confirmed write accurately rather than presenting it as complete.
